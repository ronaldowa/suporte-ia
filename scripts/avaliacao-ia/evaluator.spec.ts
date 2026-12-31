
import { describe, expect, it, vi } from 'vitest';

import {
  MOTIVO_FALLBACK_CATEGORIA_INVALIDA,
  MOTIVO_FALLBACK_ERRO_EXECUCAO,
  MOTIVO_TRIAGEM_CONTAGEM_INVALIDA,
  MOTIVO_TRIAGEM_LIMITE_PERGUNTAS,
  MOTIVO_TRIAGEM_PERGUNTA_REPETIDA,
} from '../../src/ai/constants/investigation-fallback.constants.js';
import type { TicketCategory } from '../../src/ai/interfaces/ai-analysis.interface.js';
import type { InvestigationDecision } from '../../src/ai/interfaces/investigation-decision.interface.js';
import { RoutingService } from '../../src/routing/routing.service.js';

import { evaluateDataset } from './evaluator.js';
import type {
  EvaluationCase,
  EvaluationDataset,
} from './types.js';

function criarCaso(
  dados: Partial<EvaluationCase> = {},
): EvaluationCase {
  return {
    id: 'ENT-001',
    categoriaContexto: 'ENTREGA',
    descricao: 'Atraso na entrega.',
    entrada: {
      mensagem: 'Meu pedido está atrasado.',
      historico: [],
      perguntasRealizadas: 0,
      perguntasAnteriores: [],
    },
    decisaoEsperada: 'CONCLUIR',
    categoriaEsperada: 'ENTREGA',
    setorEsperado: 'LOGISTICA',
    justificativaReferencia: 'Atraso informado pelo cliente.',
    criteriosResumo: ['Registrar o atraso.'],
    ...dados,
  };
}

function criarDataset(
  casos: EvaluationCase[],
): EvaluationDataset {
  return {
    versao: '1.0.0',
    descricao: 'Dataset controlado de testes.',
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
      criterios: [
        {
          id: 'fidelidade',
          descricao: 'Fidelidade aos fatos.',
          pontuacao: {
            0: 'Incorreto.',
            1: 'Parcial.',
            2: 'Correto.',
          },
        },
        {
          id: 'problema_principal',
          descricao: 'Problema principal.',
          pontuacao: {
            0: 'Não identificado.',
            1: 'Parcialmente identificado.',
            2: 'Identificado.',
          },
        },
        {
          id: 'informacoes_importantes',
          descricao: 'Informações importantes.',
          pontuacao: {
            0: 'Omitidas.',
            1: 'Parciais.',
            2: 'Preservadas.',
          },
        },
        {
          id: 'ausencia_alucinacoes',
          descricao: 'Ausência de alucinações.',
          pontuacao: {
            0: 'Informações inventadas.',
            1: 'Imprecisões.',
            2: 'Sem invenções.',
          },
        },
      ],
      regraFalha: 'Resumo ausente é falha.',
    },
    observacao: 'Dataset exclusivo dos testes automatizados.',
  };
}

function criarConclusao(
  categoria: TicketCategory = 'ENTREGA',
): InvestigationDecision {
  return {
    decisao: 'CONCLUIR',
    analise: {
      categoria,
      confianca: 0.95,
      justificativa: 'Problema identificado.',
      resumo: 'Cliente informa atraso na entrega.',
    },
    pergunta: null,
    informacoesFaltantes: [],
    motivoTriagem: null,
  };
}

