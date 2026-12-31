
import { describe, expect, it } from 'vitest';

import {
  validateSummaryEvaluation,
  validateSummaryEvaluationDocument,
} from './summary-evaluation-validator.js';

import type {
  SummaryEvaluationDocument,
  SummaryHumanEvaluation,
} from './types.js';

function criarAvaliacao(
  dados: Partial<SummaryHumanEvaluation> = {},
): SummaryHumanEvaluation {
  return {
    casoId: 'ENT-001',
    execucaoId: 'execucao-001',
    avaliador: 'avaliador-01',
    dataAvaliacao: '2026-12-24T10:00:00-03:00',
    resumoAvaliado: 'Cliente informa atraso na entrega.',
    pontuacoes: {
      fidelidade: 2,
      problema_principal: 2,
      informacoes_importantes: 1,
      ausencia_alucinacoes: 2,
    },
    pontuacaoTotal: 7,
    observacoes: 'Resumo adequado.',
    ...dados,
  };
}

function criarDocumento(
  avaliacoes: SummaryHumanEvaluation[] = [],
): SummaryEvaluationDocument {
  return {
    versao: '1.0.0',
    projeto: 'Suporte IA',
    tipoAvaliacao: 'HUMANA',
    pontuacaoMaximaPorResumo: 8,
    criterios: [
      'fidelidade',
      'problema_principal',
      'informacoes_importantes',
      'ausencia_alucinacoes',
    ],
    avaliacoes,
    observacao: 'Avaliação humana dos resumos.',
  };
}

