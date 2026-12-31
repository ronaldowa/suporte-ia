import { mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { describe, expect, it, vi } from 'vitest';

import {
  PROTOCOL_VERSION,
  buildExecutionMetadata,
  computeSha256,
  generateExecutionId,
  getGitShortHash,
  resolveDatasetPath,
  runEvaluationFromFile,
} from './runner.js';
import type { EvaluationResult } from './types.js';

describe('runner — rastreabilidade §10.3 e integração I03', () => {
  it('deve resolver caminho padrão e suportar --dataset e --dataset=path', () => {
    const cwd = resolve(process.cwd());
    expect(resolveDatasetPath([], cwd)).toBe(
      resolve(cwd, 'docs/avaliacao-ia/dataset-avaliacao.json'),
    );
    expect(
      resolveDatasetPath(['--dataset', 'docs/avaliacao-ia/dataset-avaliacao.json'], cwd),
    ).toBe(resolve(cwd, 'docs/avaliacao-ia/dataset-avaliacao.json'));
    expect(
      resolveDatasetPath(['--dataset=docs/avaliacao-ia/dataset-avaliacao.json'], cwd),
    ).toBe(resolve(cwd, 'docs/avaliacao-ia/dataset-avaliacao.json'));
  });

  it('deve rejeitar --dataset sem valor', () => {
    expect(() => resolveDatasetPath(['--dataset'])).toThrow(
      'Argumento --dataset exige um caminho de arquivo.',
    );
    expect(() => resolveDatasetPath(['--dataset', '--outro'])).toThrow(
      'Argumento --dataset exige um caminho de arquivo.',
    );
    expect(() => resolveDatasetPath(['--dataset='])).toThrow(
      'Argumento --dataset= exige um caminho de arquivo.',
    );
  });

  it('deve gerar execucaoId únicos', () => {
    const now = new Date('2026-12-31T01:40:00.000Z');
    const id1 = generateExecutionId(now);
    const id2 = generateExecutionId(now);

    expect(id1).not.toBe(id2);
    expect(id1).toMatch(/^execucao-2026-12-31T01-40-00-000Z-[0-9a-f]{8}$/);
  });

  it('deve obter hash curto verificável do repositório Git atual e fallback fora de repositório', async () => {
    const hash = getGitShortHash();
    expect(hash).toMatch(/^[0-9a-f]{7,}$/);

    const tempDir = await mkdtemp(join(tmpdir(), 'suporte-ia-nogit-'));
    try {
      expect(getGitShortHash(tempDir)).toBe('desconhecido');
    } finally {
      await rm(tempDir, { recursive: true, force: true });
    }
  });

  it('deve rejeitar dataset inválido (v1.0.0) sem invocar investigate', async () => {
    const investigate = vi.fn();

    await expect(
      runEvaluationFromFile({
        datasetPath: resolve(
          process.cwd(),
          'docs/avaliacao-ia/dataset-avaliacao.v1.0.0.json',
        ),
        investigate,
        tipoExecucao: 'MOCK',
        modelo: 'mock-local',
      }),
    ).rejects.toThrow('Dataset inválido (ERRO_DE_DADOS)');

    expect(investigate).not.toHaveBeenCalled();
  });

  it('deve propagar ENOENT para arquivo inexistente sem invocar investigate', async () => {
    const investigate = vi.fn();

    await expect(
      runEvaluationFromFile({
        datasetPath: resolve(process.cwd(), 'docs/avaliacao-ia/nao-existe.json'),
        investigate,
        tipoExecucao: 'MOCK',
        modelo: 'mock-local',
      }),
    ).rejects.toThrow();

    expect(investigate).not.toHaveBeenCalled();
  });

  it('deve rejeitar JSON malformado sem invocar investigate', async () => {
    const tempDir = await mkdtemp(join(tmpdir(), 'suporte-ia-badjson-'));
    const badPath = join(tempDir, 'invalid.json');
    await writeFile(badPath, '{ "versao": "2.0.0", ', 'utf-8');
    const investigate = vi.fn();

    try {
      await expect(
        runEvaluationFromFile({
          datasetPath: badPath,
          investigate,
          tipoExecucao: 'MOCK',
          modelo: 'mock-local',
        }),
      ).rejects.toThrow(SyntaxError);

      expect(investigate).not.toHaveBeenCalled();
    } finally {
      await rm(tempDir, { recursive: true, force: true });
    }
  });

  it('deve calcular SHA-256 exato do dataset v2.0.0 e não expor segredos no ExecutionDocument', async () => {
    const datasetPath = resolve(
      process.cwd(),
      'docs/avaliacao-ia/dataset-avaliacao.json',
    );
    const expectedSha = computeSha256(await readFile(datasetPath));

    const investigate = vi.fn().mockResolvedValue({
      decisao: 'CONCLUIR',
      analise: {
        categoria: 'ENTREGA',
        confianca: 0.9,
        justificativa: 'Teste controlado.',
        resumo: 'Resumo de teste controlado.',
      },
      pergunta: null,
      informacoesFaltantes: [],
      motivoTriagem: null,
    });

    const doc = await runEvaluationFromFile({
      datasetPath,
      investigate,
      tipoExecucao: 'MOCK',
      modelo: 'mock-local',
      executadoEm: new Date('2026-12-31T01:45:00.000Z'),
    });

    expect(investigate).toHaveBeenCalledTimes(30);
    expect(doc.metadata.projeto).toBe('Suporte IA');
    expect(doc.metadata.tipoExecucao).toBe('MOCK');
    expect(doc.metadata.modelo).toBe('mock-local');
    expect(doc.metadata.versaoProtocolo).toBe(PROTOCOL_VERSION);
    expect(doc.metadata.versaoDataset).toBe('2.0.0');
    expect(doc.metadata.datasetSha256).toBe(expectedSha);
    expect(doc.metadata.versaoCodigo).toMatch(/^[0-9a-f]{7,}$/);
    expect(doc.metadata.ambiente).toBe(`node ${process.version}`);
    expect(doc.i03.statusCounts.PENDENTE_AVALIACAO_HUMANA).toBe(30);
    expect(doc.i03.mediaQualidade).toBe('não mensurado');

    const serialized = JSON.stringify(doc);
    expect(serialized).not.toMatch(/OPENAI_API_KEY|TELEGRAM_BOT_TOKEN|sk-[a-zA-Z0-9]{10,}/);
  });

  it('deve manter consistência entre metadata.* e i03.* em lote misto', async () => {
    const datasetPath = resolve(
      process.cwd(),
      'docs/avaliacao-ia/dataset-avaliacao.json',
    );

    const investigate = vi.fn().mockImplementation(async () => {
      const idx = investigate.mock.calls.length - 1;
      if (idx === 0) {
        throw new Error('Timeout simulado');
      }
      if (idx === 1) {
        return {
          decisao: 'CONCLUIR',
          analise: {
            categoria: 'ENTREGA',
            confianca: 0.8,
            justificativa: 'Ok.',
            resumo: '   ',
          },
          pergunta: null,
          informacoesFaltantes: [],
          motivoTriagem: null,
        };
      }
      if (idx === 2) {
        return {
          decisao: 'PERGUNTAR',
          analise: null,
          pergunta: 'Qual o prazo?',
          informacoesFaltantes: ['Prazo'],
          motivoTriagem: null,
        };
      }
      return {
        decisao: 'CONCLUIR',
        analise: {
          categoria: 'ENTREGA',
          confianca: 0.9,
          justificativa: 'Ok.',
          resumo: 'Resumo válido.',
        },
        pergunta: null,
        informacoesFaltantes: [],
        motivoTriagem: null,
      };
    });

    const doc = await runEvaluationFromFile({
      datasetPath,
      investigate,
      tipoExecucao: 'MOCK',
      modelo: 'mock-local',
    });

    expect(doc.metadata.totalFalhasExecucao).toBe(1);
    expect(doc.metadata.totalViolacoesContrato).toBe(1);
    expect(doc.metadata.totalFalhasTecnicas).toBe(2);
    expect(doc.i03.statusCounts).toEqual({
      PRESENTE: 0,
      PENDENTE_AVALIACAO_HUMANA: 27,
      NAO_APLICAVEL_CONTRATO: 1,
      AUSENTE_INDEVIDO: 1,
      NAO_AVALIADO_FALHA_TECNICA: 1,
    });
    expect(doc.i03.statusCounts.NAO_AVALIADO_FALHA_TECNICA).toBe(
      doc.metadata.totalFalhasExecucao,
    );
    expect(doc.i03.totalElegiveisResumo).toBe(28);
    expect(doc.i03.taxaFalhaGeracaoPercentual).toBeCloseTo((1 / 28) * 100);
  });

  it('deve aplicar guarda "não mensurado" em buildExecutionMetadata quando totalCasos === 0', () => {
    const emptyResult: EvaluationResult = {
      observacoes: [],
      totalCasos: 0,
      totalDecisoesValidas: 0,
      totalDecisoesElegiveis: 0,
      decisoesCorretas: 0,
      totalClassificacoesValidas: 0,
      classificacoesCorretas: 0,
      totalEncaminhamentosValidos: 0,
      encaminhamentosCorretos: 0,
      totalCasosExcluidosEncaminhamento: 0,
      tempoMedioMs: 0,
      tempoMedianoMs: 0,
      tempoMinimoMs: 0,
      tempoMaximoMs: 0,
    };

    const meta = buildExecutionMetadata({
      execucaoId: 'exec-empty',
      tipoExecucao: 'MOCK',
      modelo: 'mock',
      versaoCodigo: 'abc1234',
      versaoDataset: '2.0.0',
      datasetSha256: '0'.repeat(64),
      executadoEm: '2026-12-31T01:45:00.000Z',
      resultado: emptyResult,
    });

    expect(meta.taxaFalhaExecucao).toBe('não mensurado');
    expect(meta.taxaViolacaoContrato).toBe('não mensurado');
    expect(meta.taxaFalhaTecnica).toBe('não mensurado');
  });
});
