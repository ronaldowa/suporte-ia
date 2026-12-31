/**
 * Motivos de fallback técnico (erroExecucao conforme Protocolo v1.6 §6.2).
 * Apenas estes motivos devem ser classificados como falha técnica de execução.
 */
export const MOTIVO_FALLBACK_ERRO_EXECUCAO =
  'Não foi possível concluir a investigação automaticamente.';

export const MOTIVO_FALLBACK_CATEGORIA_INVALIDA =
  'A IA não forneceu uma categoria válida para a conclusão.';

/**
 * Motivos de triagem manual / guardrails determinísticos (não são erroExecucao).
 */
export const MOTIVO_TRIAGEM_CONTAGEM_INVALIDA =
  'Contagem de perguntas inválida ou fora do limite permitido.';

export const MOTIVO_TRIAGEM_LIMITE_PERGUNTAS =
  'O limite de três perguntas complementares foi atingido.';

export const MOTIVO_TRIAGEM_PERGUNTA_REPETIDA =
  'A IA tentou repetir uma pergunta já realizada.';

/**
 * Conjunto exclusivo dos fallbacks técnicos de execução do InvestigationService.
 */
export const TECHNICAL_FALLBACK_REASONS: ReadonlySet<string> = new Set([
  MOTIVO_FALLBACK_ERRO_EXECUCAO,
  MOTIVO_FALLBACK_CATEGORIA_INVALIDA,
]);