describe('summary-evaluation-validator', () => {
  it('deve aceitar uma avaliação humana válida', () => {
    const avaliacao = criarAvaliacao();

    expect(() =>
      validateSummaryEvaluation(avaliacao),
    ).not.toThrow();
  });

  it('deve rejeitar identificador de caso vazio', () => {
    const avaliacao = criarAvaliacao({ casoId: ' ' });

    expect(() =>
      validateSummaryEvaluation(avaliacao),
    ).toThrow('O identificador do caso é obrigatório.');
  });

  it('deve rejeitar identificador de execução vazio', () => {
    const avaliacao = criarAvaliacao({ execucaoId: ' ' });

    expect(() =>
      validateSummaryEvaluation(avaliacao),
    ).toThrow('O identificador da execução é obrigatório.');
  });

  it('deve rejeitar avaliador vazio', () => {
    const avaliacao = criarAvaliacao({ avaliador: ' ' });

    expect(() =>
      validateSummaryEvaluation(avaliacao),
    ).toThrow('O avaliador é obrigatório.');
  });

  it('deve rejeitar data inválida', () => {
    const avaliacao = criarAvaliacao({
      dataAvaliacao: 'data-invalida',
    });

    expect(() =>
      validateSummaryEvaluation(avaliacao),
    ).toThrow('A data da avaliação é inválida.');
  });

  it('deve rejeitar resumo vazio', () => {
    const avaliacao = criarAvaliacao({
      resumoAvaliado: ' ',
    });

    expect(() =>
      validateSummaryEvaluation(avaliacao),
    ).toThrow('O resumo avaliado não pode estar vazio.');
  });

  it('deve rejeitar pontuação total diferente da soma dos critérios', () => {
    const avaliacao = criarAvaliacao({
      pontuacaoTotal: 8,
    });

    expect(() =>
      validateSummaryEvaluation(avaliacao),
    ).toThrow('Pontuação total inválida. Esperado: 7. Recebido: 8.');
  });

  it('deve aceitar um documento válido sem avaliações', () => {
    const documento = criarDocumento();

    expect(() =>
      validateSummaryEvaluationDocument(documento),
    ).not.toThrow();
  });

  it('deve aceitar um documento com avaliação válida', () => {
    const documento = criarDocumento([
      criarAvaliacao(),
    ]);

    expect(() =>
      validateSummaryEvaluationDocument(documento),
    ).not.toThrow();
  });

  it('deve rejeitar versão de documento inválida', () => {
    const documento = {
      ...criarDocumento(),
      versao: 'invalida',
    } as unknown as SummaryEvaluationDocument;

    expect(() =>
      validateSummaryEvaluationDocument(documento),
    ).toThrow('Versão do documento inválida.');
  });

  it('deve rejeitar tipo de avaliação diferente de HUMANA', () => {
    const documento = {
      ...criarDocumento(),
      tipoAvaliacao: 'AUTOMATICA',
    } as unknown as SummaryEvaluationDocument;

    expect(() =>
      validateSummaryEvaluationDocument(documento),
    ).toThrow('Tipo de avaliação inválido.');
  });

  it('deve rejeitar pontuação máxima diferente de 8', () => {
    const documento = {
      ...criarDocumento(),
      pontuacaoMaximaPorResumo: 10,
    } as unknown as SummaryEvaluationDocument;

    expect(() =>
      validateSummaryEvaluationDocument(documento),
    ).toThrow('Pontuação máxima inválida.');
  });

  it('deve aceitar statusResumo válido e manter compatibilidade quando omitido', () => {
    expect(() =>
      validateSummaryEvaluation(criarAvaliacao({ statusResumo: 'PRESENTE' })),
    ).not.toThrow();
    expect(() =>
      validateSummaryEvaluation(criarAvaliacao({ statusResumo: undefined })),
    ).not.toThrow();
  });

  it('deve rejeitar statusResumo inválido', () => {
    const avaliacao = criarAvaliacao({
      statusResumo: 'DESCONHECIDO' as SummaryHumanEvaluation['statusResumo'],
    });

    expect(() => validateSummaryEvaluation(avaliacao)).toThrow(
      'statusResumo inválido',
    );
  });

  it('deve exigir observacoes quando statusResumo for AUSENTE_INDEVIDO ou PRESENTE com pontuacaoTotal < 8', () => {
    expect(() =>
      validateSummaryEvaluation(
        criarAvaliacao({
          statusResumo: 'AUSENTE_INDEVIDO',
          resumoAvaliado: null,
          pontuacoes: null,
          pontuacaoTotal: null,
          observacoes: '   ',
        }),
      ),
    ).toThrow('observacoes é obrigatório quando statusResumo for AUSENTE_INDEVIDO.');

    expect(() =>
      validateSummaryEvaluation(
        criarAvaliacao({
          statusResumo: 'AUSENTE_INDEVIDO',
          resumoAvaliado: null,
          pontuacoes: null,
          pontuacaoTotal: null,
          observacoes: 'CONCLUIR retornado sem resumo.',
        }),
      ),
    ).not.toThrow();

    expect(() =>
      validateSummaryEvaluation(
        criarAvaliacao({
          statusResumo: 'AUSENTE_INDEVIDO',
          resumoAvaliado: null,
          observacoes: 'Tentativa com nota fictícia.',
        }),
      ),
    ).toThrow('AUSENTE_INDEVIDO não deve receber pontuações numéricas fictícias.');

    expect(() =>
      validateSummaryEvaluation(
        criarAvaliacao({
          statusResumo: 'PRESENTE',
          pontuacaoTotal: 7,
          observacoes: '',
        }),
      ),
    ).toThrow('observacoes é obrigatório quando pontuacaoTotal for inferior a 8.');

    expect(() =>
      validateSummaryEvaluation(
        criarAvaliacao({
          statusResumo: 'PRESENTE',
          pontuacoes: {
            fidelidade: 2,
            problema_principal: 2,
            informacoes_importantes: 2,
            ausencia_alucinacoes: 2,
          },
          pontuacaoTotal: 8,
          observacoes: '',
        }),
      ),
    ).not.toThrow();
  });

  it('deve validar PENDENTE_AVALIACAO_HUMANA, NAO_APLICAVEL_CONTRATO e NAO_AVALIADO_FALHA_TECNICA sem notas fictícias', () => {
    expect(() =>
      validateSummaryEvaluation(
        criarAvaliacao({
          statusResumo: 'PENDENTE_AVALIACAO_HUMANA',
          resumoAvaliado: 'Resumo aguardando humano.',
          pontuacoes: null,
          pontuacaoTotal: null,
        }),
      ),
    ).not.toThrow();

    expect(() =>
      validateSummaryEvaluation(
        criarAvaliacao({
          statusResumo: 'NAO_APLICAVEL_CONTRATO',
          resumoAvaliado: null,
          pontuacoes: null,
          pontuacaoTotal: null,
        }),
      ),
    ).not.toThrow();

    expect(() =>
      validateSummaryEvaluation(
        criarAvaliacao({
          statusResumo: 'NAO_AVALIADO_FALHA_TECNICA',
          resumoAvaliado: null,
          pontuacoes: null,
          pontuacaoTotal: null,
        }),
      ),
    ).not.toThrow();

    expect(() =>
      validateSummaryEvaluation(
        criarAvaliacao({
          statusResumo: 'NAO_APLICAVEL_CONTRATO',
          resumoAvaliado: null,
        }),
      ),
    ).toThrow('NAO_APLICAVEL_CONTRATO não deve receber pontuações numéricas fictícias.');
  });

  it('deve validar metadados §10.3.2 em documentos >= 2.0.0 e rejeitar dataAvaliacao sem hora/fuso', () => {
    const docV2: SummaryEvaluationDocument = {
      ...criarDocumento([criarAvaliacao({ statusResumo: 'PRESENTE' })]),
      versao: '2.0.0',
      versaoProtocolo: '1.6',
      versaoDataset: '2.0.0',
      execucaoId: 'execucao-001',
    };

    expect(() => validateSummaryEvaluationDocument(docV2)).not.toThrow();

    expect(() =>
      validateSummaryEvaluationDocument({ ...docV2, versaoProtocolo: undefined }),
    ).toThrow('versaoProtocolo');

    expect(() =>
      validateSummaryEvaluationDocument({ ...docV2, versaoDataset: '' }),
    ).toThrow('versaoDataset');

    expect(() =>
      validateSummaryEvaluationDocument({ ...docV2, execucaoId: ' ' }),
    ).toThrow('execucaoId');

    expect(() =>
      validateSummaryEvaluation(
        criarAvaliacao({
          statusResumo: 'PRESENTE',
          dataAvaliacao: '2026-12-31',
        }),
      ),
    ).toThrow('ISO-8601 completo com hora e fuso horário');

    // Legado v1.0.0 sem metadados §10.3.2 e sem statusResumo continua aceito.
    expect(() =>
      validateSummaryEvaluationDocument(
        criarDocumento([criarAvaliacao({ dataAvaliacao: '2026-12-27' })]),
      ),
    ).not.toThrow();
  });
});
