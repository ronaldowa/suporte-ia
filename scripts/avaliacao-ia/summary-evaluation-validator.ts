import {
  I03_SUMMARY_STATUSES,
  calculateSummaryScore,
  validateSummaryScores,
} from './summary-evaluator.js';

import type {
  SummaryEvaluationDocument,
  SummaryHumanEvaluation,
} from './types.js';

const ISO_8601_WITH_TIME_AND_TZ =
  /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d+)?(?:Z|[+-]\d{2}:\d{2})$/;

const SEMVER_PATTERN = /^\d+\.\d+\.\d+$/;

function isNonEmptyString(value: unknown): value is string {
  return typeof value === 'string' && value.trim().length > 0;
}

export interface ValidateSummaryEvaluationOptions {
  /**
   * Habilita compatibilidade retroativa estrita para registros legados v1.0.0
   * (sem `statusResumo` explícito). Novos documentos (>= 2.0.0) exigem
   * metadados completos §10.3.2 e timestamp ISO-8601 com hora e fuso.
   */
  isLegacyV1?: boolean;
}

export function validateSummaryEvaluation(
  evaluation: SummaryHumanEvaluation,
  options: ValidateSummaryEvaluationOptions = {},
): void {
  const isLegacyV1 = options.isLegacyV1 === true;

  if (!isNonEmptyString(evaluation.casoId)) {
    throw new Error('O identificador do caso é obrigatório.');
  }

  if (!isNonEmptyString(evaluation.execucaoId)) {
    throw new Error('O identificador da execução é obrigatório.');
  }

  if (!isNonEmptyString(evaluation.avaliador)) {
    throw new Error('O avaliador é obrigatório.');
  }

  if (!isNonEmptyString(evaluation.dataAvaliacao)) {
    throw new Error('A data da avaliação é obrigatória.');
  }

  if (Number.isNaN(Date.parse(evaluation.dataAvaliacao))) {
    throw new Error('A data da avaliação é inválida.');
  }

  if (
    (!isLegacyV1 || evaluation.statusResumo !== undefined) &&
    !ISO_8601_WITH_TIME_AND_TZ.test(evaluation.dataAvaliacao)
  ) {
    throw new Error(
      'A data da avaliação deve seguir ISO-8601 completo com hora e fuso horário.',
    );
  }

  if (
    evaluation.statusResumo !== undefined &&
    !I03_SUMMARY_STATUSES.has(evaluation.statusResumo)
  ) {
    throw new Error(
      `statusResumo inválido: "${String(evaluation.statusResumo)}".`,
    );
  }

  const hasObservacoes = isNonEmptyString(evaluation.observacoes);
  const status = evaluation.statusResumo;

  if (status === 'AUSENTE_INDEVIDO') {
    if (!hasObservacoes) {
      throw new Error(
        'observacoes é obrigatório quando statusResumo for AUSENTE_INDEVIDO.',
      );
    }

    if (evaluation.pontuacoes !== null || evaluation.pontuacaoTotal !== null) {
      throw new Error(
        'AUSENTE_INDEVIDO não deve receber pontuações numéricas fictícias.',
      );
    }

    return;
  }

  if (status === 'PENDENTE_AVALIACAO_HUMANA') {
    if (!isNonEmptyString(evaluation.resumoAvaliado)) {
      throw new Error('O resumo avaliado não pode estar vazio.');
    }

    if (evaluation.pontuacoes !== null || evaluation.pontuacaoTotal !== null) {
      throw new Error(
        'PENDENTE_AVALIACAO_HUMANA não deve receber pontuações numéricas fictícias.',
      );
    }

    return;
  }

  if (
    status === 'NAO_APLICAVEL_CONTRATO' ||
    status === 'NAO_AVALIADO_FALHA_TECNICA'
  ) {
    if (evaluation.pontuacoes !== null || evaluation.pontuacaoTotal !== null) {
      throw new Error(
        `${status} não deve receber pontuações numéricas fictícias.`,
      );
    }

    return;
  }

  // status === 'PRESENTE' ou registro legado (statusResumo === undefined)
  if (!isNonEmptyString(evaluation.resumoAvaliado)) {
    throw new Error('O resumo avaliado não pode estar vazio.');
  }

  if (evaluation.pontuacoes === null || evaluation.pontuacaoTotal === null) {
    throw new Error(
      'Pontuações e pontuação total são obrigatórias para avaliação PRESENTE.',
    );
  }

  validateSummaryScores(evaluation.pontuacoes);

  const pontuacaoCalculada = calculateSummaryScore(evaluation.pontuacoes);

  if (evaluation.pontuacaoTotal !== pontuacaoCalculada) {
    throw new Error(
      `Pontuação total inválida. Esperado: ${pontuacaoCalculada}. Recebido: ${evaluation.pontuacaoTotal}.`,
    );
  }

  if (
    (status === 'PRESENTE' || !isLegacyV1) &&
    evaluation.pontuacaoTotal < 8 &&
    !hasObservacoes
  ) {
    throw new Error(
      'observacoes é obrigatório quando pontuacaoTotal for inferior a 8.',
    );
  }
}

export function validateSummaryEvaluationDocument(
  document: SummaryEvaluationDocument,
): void {
  if (!isNonEmptyString(document.versao) || !SEMVER_PATTERN.test(document.versao)) {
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

  const isLegacyV1 = document.versao === '1.0.0';

  if (!isLegacyV1) {
    if (!isNonEmptyString(document.versaoProtocolo)) {
      throw new Error(
        'Metadado obrigatório ausente em documento >= 2.0.0: versaoProtocolo.',
      );
    }

    if (!isNonEmptyString(document.versaoDataset)) {
      throw new Error(
        'Metadado obrigatório ausente em documento >= 2.0.0: versaoDataset.',
      );
    }

    if (!isNonEmptyString(document.execucaoId)) {
      throw new Error(
        'Metadado obrigatório ausente em documento >= 2.0.0: execucaoId.',
      );
    }
  }

  for (const evaluation of document.avaliacoes) {
    validateSummaryEvaluation(evaluation, { isLegacyV1 });
  }
}
