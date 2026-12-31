import { performance } from 'node:perf_hooks';

import { TECHNICAL_FALLBACK_REASONS } from '../../src/ai/constants/investigation-fallback.constants.js';
import type { InvestigationDecision } from '../../src/ai/interfaces/investigation-decision.interface.js';
import { InvestigationDecisionSchema } from '../../src/ai/schemas/investigation-decision.schema.js';
import { RoutingService } from '../../src/routing/routing.service.js';

import {
  CATEGORIAS_VALIDAS,
  DECISOES_VALIDAS,
  SETORES_FINAIS_VALIDOS,
} from './dataset-validator.js';
import { classifyI03SummaryStatus } from './summary-evaluator.js';
import type {
  EvaluationCase,
  EvaluationDataset,
  EvaluationInput,
  EvaluationObservation,
  EvaluationResult,
  MeasuredMetric,
} from './types.js';

export type InvestigationFunction = (
  mensagem: string,
  historico: string[],
  perguntasRealizadas: number,
  perguntasAnteriores: string[],
) => Promise<InvestigationDecision>;

function extractInput(input: EvaluationInput): EvaluationInput {
  return {
    mensagem: input.mensagem,
    historico: input.historico,
    perguntasRealizadas: input.perguntasRealizadas,
    perguntasAnteriores: input.perguntasAnteriores,
  };
}

function toRate(count: number, total: number): MeasuredMetric {
  if (total === 0) {
    return 'não mensurado';
  }

  return (count / total) * 100;
}

function calculateTimeMetrics(
  observacoes: EvaluationObservation[],
): Pick<
  EvaluationResult,
  | 'tempoMedioMs'
  | 'tempoMedianoMs'
  | 'tempoMinimoMs'
  | 'tempoMaximoMs'
> {
  if (observacoes.length === 0) {
    return {
      tempoMedioMs: 0,
      tempoMedianoMs: 0,
      tempoMinimoMs: 0,
      tempoMaximoMs: 0,
    };
  }

  const tempos = observacoes
    .map((observacao) => observacao.tempoProcessamentoMs)
    .sort((a, b) => a - b);

  const soma = tempos.reduce((total, tempo) => total + tempo, 0);
  const meio = Math.floor(tempos.length / 2);

  const tempoMedianoMs =
    tempos.length % 2 === 0
      ? (tempos[meio - 1] + tempos[meio]) / 2
      : tempos[meio];

  return {
    tempoMedioMs: soma / tempos.length,
    tempoMedianoMs,
    tempoMinimoMs: tempos[0],
    tempoMaximoMs: tempos[tempos.length - 1],
  };
}

async function evaluateCase(
  caso: EvaluationCase,
  investigate: InvestigationFunction,
  routingService: RoutingService,
): Promise<EvaluationObservation> {
  const inicio = performance.now();

  try {
    const entrada = extractInput(caso.entrada);

    const decisao = await investigate(
      entrada.mensagem,
      entrada.historico,
      entrada.perguntasRealizadas,
      entrada.perguntasAnteriores,
    );

    const isUnusableReturn =
      decisao === null ||
      decisao === undefined ||
      typeof decisao !== 'object' ||
      !DECISOES_VALIDAS.has(decisao.decisao);

    const isTechnicalFallback =
      !isUnusableReturn &&
      decisao.decisao === 'TRIAGEM_MANUAL' &&
      typeof decisao.motivoTriagem === 'string' &&
      TECHNICAL_FALLBACK_REASONS.has(decisao.motivoTriagem);

    let erroExecucao: string | undefined;
    let erroContrato: string | undefined;

    if (isUnusableReturn) {
      erroExecucao = 'Retorno inválido ou sem decisão utilizável.';
    } else if (isTechnicalFallback) {
      erroExecucao = decisao.motivoTriagem!;
    } else {
      const parsed = InvestigationDecisionSchema.safeParse(decisao);

      if (!parsed.success) {
        erroContrato = parsed.error.issues
          .map(
            (issue) =>
              `${issue.path.join('.') || 'decisao'}: ${issue.message}`,
          )
          .join('; ');
      } else if (
        parsed.data.decisao === 'CONCLUIR' &&
        parsed.data.analise?.categoria === null
      ) {
        erroContrato = 'CONCLUIR retornou analise.categoria nula.';
      }
    }

    let setorObtido: EvaluationObservation['setorObtido'] = null;

    if (
      erroExecucao === undefined &&
      decisao.decisao === 'CONCLUIR' &&
      decisao.analise?.categoria &&
      CATEGORIAS_VALIDAS.has(decisao.analise.categoria)
    ) {
      setorObtido = routingService.suggest(
        decisao.analise.categoria,
      ).setor;
    }

    const erroLegado = erroExecucao ?? erroContrato;
    const decisaoObtida = isUnusableReturn
      ? 'TRIAGEM_MANUAL'
      : decisao.decisao;
    const resumoObtido = isUnusableReturn
      ? null
      : (decisao.analise?.resumo ?? null);
    const statusResumo = classifyI03SummaryStatus(
      {
        decisaoObtida,
        resumoObtido,
        erroExecucao,
      },
      false,
    );

    return {
      casoId: caso.id,
      decisaoObtida,
      categoriaObtida: isUnusableReturn
        ? null
        : (decisao.analise?.categoria ?? null),
      setorObtido,
      justificativaObtida: isUnusableReturn
        ? null
        : (decisao.analise?.justificativa ?? null),
      perguntaObtida: isUnusableReturn ? null : (decisao.pergunta ?? null),
      informacoesFaltantesObtidas:
        !isUnusableReturn && Array.isArray(decisao.informacoesFaltantes)
          ? decisao.informacoesFaltantes
          : [],
      motivoTriagemObtido: isUnusableReturn
        ? null
        : (decisao.motivoTriagem ?? null),
      resumoObtido,
      tempoProcessamentoMs: performance.now() - inicio,
      statusResumo,
      ...(erroLegado !== undefined ? { erro: erroLegado } : {}),
      ...(erroExecucao !== undefined ? { erroExecucao } : {}),
      ...(erroContrato !== undefined ? { erroContrato } : {}),
    };
  } catch (error) {
    const safeMessage =
      error instanceof Error ? error.message : String(error);

    return {
      casoId: caso.id,
      decisaoObtida: 'TRIAGEM_MANUAL',
      categoriaObtida: null,
      setorObtido: null,
      justificativaObtida: null,
      perguntaObtida: null,
      informacoesFaltantesObtidas: [],
      motivoTriagemObtido: null,
      resumoObtido: null,
      tempoProcessamentoMs: performance.now() - inicio,
      statusResumo: 'NAO_AVALIADO_FALHA_TECNICA',
      erro: safeMessage,
      erroExecucao: safeMessage,
    };
  }
}

