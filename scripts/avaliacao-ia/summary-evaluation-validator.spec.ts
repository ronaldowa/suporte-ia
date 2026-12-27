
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
      versao: '2.0.0',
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
});
