import type {
  EvaluationObservation,
  I03MetricsSummary,
  I03SummaryStatus,
  SummaryCriterionId,
  SummaryHumanEvaluation,
  SummaryScores,
} from './types.js';

const SUMMARY_CRITERIA: SummaryCriterionId[] = [
  'fidelidade',
  'problema_principal',
  'informacoes_importantes',
  'ausencia_alucinacoes',
];

export const I03_SUMMARY_STATUSES: ReadonlySet<string> =
  new Set<I03SummaryStatus>([
    'PRESENTE',
    'PENDENTE_AVALIACAO_HUMANA',
    'NAO_APLICAVEL_CONTRATO',
    'AUSENTE_INDEVIDO',
    'NAO_AVALIADO_FALHA_TECNICA',
  ]);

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

function hasValidSummaryText(resumo: unknown): resumo is string {
  return typeof resumo === 'string' && resumo.trim().length > 0;
}

/**
 * Classifica deterministicamente o estado I03 de uma observação
 * conforme o Protocolo v1.6 §7.2.
 *
 * Guarda primária: `erroExecucao` (não `erroContrato`).
 * Decisões fora do enum sem `erroExecucao` lançam erro explícito para que
 * `NAO_AVALIADO_FALHA_TECNICA` nunca mascare violações ou dados inválidos.
 */
export function classifyI03SummaryStatus(
  observation: Pick<
    EvaluationObservation,
    'decisaoObtida' | 'resumoObtido' | 'erroExecucao'
  >,
  hasHumanEvaluation = false,
): I03SummaryStatus {
  if (observation.erroExecucao !== undefined) {
    return 'NAO_AVALIADO_FALHA_TECNICA';
  }

  if (observation.decisaoObtida === 'CONCLUIR') {
    if (!hasValidSummaryText(observation.resumoObtido)) {
      return 'AUSENTE_INDEVIDO';
    }

    return hasHumanEvaluation ? 'PRESENTE' : 'PENDENTE_AVALIACAO_HUMANA';
  }

  if (
    observation.decisaoObtida === 'PERGUNTAR' ||
    observation.decisaoObtida === 'TRIAGEM_MANUAL'
  ) {
    return 'NAO_APLICAVEL_CONTRATO';
  }

  throw new Error(
    `Decisão inválida para classificação I03 sem erroExecucao: "${String(observation.decisaoObtida)}".`,
  );
}

/**
 * Consolida os indicadores de I03 (Protocolo v1.6 §7.2) aplicando
 * guardas de denominador zero ('não mensurado').
 *
 * Resumos pendentes de avaliação humana nunca recebem nota inventada.
 */
export function evaluateI03Summaries(
  observations: EvaluationObservation[],
  humanEvaluations: SummaryHumanEvaluation[] = [],
  execucaoId?: string,
): I03MetricsSummary {
  const statusCounts: Record<I03SummaryStatus, number> = {
    PRESENTE: 0,
    PENDENTE_AVALIACAO_HUMANA: 0,
    NAO_APLICAVEL_CONTRATO: 0,
    AUSENTE_INDEVIDO: 0,
    NAO_AVALIADO_FALHA_TECNICA: 0,
  };

  const humanByCaseId = new Map<string, SummaryHumanEvaluation>();
  for (const evaluation of humanEvaluations) {
    if (execucaoId && evaluation.execucaoId !== execucaoId) {
      continue;
    }
    if (evaluation.statusResumo && evaluation.statusResumo !== 'PRESENTE') {
      continue;
    }
    if (humanByCaseId.has(evaluation.casoId)) {
      throw new Error(
        `Avaliação humana duplicada para o caso "${evaluation.casoId}".`,
      );
    }
    humanByCaseId.set(evaluation.casoId, evaluation);
  }

  let somaPontuacoes = 0;

  for (const observation of observations) {
    const humanEval = humanByCaseId.get(observation.casoId);
    const hasHumanEval = humanEval !== undefined;

    const status = classifyI03SummaryStatus(observation, hasHumanEval);
    statusCounts[status] += 1;

    if (status === 'PRESENTE' && humanEval) {
      if (!hasValidSummaryText(humanEval.resumoAvaliado)) {
        throw new Error(
          `Avaliação humana PRESENTE sem resumoAvaliado para o caso "${observation.casoId}".`,
        );
      }

      if (
        !hasValidSummaryText(observation.resumoObtido) ||
        humanEval.resumoAvaliado.trim() !== observation.resumoObtido.trim()
      ) {
        throw new Error(
          `resumoAvaliado diverge do resumoObtido para o caso "${observation.casoId}".`,
        );
      }

      if (humanEval.pontuacoes === null || humanEval.pontuacaoTotal === null) {
        throw new Error(
          `Pontuações obrigatórias ausentes para avaliação PRESENTE do caso "${observation.casoId}".`,
        );
      }

      const pontuacaoCalculada = calculateSummaryScore(humanEval.pontuacoes);
      if (humanEval.pontuacaoTotal !== pontuacaoCalculada) {
        throw new Error(
          `Pontuação total inválida para o caso "${observation.casoId}". Esperado: ${pontuacaoCalculada}. Recebido: ${humanEval.pontuacaoTotal}.`,
        );
      }

      somaPontuacoes += pontuacaoCalculada;
    }
  }

  const totalAvaliadosHumanos = statusCounts.PRESENTE;
  const totalElegiveisResumo =
    statusCounts.PRESENTE +
    statusCounts.PENDENTE_AVALIACAO_HUMANA +
    statusCounts.AUSENTE_INDEVIDO;

  const mediaQualidade =
    totalAvaliadosHumanos === 0
      ? 'não mensurado'
      : somaPontuacoes / totalAvaliadosHumanos;

  const aproveitamentoPercentual =
    totalAvaliadosHumanos === 0
      ? 'não mensurado'
      : (somaPontuacoes / (totalAvaliadosHumanos * 8)) * 100;

  const taxaFalhaGeracaoPercentual =
    totalElegiveisResumo === 0
      ? 'não mensurado'
      : (statusCounts.AUSENTE_INDEVIDO / totalElegiveisResumo) * 100;

  return {
    statusCounts,
    totalAvaliadosHumanos,
    totalElegiveisResumo,
    mediaQualidade,
    aproveitamentoPercentual,
    taxaFalhaGeracaoPercentual,
  };
}
