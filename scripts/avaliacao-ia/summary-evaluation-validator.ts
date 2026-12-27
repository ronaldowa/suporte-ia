
import {
  calculateSummaryScore,
  validateSummaryScores,
} from './summary-evaluator.js';

import type {
  SummaryEvaluationDocument,
  SummaryHumanEvaluation,
} from './types.js';

export function validateSummaryEvaluation(
  evaluation: SummaryHumanEvaluation,
): void {
  if (!evaluation.casoId.trim()) {
    throw new Error('O identificador do caso é obrigatório.');
  }

  if (!evaluation.execucaoId.trim()) {
    throw new Error('O identificador da execução é obrigatório.');
  }

  if (!evaluation.avaliador.trim()) {
    throw new Error('O avaliador é obrigatório.');
  }

  if (!evaluation.dataAvaliacao.trim()) {
    throw new Error('A data da avaliação é obrigatória.');
  }

  if (Number.isNaN(Date.parse(evaluation.dataAvaliacao))) {
    throw new Error('A data da avaliação é inválida.');
  }

  if (!evaluation.resumoAvaliado.trim()) {
    throw new Error('O resumo avaliado não pode estar vazio.');
  }

  validateSummaryScores(evaluation.pontuacoes);

  const pontuacaoCalculada = calculateSummaryScore(
    evaluation.pontuacoes,
  );

  if (evaluation.pontuacaoTotal !== pontuacaoCalculada) {
    throw new Error(
      `Pontuação total inválida. Esperado: ${pontuacaoCalculada}. Recebido: ${evaluation.pontuacaoTotal}.`,
    );
  }
}

export function validateSummaryEvaluationDocument(
  document: SummaryEvaluationDocument,
): void {
  if (document.versao !== '1.0.0') {
    throw new Error('Versão do documento inválida.');
  }

  if (document.projeto !== 'Suporte IA') {
    throw new Error('Nome do projeto inválido.');
  }

  if (document.tipoAvaliacao !== 'HUMANA') {
    throw new Error('Tipo de avaliação inválido.');
  }

  if (document.pontuacaoMaximaPorResumo !== 8) {
    throw new Error('Pontuação máxima inválida.');
  }

  if (!Array.isArray(document.avaliacoes)) {
    throw new Error('A lista de avaliações é inválida.');
  }

  for (const evaluation of document.avaliacoes) {
    validateSummaryEvaluation(evaluation);
  }
}