export async function evaluateDataset(
  dataset: EvaluationDataset,
  investigate: InvestigationFunction,
  routingService: RoutingService = new RoutingService(),
): Promise<EvaluationResult> {
  const observacoes: EvaluationObservation[] = [];

  for (const caso of dataset.casos) {
    const observacao = await evaluateCase(
      caso,
      investigate,
      routingService,
    );

    observacoes.push(observacao);
  }

  const observacoesPorId = new Map(
    observacoes.map((observacao) => [
      observacao.casoId,
      observacao,
    ]),
  );

  // Execuções sem erroExecucao nem erroContrato (campo legado mantido).
  const totalDecisoesValidas = observacoes.filter(
    (observacao) =>
      observacao.erroExecucao === undefined &&
      observacao.erroContrato === undefined,
  ).length;

  // I05 (Protocolo v1.6 §9.4): denominador inclui todos os casos elegíveis,
  // independentemente de erroExecucao ou erroContrato.
  const casosDecisaoElegiveis = dataset.casos.filter((caso) =>
    DECISOES_VALIDAS.has(caso.decisaoEsperada),
  );

  const totalDecisoesElegiveis = casosDecisaoElegiveis.length;

  const decisoesCorretas = casosDecisaoElegiveis.filter((caso) => {
    const observacao = observacoesPorId.get(caso.id);

    return (
      observacao !== undefined &&
      observacao.erroExecucao === undefined &&
      observacao.erroContrato === undefined &&
      observacao.decisaoObtida === caso.decisaoEsperada
    );
  }).length;

  // I01 (Protocolo v1.6 §4): CONCLUIR com categoriaEsperada válida.
  const casosClassificacaoValidos = dataset.casos.filter(
    (caso) =>
      caso.decisaoEsperada === 'CONCLUIR' &&
      caso.categoriaEsperada !== null &&
      CATEGORIAS_VALIDAS.has(caso.categoriaEsperada),
  );

  const totalClassificacoesValidas = casosClassificacaoValidos.length;

  const classificacoesCorretas = casosClassificacaoValidos.filter((caso) => {
    const observacao = observacoesPorId.get(caso.id);

    return (
      observacao !== undefined &&
      observacao.erroExecucao === undefined &&
      observacao.erroContrato === undefined &&
      observacao.decisaoObtida === 'CONCLUIR' &&
      observacao.categoriaObtida === caso.categoriaEsperada
    );
  }).length;

  // I02 (Protocolo v1.6 §5): somente setores finais válidos (exclui TRIAGEM_MANUAL e null).
  const casosEncaminhamentoValidos = dataset.casos.filter(
    (caso) =>
      caso.setorEsperado !== null &&
      SETORES_FINAIS_VALIDOS.has(caso.setorEsperado),
  );

  const totalEncaminhamentosValidos = casosEncaminhamentoValidos.length;
  const totalCasosExcluidosEncaminhamento =
    dataset.casos.length - totalEncaminhamentosValidos;

  const encaminhamentosCorretos = casosEncaminhamentoValidos.filter((caso) => {
    const observacao = observacoesPorId.get(caso.id);

    return (
      observacao !== undefined &&
      observacao.erroExecucao === undefined &&
      observacao.erroContrato === undefined &&
      observacao.decisaoObtida === 'CONCLUIR' &&
      observacao.setorObtido === caso.setorEsperado
    );
  }).length;

  const totalCasos = dataset.casos.length;

  const totalFalhasExecucao = observacoes.filter(
    (observacao) => observacao.erroExecucao !== undefined,
  ).length;

  const totalViolacoesContrato = observacoes.filter(
    (observacao) => observacao.erroContrato !== undefined,
  ).length;

  const totalFalhasTecnicas = observacoes.filter(
    (observacao) =>
      observacao.erroExecucao !== undefined ||
      observacao.erroContrato !== undefined,
  ).length;

  // As falhas continuam incluídas nas métricas de tempo (I04).
  const metricasTempo = calculateTimeMetrics(observacoes);

  return {
    observacoes,
    totalCasos,
    totalDecisoesValidas,
    totalDecisoesElegiveis,
    decisoesCorretas,
    totalClassificacoesValidas,
    classificacoesCorretas,
    totalEncaminhamentosValidos,
    encaminhamentosCorretos,
    totalCasosExcluidosEncaminhamento,
    totalFalhasExecucao,
    taxaFalhaExecucao: toRate(totalFalhasExecucao, totalCasos),
    totalViolacoesContrato,
    taxaViolacaoContrato: toRate(totalViolacoesContrato, totalCasos),
    totalFalhasTecnicas,
    taxaFalhaTecnica: toRate(totalFalhasTecnicas, totalCasos),
    ...metricasTempo,
  };
}