describe('evaluateDataset', () => {
  it('deve calcular corretamente classificação e encaminhamento', async () => {
    const dataset = criarDataset([
      criarCaso(),
    ]);

    const investigar = vi.fn().mockResolvedValue(
      criarConclusao('ENTREGA'),
    );

    const resultado = await evaluateDataset(
      dataset,
      investigar,
      new RoutingService(),
    );

    expect(resultado.totalCasos).toBe(1);
    expect(resultado.totalDecisoesValidas).toBe(1);
    expect(resultado.decisoesCorretas).toBe(1);
    expect(resultado.totalClassificacoesValidas).toBe(1);
    expect(resultado.classificacoesCorretas).toBe(1);
    expect(resultado.totalEncaminhamentosValidos).toBe(1);
    expect(resultado.encaminhamentosCorretos).toBe(1);
    expect(resultado.totalCasosExcluidosEncaminhamento).toBe(0);

    expect(resultado.observacoes[0].setorObtido).toBe('LOGISTICA');
    expect(investigar).toHaveBeenCalledTimes(1);
  });

  it('deve registrar corretamente uma decisão PERGUNTAR', async () => {
    const dataset = criarDataset([
      criarCaso({
        decisaoEsperada: 'PERGUNTAR',
        categoriaEsperada: null,
        setorEsperado: null,
        perguntaEsperada: 'Qual é o número do pedido?',
      }),
    ]);

    const investigar = vi.fn().mockResolvedValue({
      decisao: 'PERGUNTAR',
      analise: null,
      pergunta: 'Qual é o número do pedido?',
      informacoesFaltantes: ['Número do pedido'],
      motivoTriagem: null,
    });

    const resultado = await evaluateDataset(dataset, investigar);

    expect(resultado.decisoesCorretas).toBe(1);
    expect(resultado.classificacoesCorretas).toBe(0);
    expect(resultado.totalClassificacoesValidas).toBe(0);
    expect(resultado.totalEncaminhamentosValidos).toBe(0);
    expect(resultado.totalCasosExcluidosEncaminhamento).toBe(1);
    expect(resultado.observacoes[0].perguntaObtida).toBe(
      'Qual é o número do pedido?',
    );
  });

  it('deve registrar corretamente uma decisão TRIAGEM_MANUAL', async () => {
    const dataset = criarDataset([
      criarCaso({
        decisaoEsperada: 'TRIAGEM_MANUAL',
        categoriaEsperada: null,
        setorEsperado: null,
      }),
    ]);

    const investigar = vi.fn().mockResolvedValue({
      decisao: 'TRIAGEM_MANUAL',
      analise: null,
      pergunta: null,
      informacoesFaltantes: [],
      motivoTriagem: 'Informações insuficientes.',
    });

    const resultado = await evaluateDataset(dataset, investigar);

    expect(resultado.decisoesCorretas).toBe(1);
    expect(resultado.totalDecisoesValidas).toBe(1);
    expect(resultado.totalCasosExcluidosEncaminhamento).toBe(1);
    expect(resultado.observacoes[0].motivoTriagemObtido).toBe(
      'Informações insuficientes.',
    );
    expect(resultado.observacoes[0].erro).toBeUndefined();
  });

  it('deve identificar uma categoria incorreta', async () => {
    const dataset = criarDataset([
      criarCaso(),
    ]);

    const investigar = vi.fn().mockResolvedValue(
      criarConclusao('PAGAMENTO'),
    );

    const resultado = await evaluateDataset(dataset, investigar);

    expect(resultado.decisoesCorretas).toBe(1);
    expect(resultado.classificacoesCorretas).toBe(0);
    expect(resultado.encaminhamentosCorretos).toBe(0);
    expect(resultado.observacoes[0].setorObtido).toBe('FINANCEIRO');
  });

  it('deve registrar uma falha sem interromper os demais casos', async () => {
    const dataset = criarDataset([
      criarCaso({ id: 'ENT-001' }),
      criarCaso({ id: 'ENT-002' }),
    ]);

    const investigar = vi
      .fn()
      .mockRejectedValueOnce(new Error('Falha simulada'))
      .mockResolvedValueOnce(criarConclusao('ENTREGA'));

    const resultado = await evaluateDataset(dataset, investigar);

    expect(resultado.totalCasos).toBe(2);
    expect(resultado.totalDecisoesValidas).toBe(1);
    expect(resultado.totalDecisoesElegiveis).toBe(2);
    expect(resultado.observacoes).toHaveLength(2);
    expect(resultado.observacoes[0].erroExecucao).toBe('Falha simulada');
    expect(resultado.observacoes[0].erroContrato).toBeUndefined();
    expect(resultado.observacoes[0].motivoTriagemObtido).toBeNull();
    expect(resultado.observacoes[0].erro).toBe('Falha simulada');
    expect(resultado.observacoes[1].erroExecucao).toBeUndefined();
    expect(resultado.observacoes[1].erroContrato).toBeUndefined();
    expect(resultado.observacoes[1].erro).toBeUndefined();
    expect(resultado.totalFalhasExecucao).toBe(1);
    expect(resultado.totalViolacoesContrato).toBe(0);
    expect(resultado.totalFalhasTecnicas).toBe(1);
    expect(resultado.decisoesCorretas).toBe(1);
  });

  it('não deve contar uma falha de execução como TRIAGEM_MANUAL correta', async () => {
    const dataset = criarDataset([
      criarCaso({
        decisaoEsperada: 'TRIAGEM_MANUAL',
        categoriaEsperada: null,
        setorEsperado: null,
      }),
    ]);

    const investigar = vi
      .fn()
      .mockRejectedValue(new Error('Falha simulada'));

    const resultado = await evaluateDataset(dataset, investigar);

    expect(resultado.totalDecisoesValidas).toBe(0);
    expect(resultado.totalDecisoesElegiveis).toBe(1);
    expect(resultado.decisoesCorretas).toBe(0);
    expect(resultado.totalFalhasExecucao).toBe(1);
    expect(resultado.totalViolacoesContrato).toBe(0);
    expect(resultado.totalFalhasTecnicas).toBe(1);

    expect(resultado.observacoes[0].decisaoObtida).toBe(
      'TRIAGEM_MANUAL',
    );
    expect(resultado.observacoes[0].motivoTriagemObtido).toBeNull();
    expect(resultado.observacoes[0].erroExecucao).toBe('Falha simulada');
    expect(resultado.observacoes[0].erroContrato).toBeUndefined();
    expect(resultado.observacoes[0].erro).toBe('Falha simulada');
  });

  it('deve manter falhas técnicas nos denominadores de classificação e encaminhamento', async () => {
    const dataset = criarDataset([
      criarCaso({
        decisaoEsperada: 'CONCLUIR',
        categoriaEsperada: 'ENTREGA',
        setorEsperado: 'LOGISTICA',
      }),
    ]);

    const investigar = vi
      .fn()
      .mockRejectedValue(new Error('Falha simulada'));

    const resultado = await evaluateDataset(dataset, investigar);

    expect(resultado.totalCasos).toBe(1);
    expect(resultado.totalDecisoesValidas).toBe(0);
    expect(resultado.totalDecisoesElegiveis).toBe(1);
    expect(resultado.totalClassificacoesValidas).toBe(1);
    expect(resultado.totalEncaminhamentosValidos).toBe(1);
    expect(resultado.totalCasosExcluidosEncaminhamento).toBe(0);

    expect(resultado.decisoesCorretas).toBe(0);
    expect(resultado.classificacoesCorretas).toBe(0);
    expect(resultado.encaminhamentosCorretos).toBe(0);

    expect(resultado.observacoes[0].erroExecucao).toBe('Falha simulada');
    expect(resultado.observacoes[0].erroContrato).toBeUndefined();
    expect(resultado.observacoes[0].erro).toBe('Falha simulada');
  });

  it('deve reconhecer contingência técnica retornada como TRIAGEM_MANUAL', async () => {
    const dataset = criarDataset([
      criarCaso({
        decisaoEsperada: 'CONCLUIR',
        categoriaEsperada: 'ENTREGA',
        setorEsperado: 'LOGISTICA',
      }),
    ]);

    const investigar = vi.fn().mockResolvedValue({
      decisao: 'TRIAGEM_MANUAL',
      analise: null,
      pergunta: null,
      informacoesFaltantes: [],
      motivoTriagem:
        'Não foi possível concluir a investigação automaticamente.',
    });

    const resultado = await evaluateDataset(dataset, investigar);

    expect(resultado.totalDecisoesValidas).toBe(0);
    expect(resultado.totalDecisoesElegiveis).toBe(1);
    expect(resultado.decisoesCorretas).toBe(0);

    expect(resultado.totalClassificacoesValidas).toBe(1);
    expect(resultado.classificacoesCorretas).toBe(0);

    expect(resultado.totalEncaminhamentosValidos).toBe(1);
    expect(resultado.encaminhamentosCorretos).toBe(0);

    expect(resultado.totalFalhasExecucao).toBe(1);
    expect(resultado.totalViolacoesContrato).toBe(0);
    expect(resultado.totalFalhasTecnicas).toBe(1);

    expect(resultado.observacoes[0].decisaoObtida).toBe(
      'TRIAGEM_MANUAL',
    );
    expect(resultado.observacoes[0].motivoTriagemObtido).toBe(
      MOTIVO_FALLBACK_ERRO_EXECUCAO,
    );
    expect(resultado.observacoes[0].erroExecucao).toBe(
      MOTIVO_FALLBACK_ERRO_EXECUCAO,
    );
    expect(resultado.observacoes[0].erroContrato).toBeUndefined();
    expect(resultado.observacoes[0].erro).toBe(
      MOTIVO_FALLBACK_ERRO_EXECUCAO,
    );
  });

  it('deve excluir OUTROS com TRIAGEM_MANUAL do denominador de I02', async () => {
    const dataset = criarDataset([
      criarCaso({
        id: 'OUT-002',
        categoriaContexto: 'OUTROS',
        decisaoEsperada: 'CONCLUIR',
        categoriaEsperada: 'OUTROS',
        setorEsperado: 'TRIAGEM_MANUAL',
      }),
    ]);

    const investigar = vi.fn().mockResolvedValue(
      criarConclusao('OUTROS'),
    );

    const resultado = await evaluateDataset(dataset, investigar);

    expect(resultado.totalClassificacoesValidas).toBe(1);
    expect(resultado.classificacoesCorretas).toBe(1);

    expect(resultado.totalEncaminhamentosValidos).toBe(0);
    expect(resultado.encaminhamentosCorretos).toBe(0);
    expect(resultado.totalCasosExcluidosEncaminhamento).toBe(1);
  });

  it('deve calcular as métricas de tempo para uma quantidade ímpar de casos', async () => {
    const dataset = criarDataset([
      criarCaso({ id: 'ENT-001' }),
      criarCaso({ id: 'ENT-002' }),
      criarCaso({ id: 'ENT-003' }),
    ]);

    const investigar = vi.fn().mockImplementation(async () => {
      await new Promise((resolve) => setTimeout(resolve, 20));
      return criarConclusao('ENTREGA');
    });

    const resultado = await evaluateDataset(dataset, investigar);

    expect(resultado.tempoMedioMs).toBeGreaterThan(0);
    expect(resultado.tempoMedianoMs).toBeGreaterThan(0);
    expect(resultado.tempoMinimoMs).toBeGreaterThan(0);
    expect(resultado.tempoMaximoMs).toBeGreaterThan(0);

    expect(resultado.tempoMinimoMs).toBeLessThanOrEqual(
      resultado.tempoMedianoMs,
    );

    expect(resultado.tempoMedianoMs).toBeLessThanOrEqual(
      resultado.tempoMaximoMs,
    );

    expect(resultado.tempoMedioMs).toBeGreaterThanOrEqual(
      resultado.tempoMinimoMs,
    );

    expect(resultado.tempoMedioMs).toBeLessThanOrEqual(
      resultado.tempoMaximoMs,
    );
  });

  it('deve calcular as métricas de tempo para uma quantidade par de casos', async () => {
    const dataset = criarDataset([
      criarCaso({ id: 'ENT-001' }),
      criarCaso({ id: 'ENT-002' }),
    ]);

    const investigar = vi.fn().mockResolvedValue(
      criarConclusao('ENTREGA'),
    );

    const resultado = await evaluateDataset(dataset, investigar);

    const temposOrdenados = resultado.observacoes
      .map((observacao) => observacao.tempoProcessamentoMs)
      .sort((a, b) => a - b);

    const medianaEsperada =
      (temposOrdenados[0] + temposOrdenados[1]) / 2;

    expect(resultado.tempoMedianoMs).toBe(medianaEsperada);
  });

  it('deve incluir falhas nas métricas de tempo', async () => {
    const dataset = criarDataset([
      criarCaso({ id: 'ENT-001' }),
      criarCaso({ id: 'ENT-002' }),
    ]);

    const investigar = vi
      .fn()
      .mockRejectedValueOnce(new Error('Falha simulada'))
      .mockResolvedValueOnce(criarConclusao('ENTREGA'));

    const resultado = await evaluateDataset(dataset, investigar);

    const tempos = resultado.observacoes.map(
      (observacao) => observacao.tempoProcessamentoMs,
    );

    expect(resultado.tempoMedioMs).toBeGreaterThan(0);
    expect(resultado.tempoMinimoMs).toBe(Math.min(...tempos));
    expect(resultado.tempoMaximoMs).toBe(Math.max(...tempos));
  });

  it('deve retornar zero nas métricas de tempo quando o dataset estiver vazio', async () => {
    const dataset = criarDataset([]);

    const investigar = vi.fn();

    const resultado = await evaluateDataset(dataset, investigar);

    expect(resultado.totalCasos).toBe(0);
    expect(resultado.totalDecisoesValidas).toBe(0);
    expect(resultado.totalDecisoesElegiveis).toBe(0);
    expect(resultado.totalClassificacoesValidas).toBe(0);
    expect(resultado.totalEncaminhamentosValidos).toBe(0);
    expect(resultado.totalCasosExcluidosEncaminhamento).toBe(0);
    expect(resultado.totalFalhasExecucao).toBe(0);
    expect(resultado.taxaFalhaExecucao).toBe('não mensurado');
    expect(resultado.totalViolacoesContrato).toBe(0);
    expect(resultado.taxaViolacaoContrato).toBe('não mensurado');
    expect(resultado.totalFalhasTecnicas).toBe(0);
    expect(resultado.taxaFalhaTecnica).toBe('não mensurado');
    expect(resultado.tempoMedioMs).toBe(0);
    expect(resultado.tempoMedianoMs).toBe(0);
    expect(resultado.tempoMinimoMs).toBe(0);
    expect(resultado.tempoMaximoMs).toBe(0);
    expect(investigar).not.toHaveBeenCalled();
  });

  it('deve classificar MOTIVO_FALLBACK_CATEGORIA_INVALIDA como erroExecucao', async () => {
    const dataset = criarDataset([criarCaso()]);
    const investigar = vi.fn().mockResolvedValue({
      decisao: 'TRIAGEM_MANUAL',
      analise: null,
      pergunta: null,
      informacoesFaltantes: [],
      motivoTriagem: MOTIVO_FALLBACK_CATEGORIA_INVALIDA,
    });

    const resultado = await evaluateDataset(dataset, investigar);

    expect(resultado.totalDecisoesElegiveis).toBe(1);
    expect(resultado.totalDecisoesValidas).toBe(0);
    expect(resultado.decisoesCorretas).toBe(0);
    expect(resultado.totalFalhasExecucao).toBe(1);
    expect(resultado.totalViolacoesContrato).toBe(0);
    expect(resultado.observacoes[0].erroExecucao).toBe(
      MOTIVO_FALLBACK_CATEGORIA_INVALIDA,
    );
    expect(resultado.observacoes[0].erroContrato).toBeUndefined();
  });

  it('não deve classificar motivos de guardrail/triagem legítima como erroExecucao ou erroContrato', async () => {
    const motivos = [
      MOTIVO_TRIAGEM_CONTAGEM_INVALIDA,
      MOTIVO_TRIAGEM_LIMITE_PERGUNTAS,
      MOTIVO_TRIAGEM_PERGUNTA_REPETIDA,
    ];
    const dataset = criarDataset(
      motivos.map((_, index) =>
        criarCaso({
          id: `TRI-00${index + 1}`,
          decisaoEsperada: 'TRIAGEM_MANUAL',
          categoriaEsperada: null,
          setorEsperado: null,
        }),
      ),
    );
    const investigar = vi.fn().mockImplementation(async () => {
      const idx = investigar.mock.calls.length - 1;
      return {
        decisao: 'TRIAGEM_MANUAL',
        analise: null,
        pergunta: null,
        informacoesFaltantes: [],
        motivoTriagem: motivos[idx],
      };
    });

    const resultado = await evaluateDataset(dataset, investigar);

    expect(resultado.totalDecisoesElegiveis).toBe(3);
    expect(resultado.totalDecisoesValidas).toBe(3);
    expect(resultado.decisoesCorretas).toBe(3);
    expect(resultado.totalFalhasExecucao).toBe(0);
    expect(resultado.totalViolacoesContrato).toBe(0);
    expect(resultado.totalFalhasTecnicas).toBe(0);
    expect(resultado.taxaFalhaExecucao).toBe(0);
    expect(resultado.taxaViolacaoContrato).toBe(0);
    expect(resultado.taxaFalhaTecnica).toBe(0);
  });

  it('deve classificar CONCLUIR com categoria null como erroContrato sem erroExecucao', async () => {
    const dataset = criarDataset([criarCaso()]);
    const investigar = vi.fn().mockResolvedValue({
      decisao: 'CONCLUIR',
      analise: {
        categoria: null,
        confianca: 0.5,
        justificativa: 'Sem categoria.',
        resumo: 'Resumo preenchido.',
      },
      pergunta: null,
      informacoesFaltantes: [],
      motivoTriagem: null,
    });

    const resultado = await evaluateDataset(dataset, investigar);

    expect(resultado.totalDecisoesElegiveis).toBe(1);
    expect(resultado.totalClassificacoesValidas).toBe(1);
    expect(resultado.totalEncaminhamentosValidos).toBe(1);
    expect(resultado.totalDecisoesValidas).toBe(0);
    expect(resultado.decisoesCorretas).toBe(0);
    expect(resultado.classificacoesCorretas).toBe(0);
    expect(resultado.encaminhamentosCorretos).toBe(0);
    expect(resultado.totalFalhasExecucao).toBe(0);
    expect(resultado.totalViolacoesContrato).toBe(1);
    expect(resultado.totalFalhasTecnicas).toBe(1);
    expect(resultado.observacoes[0].erroExecucao).toBeUndefined();
    expect(resultado.observacoes[0].erroContrato).toBeDefined();
    expect(resultado.observacoes[0].setorObtido).toBeNull();
  });

  it('deve classificar violações estruturais de CONCLUIR, PERGUNTAR e TRIAGEM_MANUAL como erroContrato', async () => {
    const dataset = criarDataset([
      criarCaso({ id: 'C-RESUMO', decisaoEsperada: 'CONCLUIR' }),
      criarCaso({ id: 'C-NULL', decisaoEsperada: 'CONCLUIR' }),
      criarCaso({
        id: 'P-SEM',
        decisaoEsperada: 'PERGUNTAR',
        categoriaEsperada: null,
        setorEsperado: null,
      }),
      criarCaso({
        id: 'P-ANALISE',
        decisaoEsperada: 'PERGUNTAR',
        categoriaEsperada: null,
        setorEsperado: null,
      }),
      criarCaso({
        id: 'T-SEM',
        decisaoEsperada: 'TRIAGEM_MANUAL',
        categoriaEsperada: null,
        setorEsperado: null,
      }),
      criarCaso({
        id: 'T-ANALISE',
        decisaoEsperada: 'TRIAGEM_MANUAL',
        categoriaEsperada: null,
        setorEsperado: null,
      }),
    ]);

    const respostas = [
      {
        decisao: 'CONCLUIR',
        analise: {
          categoria: 'ENTREGA',
          confianca: 0.9,
          justificativa: 'Ok.',
          resumo: '   ',
        },
        pergunta: null,
        informacoesFaltantes: [],
        motivoTriagem: null,
      },
      {
        decisao: 'CONCLUIR',
        analise: null,
        pergunta: null,
        informacoesFaltantes: [],
        motivoTriagem: null,
      },
      {
        decisao: 'PERGUNTAR',
        analise: null,
        pergunta: null,
        informacoesFaltantes: ['Prazo'],
        motivoTriagem: null,
      },
      {
        decisao: 'PERGUNTAR',
        analise: {
          categoria: 'ENTREGA',
          confianca: 0.8,
          justificativa: 'Indevida.',
          resumo: 'Indevido.',
        },
        pergunta: 'Qual o prazo?',
        informacoesFaltantes: ['Prazo'],
        motivoTriagem: null,
      },
      {
        decisao: 'TRIAGEM_MANUAL',
        analise: null,
        pergunta: null,
        informacoesFaltantes: [],
        motivoTriagem: null,
      },
      {
        decisao: 'TRIAGEM_MANUAL',
        analise: {
          categoria: 'ENTREGA',
          confianca: 0.8,
          justificativa: 'Indevida.',
          resumo: 'Indevido.',
        },
        pergunta: null,
        informacoesFaltantes: [],
        motivoTriagem: 'Motivo válido.',
      },
    ] as unknown as InvestigationDecision[];

    const investigar = vi.fn().mockImplementation(async () => {
      const idx = investigar.mock.calls.length - 1;
      return respostas[idx];
    });

    const resultado = await evaluateDataset(dataset, investigar);

    expect(resultado.totalDecisoesElegiveis).toBe(6);
    expect(resultado.totalDecisoesValidas).toBe(0);
    expect(resultado.decisoesCorretas).toBe(0);
    expect(resultado.totalFalhasExecucao).toBe(0);
    expect(resultado.totalViolacoesContrato).toBe(6);
    expect(resultado.totalFalhasTecnicas).toBe(6);
    expect(resultado.taxaFalhaExecucao).toBe(0);
    expect(resultado.taxaViolacaoContrato).toBe(100);
    expect(resultado.taxaFalhaTecnica).toBe(100);
  });

  it('deve separar taxaFalhaExecucao, taxaViolacaoContrato e taxaFalhaTecnica sem dupla contagem em lote misto', async () => {
    const dataset = criarDataset([
      criarCaso({ id: 'OK-1' }),
      criarCaso({ id: 'OK-2' }),
      criarCaso({ id: 'EXEC-ERR' }),
      criarCaso({ id: 'CONT-ERR' }),
    ]);

    const investigar = vi
      .fn()
      .mockResolvedValueOnce(criarConclusao('ENTREGA'))
      .mockResolvedValueOnce(criarConclusao('ENTREGA'))
      .mockRejectedValueOnce(new Error('Timeout'))
      .mockResolvedValueOnce({
        decisao: 'CONCLUIR',
        analise: {
          categoria: null,
          confianca: 0.3,
          justificativa: 'Incompleta.',
          resumo: 'Resumo.',
        },
        pergunta: null,
        informacoesFaltantes: [],
        motivoTriagem: null,
      });

    const resultado = await evaluateDataset(dataset, investigar);

    expect(resultado.totalCasos).toBe(4);
    expect(resultado.totalDecisoesElegiveis).toBe(4);
    expect(resultado.totalDecisoesValidas).toBe(2);
    expect(resultado.decisoesCorretas).toBe(2);
    expect(resultado.totalFalhasExecucao).toBe(1);
    expect(resultado.totalViolacoesContrato).toBe(1);
    expect(resultado.totalFalhasTecnicas).toBe(2);
    expect(resultado.taxaFalhaExecucao).toBe(25);
    expect(resultado.taxaViolacaoContrato).toBe(25);
    expect(resultado.taxaFalhaTecnica).toBe(50);
  });

  it('deve excluir referências com enums inválidos dos denominadores elegíveis', async () => {
    const dataset = criarDataset([
      criarCaso({
        id: 'INV-ALL',
        decisaoEsperada: 'INVALIDA' as EvaluationCase['decisaoEsperada'],
        categoriaEsperada: 'INVALIDA' as EvaluationCase['categoriaEsperada'],
        setorEsperado: 'INVALIDO' as EvaluationCase['setorEsperado'],
      }),
      criarCaso({
        id: 'INV-CAT-SET',
        decisaoEsperada: 'CONCLUIR',
        categoriaEsperada: 'INVALIDA' as EvaluationCase['categoriaEsperada'],
        setorEsperado: 'INVALIDO' as EvaluationCase['setorEsperado'],
      }),
    ]);

    const investigar = vi.fn().mockResolvedValue(criarConclusao('ENTREGA'));
    const resultado = await evaluateDataset(dataset, investigar);

    expect(resultado.totalDecisoesElegiveis).toBe(1);
    expect(resultado.totalClassificacoesValidas).toBe(0);
    expect(resultado.totalEncaminhamentosValidos).toBe(0);
    expect(resultado.decisoesCorretas).toBe(1);
    expect(resultado.classificacoesCorretas).toBe(0);
    expect(resultado.encaminhamentosCorretos).toBe(0);
  });

  it('deve classificar retorno null ou decisão fora do enum como erroExecucao e NAO_AVALIADO_FALHA_TECNICA', async () => {
    const dataset = criarDataset([
      criarCaso({ id: 'RET-NULL' }),
      criarCaso({ id: 'RET-INV' }),
    ]);

    const investigar = vi
      .fn()
      .mockResolvedValueOnce(null as unknown as InvestigationDecision)
      .mockResolvedValueOnce({
        decisao: 'INVALIDA',
        analise: null,
        pergunta: null,
        informacoesFaltantes: [],
        motivoTriagem: null,
      } as unknown as InvestigationDecision);

    const resultado = await evaluateDataset(dataset, investigar);

    expect(resultado.totalDecisoesElegiveis).toBe(2);
    expect(resultado.totalDecisoesValidas).toBe(0);
    expect(resultado.decisoesCorretas).toBe(0);
    expect(resultado.totalFalhasExecucao).toBe(2);
    expect(resultado.totalViolacoesContrato).toBe(0);
    expect(resultado.totalFalhasTecnicas).toBe(2);
    expect(resultado.observacoes[0].erroExecucao).toBeDefined();
    expect(resultado.observacoes[0].erroContrato).toBeUndefined();
    expect(resultado.observacoes[0].statusResumo).toBe('NAO_AVALIADO_FALHA_TECNICA');
    expect(resultado.observacoes[1].erroExecucao).toBeDefined();
    expect(resultado.observacoes[1].erroContrato).toBeUndefined();
    expect(resultado.observacoes[1].statusResumo).toBe('NAO_AVALIADO_FALHA_TECNICA');
  });
});
