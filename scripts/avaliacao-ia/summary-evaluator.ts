
import type {
  SummaryCriterionId,
  SummaryScores,
} from './types.js';

const SUMMARY_CRITERIA: SummaryCriterionId[] = [
  'fidelidade',
  'problema_principal',
  'informacoes_importantes',
  'ausencia_alucinacoes',
];

export function validateSummaryScores(
  scores: SummaryScores,
): void {
  for (const criterion of SUMMARY_CRITERIA) {
    const score = scores[criterion];

    if (
      !Number.isInteger(score) ||
      score < 0 ||
      score > 2
    ) {
      throw new Error(
        `Pontuação inválida para o critério "${criterion}". Informe um valor entre 0 e 2.`,
      );
    }
  }
}

export function calculateSummaryScore(
  scores: SummaryScores,
): number {
  validateSummaryScores(scores);

  return SUMMARY_CRITERIA.reduce(
    (total, criterion) => total + scores[criterion],
    0,
  );
}
