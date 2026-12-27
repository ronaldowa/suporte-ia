
import { performance } from 'node:perf_hooks';

import type { InvestigationDecision } from '../../src/ai/interfaces/investigation-decision.interface.js';
import { RoutingService } from '../../src/routing/routing.service.js';

import type {
  EvaluationCase,
  EvaluationDataset,
  EvaluationObservation,
  EvaluationResult,
  EvaluationInput,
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

    let setorObtido: EvaluationObservation['setorObtido'] = null;

    if (
      decisao.decisao === 'CONCLUIR' &&
      decisao.analise?.categoria
    ) {
      setorObtido = routingService.suggest(
        decisao.analise.categoria,
      ).setor;
    }

    return {
      casoId: caso.id,
      decisaoObtida: decisao.decisao,
      categoriaObtida: decisao.analise?.categoria ?? null,
      setorObtido,
      justificativaObtida: decisao.analise?.justificativa ?? null,
      perguntaObtida: decisao.pergunta ?? null,
      informacoesFaltantesObtidas: decisao.informacoesFaltantes,
      motivoTriagemObtido: decisao.motivoTriagem ?? null,
      resumoObtido: decisao.analise?.resumo ?? null,
      tempoProcessamentoMs: performance.now() - inicio,
    };
  } catch (error) {
    return {
      casoId: caso.id,
      decisaoObtida: 'TRIAGEM_MANUAL',
      categoriaObtida: null,
      setorObtido: null,
      justificativaObtida: null,
      perguntaObtida: null,
      informacoesFaltantesObtidas: [],
      motivoTriagemObtido: 'Falha durante a execução da avaliação.',
      resumoObtido: null,
      tempoProcessamentoMs: performance.now() - inicio,
      erro: error instanceof Error ? error.message : String(error),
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

  // Uma execução com erro não representa uma decisão válida do modelo.
  const casosComExecucaoValida = dataset.casos.filter((caso) => {
    const observacao = observacoesPorId.get(caso.id);

    return observacao !== undefined && observacao.erro === undefined;
  });

  const totalDecisoesValidas = casosComExecucaoValida.length;

  const decisoesCorretas = casosComExecucaoValida.filter((caso) => {
    const observacao = observacoesPorId.get(caso.id);

    return observacao?.decisaoObtida === caso.decisaoEsperada;
  }).length;

  // O denominador considera somente casos de conclusão executados sem erro.
  const casosClassificacaoValidos = casosComExecucaoValida.filter(
    (caso) => caso.decisaoEsperada === 'CONCLUIR',
  );

  const totalClassificacoesValidas = casosClassificacaoValidos.length;

  const classificacoesCorretas = casosClassificacaoValidos.filter(
    (caso) => {
      const observacao = observacoesPorId.get(caso.id);

      return (
        observacao?.decisaoObtida === 'CONCLUIR' &&
        observacao.categoriaObtida === caso.categoriaEsperada
      );
    },
  ).length;

  // O denominador considera somente encaminhamentos executados sem erro.
  const casosEncaminhamentoValidos = casosComExecucaoValida.filter(
    (caso) => caso.setorEsperado !== null,
  );

  const totalEncaminhamentosValidos =
    casosEncaminhamentoValidos.length;

  const encaminhamentosCorretos = casosEncaminhamentoValidos.filter(
    (caso) => {
      const observacao = observacoesPorId.get(caso.id);

      return (
        observacao?.decisaoObtida === 'CONCLUIR' &&
        observacao.setorObtido === caso.setorEsperado
      );
    },
  ).length;

  // As falhas continuam incluídas nas métricas de tempo.
  const metricasTempo = calculateTimeMetrics(observacoes);

  return {
    observacoes,
    totalCasos: dataset.casos.length,
    totalDecisoesValidas,
    decisoesCorretas,
    totalClassificacoesValidas,
    classificacoesCorretas,
    totalEncaminhamentosValidos,
    encaminhamentosCorretos,
    ...metricasTempo,
  };
}
