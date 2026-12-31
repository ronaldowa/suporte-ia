import { readFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';

import { validateDataset } from './dataset-validator.js';
import type { EvaluationCase, EvaluationDataset } from './types.js';

function criarCaso(dados: Partial<EvaluationCase> = {}): EvaluationCase {
  return {
    id: 'ENT-001',
    categoriaContexto: 'ENTREGA',
    descricao: 'Atraso na entrega.',
    entrada: {
      mensagem: 'Meu pedido atrasou.',
      historico: [],
      perguntasRealizadas: 0,
      perguntasAnteriores: [],
    },
    decisaoEsperada: 'CONCLUIR',
    categoriaEsperada: 'ENTREGA',
    setorEsperado: 'LOGISTICA',
    justificativaReferencia: 'Prazo descumprido.',
    criteriosResumo: ['Registrar o atraso.'],
    ...dados,
  };
}

function criarDataset(casos: EvaluationCase[]): EvaluationDataset {
  return {
    versao: '2.0.0',
    descricao: 'Dataset de teste.',
    quantidadeCasos: casos.length,
    categorias: [
      'ENTREGA',
      'PAGAMENTO',
      'TROCA_DEVOLUCAO',
      'CANCELAMENTO',
      'PRODUTO',
      'OUTROS',
    ],
    setores: {
      ENTREGA: 'LOGISTICA',
      PAGAMENTO: 'FINANCEIRO',
      TROCA_DEVOLUCAO: 'POS_VENDA',
      CANCELAMENTO: 'ATENDIMENTO',
      PRODUTO: 'SUPORTE_PRODUTOS',
      OUTROS: 'TRIAGEM_MANUAL',
    },
    casos,
    rubricaResumo: {
      pontuacaoMinima: 0,
      pontuacaoMaxima: 8,
      criterios: [],
      regraFalha: 'Protocolo v1.6.',
    },
    observacao: 'Somente teste.',
  };
}

describe('dataset-validator', () => {
  it('deve aprovar o dataset real docs/avaliacao-ia/dataset-avaliacao.json v2.0.0', async () => {
    const datasetPath = resolve(
      process.cwd(),
      'docs/avaliacao-ia/dataset-avaliacao.json',
    );
    const content = await readFile(datasetPath, 'utf-8');
    const dataset = JSON.parse(content) as EvaluationDataset;

    const result = validateDataset(dataset);

    expect(dataset.versao).toBe('2.0.0');
    expect(result.valid).toBe(true);
    expect(result.issues).toEqual([]);
    expect(result.eligibility.i01Ids).toHaveLength(14);
    expect(result.eligibility.i02Ids).toHaveLength(12);
    expect(result.eligibility.i02ExcludedIds).toHaveLength(18);
    expect(result.eligibility.i05Ids).toHaveLength(30);
  });

  it('deve rejeitar dataset vazio', () => {
    const result = validateDataset(criarDataset([]));

    expect(result.valid).toBe(false);
    expect(result.issues).toEqual([
      expect.objectContaining({
        codigo: 'DATASET_VAZIO',
        tipo: 'ERRO_DE_DADOS',
      }),
    ]);
  });

  it('deve rejeitar quantidadeCasos divergente de casos.length', () => {
    const dataset = criarDataset([criarCaso()]);
    dataset.quantidadeCasos = 5;

    const result = validateDataset(dataset);

    expect(result.valid).toBe(false);
    expect(result.issues).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          codigo: 'QUANTIDADE_DIVERGENTE',
          tipo: 'ERRO_DE_DADOS',
        }),
      ]),
    );
  });

  it('deve rejeitar ID vazio ou inválido', () => {
    const result = validateDataset(criarDataset([criarCaso({ id: '   ' })]));

    expect(result.valid).toBe(false);
    expect(result.issues).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          casoId: null,
          codigo: 'ID_INVALIDO',
          tipo: 'ERRO_DE_DADOS',
        }),
      ]),
    );
    expect(result.eligibility.i01Ids).toEqual([]);
    expect(result.eligibility.i02Ids).toEqual([]);
    expect(result.eligibility.i05Ids).toEqual([]);
  });

  it('deve rejeitar IDs duplicados sem duplicar listas de elegibilidade', () => {
    const dataset = criarDataset([
      criarCaso({ id: 'ENT-001' }),
      criarCaso({ id: 'ENT-001' }),
    ]);

    const result = validateDataset(dataset);

    expect(result.valid).toBe(false);
    expect(result.issues).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          casoId: 'ENT-001',
          codigo: 'ID_DUPLICADO',
          tipo: 'ERRO_DE_DADOS',
        }),
      ]),
    );
    expect(result.eligibility.i01Ids).toEqual(['ENT-001']);
    expect(result.eligibility.i02Ids).toEqual(['ENT-001']);
    expect(result.eligibility.i05Ids).toEqual(['ENT-001']);
  });

  it('deve rejeitar enums inválidos sem duplicar issues de consistência no mesmo campo', () => {
    const dataset = criarDataset([
      criarCaso({
        id: 'INV-001',
        categoriaContexto: 'INVALIDA' as EvaluationCase['categoriaContexto'],
        decisaoEsperada: 'CONCLUIR',
        categoriaEsperada: 'OUTRA' as EvaluationCase['categoriaEsperada'],
        setorEsperado: 'SETOR_X' as EvaluationCase['setorEsperado'],
      }),
    ]);

    const result = validateDataset(dataset);
    const codigos = result.issues.map((issue) => issue.codigo);

    expect(result.valid).toBe(false);
    expect(codigos).toContain('CATEGORIA_CONTEXTO_INVALIDA');
    expect(codigos).toContain('CATEGORIA_ESPERADA_INVALIDA');
    expect(codigos).toContain('SETOR_ESPERADO_INVALIDO');
    expect(codigos).not.toContain('INCONSISTENCIA_I01');
    expect(codigos).not.toContain('INCONSISTENCIA_I02');
    expect(result.eligibility.i01Ids).toEqual([]);
    expect(result.eligibility.i02Ids).toEqual([]);
  });

  it('deve rejeitar mapeamento inconsistente entre categoriaEsperada e setorEsperado em CONCLUIR', () => {
    const dataset = criarDataset([
      criarCaso({
        id: 'MAP-001',
        categoriaEsperada: 'ENTREGA',
        setorEsperado: 'FINANCEIRO',
      }),
      criarCaso({
        id: 'MAP-002',
        categoriaContexto: 'OUTROS',
        categoriaEsperada: 'OUTROS',
        setorEsperado: 'LOGISTICA',
      }),
    ]);

    const result = validateDataset(dataset);

    expect(result.valid).toBe(false);
    expect(
      result.issues.filter((issue) => issue.codigo === 'INCONSISTENCIA_I02'),
    ).toHaveLength(2);
    expect(result.eligibility.i02Ids).toEqual([]);
  });

  it('deve rejeitar CONCLUIR sem categoriaEsperada, sem setorEsperado, com perguntaEsperada ou sem criteriosResumo', () => {
    const dataset = criarDataset([
      criarCaso({
        id: 'INC-001',
        decisaoEsperada: 'CONCLUIR',
        categoriaEsperada: null,
        setorEsperado: null,
        perguntaEsperada: 'Indevida?',
        criteriosResumo: [],
      }),
    ]);

    const result = validateDataset(dataset);
    const codigos = result.issues.map((issue) => issue.codigo);

    expect(result.valid).toBe(false);
    expect(codigos).toContain('INCONSISTENCIA_I01');
    expect(codigos).toContain('INCONSISTENCIA_I02');
    expect(codigos).toContain('PERGUNTA_ESPERADA_INDEVIDA');
    expect(codigos).toContain('CRITERIOS_RESUMO_AUSENTE');
    expect(result.eligibility.i01Ids).toEqual([]);
    expect(result.eligibility.i02Ids).toEqual([]);
  });

  it('deve rejeitar PERGUNTAR com limite >= 3, categoria/setor preenchidos, criteriosResumo ou sem perguntaEsperada', () => {
    const dataset = criarDataset([
      criarCaso({
        id: 'PER-001',
        entrada: {
          mensagem: 'Preciso de ajuda.',
          historico: [],
          perguntasRealizadas: 3,
          perguntasAnteriores: ['P1?', 'P2?', 'P3?'],
        },
        decisaoEsperada: 'PERGUNTAR',
        categoriaEsperada: 'ENTREGA',
        setorEsperado: 'LOGISTICA',
        criteriosResumo: ['Indevido'],
        perguntaEsperada: '',
        informacoesFaltantes: [],
      }),
    ]);

    const result = validateDataset(dataset);
    const codigos = result.issues.map((issue) => issue.codigo);

    expect(result.valid).toBe(false);
    expect(codigos).toContain('INCONSISTENCIA_I01');
    expect(codigos).toContain('INCONSISTENCIA_I02');
    expect(codigos).toContain('CRITERIOS_RESUMO_INDEVIDO');
    expect(
      codigos.filter((codigo) => codigo === 'INCONSISTENCIA_PERGUNTAR'),
    ).toHaveLength(2);
  });

  it('deve aceitar TRIAGEM_MANUAL válido e rejeitar quando possui categoria/setor/criteriosResumo/perguntaEsperada', () => {
    const valido = validateDataset(
      criarDataset([
        criarCaso({
          id: 'TRI-OK',
          decisaoEsperada: 'TRIAGEM_MANUAL',
          categoriaEsperada: null,
          setorEsperado: null,
          criteriosResumo: [],
        }),
      ]),
    );

    expect(valido.valid).toBe(true);
    expect(valido.eligibility.i01Ids).toEqual([]);
    expect(valido.eligibility.i02Ids).toEqual([]);
    expect(valido.eligibility.i02ExcludedIds).toEqual(['TRI-OK']);
    expect(valido.eligibility.i05Ids).toEqual(['TRI-OK']);

    const invalido = validateDataset(
      criarDataset([
        criarCaso({
          id: 'TRI-BAD',
          decisaoEsperada: 'TRIAGEM_MANUAL',
          categoriaEsperada: 'ENTREGA',
          setorEsperado: 'LOGISTICA',
          criteriosResumo: ['Indevido'],
          perguntaEsperada: 'Indevida?',
        }),
      ]),
    );
    const codigos = invalido.issues.map((issue) => issue.codigo);

    expect(invalido.valid).toBe(false);
    expect(codigos).toContain('INCONSISTENCIA_I01');
    expect(codigos).toContain('INCONSISTENCIA_I02');
    expect(codigos).toContain('CRITERIOS_RESUMO_INDEVIDO');
    expect(codigos).toContain('PERGUNTA_ESPERADA_INDEVIDA');
  });

  it('deve incluir CONCLUIR OUTROS/TRIAGEM_MANUAL em I01 e excluir de I02', () => {
    const dataset = criarDataset([
      criarCaso({
        id: 'OUT-002',
        categoriaContexto: 'OUTROS',
        decisaoEsperada: 'CONCLUIR',
        categoriaEsperada: 'OUTROS',
        setorEsperado: 'TRIAGEM_MANUAL',
      }),
    ]);

    const result = validateDataset(dataset);

    expect(result.valid).toBe(true);
    expect(result.eligibility.i01Ids).toEqual(['OUT-002']);
    expect(result.eligibility.i02Ids).toEqual([]);
    expect(result.eligibility.i02ExcludedIds).toEqual(['OUT-002']);
    expect(result.eligibility.i05Ids).toEqual(['OUT-002']);
  });
});
