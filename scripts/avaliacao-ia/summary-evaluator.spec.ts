
import { describe, expect, it } from 'vitest';

import {
  calculateSummaryScore,
  classifyI03SummaryStatus,
  evaluateI03Summaries,
  validateSummaryScores,
} from './summary-evaluator.js';

import type {
  EvaluationObservation,
  SummaryHumanEvaluation,
  SummaryScores,
} from './types.js';

function criarObservacao(
  dados: Partial<EvaluationObservation> = {},
): EvaluationObservation {
  return {
    casoId: 'ENT-001',
    decisaoObtida: 'CONCLUIR',
    categoriaObtida: 'ENTREGA',
    setorObtido: 'LOGISTICA',
    justificativaObtida: 'Atraso.',
    perguntaObtida: null,
    informacoesFaltantesObtidas: [],
    motivoTriagemObtido: null,
    resumoObtido: 'Cliente relata atraso na entrega.',
    tempoProcessamentoMs: 100,
    ...dados,
  };
}

function criarAvaliacaoHumana(
  dados: Partial<SummaryHumanEvaluation> = {},
): SummaryHumanEvaluation {
  return {
    casoId: 'ENT-001',
    execucaoId: 'exec-1',
    avaliador: 'avaliador-01',
    dataAvaliacao: '2026-12-31T01:00:00-03:00',
    resumoAvaliado: 'Cliente relata atraso na entrega.',
    pontuacoes: {
      fidelidade: 2,
      problema_principal: 2,
      informacoes_importantes: 1,
      ausencia_alucinacoes: 2,
    },
    pontuacaoTotal: 7,
    observacoes: 'Pequena omissão de detalhe.',
    statusResumo: 'PRESENTE',
    ...dados,
  };
}

describe('summary-evaluator', () => {
  it('deve calcular a pontuação máxima de 8', () => {
    const scores: SummaryScores = {
      fidelidade: 2,
      problema_principal: 2,
      informacoes_importantes: 2,
      ausencia_alucinacoes: 2,
    };

    expect(calculateSummaryScore(scores)).toBe(8);
  });

  it('deve calcular a pontuação mínima de 0', () => {
    const scores: SummaryScores = {
      fidelidade: 0,
      problema_principal: 0,
      informacoes_importantes: 0,
      ausencia_alucinacoes: 0,
    };

    expect(calculateSummaryScore(scores)).toBe(0);
  });

  it('deve somar corretamente pontuações diferentes', () => {
    const scores: SummaryScores = {
      fidelidade: 2,
      problema_principal: 1,
      informacoes_importantes: 2,
      ausencia_alucinacoes: 1,
    };

    expect(calculateSummaryScore(scores)).toBe(6);
  });

  it('deve aceitar pontuações válidas', () => {
    const scores: SummaryScores = {
      fidelidade: 2,
      problema_principal: 1,
      informacoes_importantes: 0,
      ausencia_alucinacoes: 2,
    };

    expect(() => validateSummaryScores(scores)).not.toThrow();
  });

  it('deve rejeitar pontuação superior a 2', () => {
    const scores = {
      fidelidade: 3,
      problema_principal: 1,
      informacoes_importantes: 1,
      ausencia_alucinacoes: 1,
    } as unknown as SummaryScores;

    expect(() => calculateSummaryScore(scores)).toThrow(
      'Pontuação inválida para o critério "fidelidade"',
    );
  });

  it('deve rejeitar pontuação negativa', () => {
    const scores = {
      fidelidade: -1,
      problema_principal: 1,
      informacoes_importantes: 1,
      ausencia_alucinacoes: 1,
    } as unknown as SummaryScores;

    expect(() => calculateSummaryScore(scores)).toThrow(
      'Pontuação inválida para o critério "fidelidade"',
    );
  });

  it('deve rejeitar pontuação decimal', () => {
    const scores = {
      fidelidade: 1.5,
      problema_principal: 1,
      informacoes_importantes: 1,
      ausencia_alucinacoes: 1,
    } as unknown as SummaryScores;

    expect(() => calculateSummaryScore(scores)).toThrow(
      'Pontuação inválida para o critério "fidelidade"',
    );
  });

  describe('classifyI03SummaryStatus (4+1 estados)', () => {
    it('deve classificar PRESENTE quando CONCLUIR válido tem avaliação humana', () => {
      expect(classifyI03SummaryStatus(criarObservacao(), true)).toBe('PRESENTE');
    });

    it('deve classificar PENDENTE_AVALIACAO_HUMANA quando CONCLUIR válido não tem avaliação humana', () => {
      expect(classifyI03SummaryStatus(criarObservacao(), false)).toBe(
        'PENDENTE_AVALIACAO_HUMANA',
      );
    });

    it('deve classificar NAO_APLICAVEL_CONTRATO para PERGUNTAR e TRIAGEM_MANUAL sem erroExecucao', () => {
      expect(
        classifyI03SummaryStatus(
          criarObservacao({ decisaoObtida: 'PERGUNTAR', resumoObtido: null }),
          false,
        ),
      ).toBe('NAO_APLICAVEL_CONTRATO');
      expect(
        classifyI03SummaryStatus(
          criarObservacao({
            decisaoObtida: 'TRIAGEM_MANUAL',
            resumoObtido: null,
          }),
          false,
        ),
      ).toBe('NAO_APLICAVEL_CONTRATO');
    });

    it('deve classificar AUSENTE_INDEVIDO para CONCLUIR sem erroExecucao e sem resumo válido (mesmo com erroContrato)', () => {
      expect(
        classifyI03SummaryStatus(
          criarObservacao({
            decisaoObtida: 'CONCLUIR',
            resumoObtido: '   ',
            erroContrato: 'analise.resumo obrigatório',
          }),
          false,
        ),
      ).toBe('AUSENTE_INDEVIDO');
      expect(
        classifyI03SummaryStatus(
          criarObservacao({
            decisaoObtida: 'CONCLUIR',
            resumoObtido: null,
            erroContrato: 'analise nula',
          }),
          false,
        ),
      ).toBe('AUSENTE_INDEVIDO');
    });

    it('deve classificar NAO_AVALIADO_FALHA_TECNICA quando erroExecucao está definido', () => {
      expect(
        classifyI03SummaryStatus(
          criarObservacao({
            decisaoObtida: 'TRIAGEM_MANUAL',
            resumoObtido: null,
            erroExecucao: 'Timeout',
          }),
          false,
        ),
      ).toBe('NAO_AVALIADO_FALHA_TECNICA');
    });

    it('deve manter CONCLUIR com categoria null e resumo válido elegível em I03 (não erroExecucao)', () => {
      expect(
        classifyI03SummaryStatus(
          criarObservacao({
            decisaoObtida: 'CONCLUIR',
            categoriaObtida: null,
            resumoObtido: 'Resumo válido presente.',
            erroContrato: 'CONCLUIR retornou analise.categoria nula.',
          }),
          false,
        ),
      ).toBe('PENDENTE_AVALIACAO_HUMANA');
    });

    it('deve lançar erro explícito para decisão fora do enum sem erroExecucao (sem mascarar violação)', () => {
      expect(() =>
        classifyI03SummaryStatus(
          criarObservacao({
            decisaoObtida: 'INVALIDA' as EvaluationObservation['decisaoObtida'],
            resumoObtido: null,
          }),
          false,
        ),
      ).toThrow('Decisão inválida para classificação I03 sem erroExecucao');
    });
  });

  describe('evaluateI03Summaries', () => {
    it('deve consolidar os 5 estados sem atribuir nota humana inventada a pendentes/ausentes/falhas', () => {
      const obs: EvaluationObservation[] = [
        criarObservacao({ casoId: 'C1' }),
        criarObservacao({ casoId: 'C2' }),
        criarObservacao({ casoId: 'C3', decisaoObtida: 'PERGUNTAR', resumoObtido: null }),
        criarObservacao({
          casoId: 'C4',
          decisaoObtida: 'CONCLUIR',
          resumoObtido: null,
          erroContrato: 'resumo ausente',
        }),
        criarObservacao({
          casoId: 'C5',
          decisaoObtida: 'TRIAGEM_MANUAL',
          resumoObtido: null,
          erroExecucao: 'Falha de rede',
        }),
      ];

      const summary = evaluateI03Summaries(
        obs,
        [criarAvaliacaoHumana({ casoId: 'C1', execucaoId: 'exec-1' })],
        'exec-1',
      );

      expect(summary.statusCounts).toEqual({
        PRESENTE: 1,
        PENDENTE_AVALIACAO_HUMANA: 1,
        NAO_APLICAVEL_CONTRATO: 1,
        AUSENTE_INDEVIDO: 1,
        NAO_AVALIADO_FALHA_TECNICA: 1,
      });
      expect(summary.totalAvaliadosHumanos).toBe(1);
      expect(summary.totalElegiveisResumo).toBe(3);
      expect(summary.mediaQualidade).toBe(7);
      expect(summary.aproveitamentoPercentual).toBe((7 / 8) * 100);
      expect(summary.taxaFalhaGeracaoPercentual).toBeCloseTo((1 / 3) * 100);
    });

    it('deve retornar "não mensurado" quando |V|=0 e/ou |E_res|=0', () => {
      const apenasNaoAplicavel = evaluateI03Summaries([
        criarObservacao({ casoId: 'P1', decisaoObtida: 'PERGUNTAR', resumoObtido: null }),
        criarObservacao({
          casoId: 'F1',
          decisaoObtida: 'TRIAGEM_MANUAL',
          resumoObtido: null,
          erroExecucao: 'Timeout',
        }),
      ]);

      expect(apenasNaoAplicavel.mediaQualidade).toBe('não mensurado');
      expect(apenasNaoAplicavel.aproveitamentoPercentual).toBe('não mensurado');
      expect(apenasNaoAplicavel.taxaFalhaGeracaoPercentual).toBe('não mensurado');
    });

    it('deve ignorar avaliações humanas de outra execução ou com status diferente de PRESENTE', () => {
      const summary = evaluateI03Summaries(
        [criarObservacao({ casoId: 'C1' })],
        [
          criarAvaliacaoHumana({ casoId: 'C1', execucaoId: 'outra-exec' }),
          criarAvaliacaoHumana({
            casoId: 'C1',
            execucaoId: 'exec-1',
            statusResumo: 'AUSENTE_INDEVIDO',
          }),
        ],
        'exec-1',
      );

      expect(summary.statusCounts.PRESENTE).toBe(0);
      expect(summary.statusCounts.PENDENTE_AVALIACAO_HUMANA).toBe(1);
      expect(summary.mediaQualidade).toBe('não mensurado');
    });

    it('deve rejeitar resumoAvaliado divergente do resumoObtido', () => {
      expect(() =>
        evaluateI03Summaries(
          [criarObservacao({ casoId: 'C1', resumoObtido: 'Resumo A.' })],
          [
            criarAvaliacaoHumana({
              casoId: 'C1',
              execucaoId: 'exec-1',
              resumoAvaliado: 'Resumo B diferente.',
            }),
          ],
          'exec-1',
        ),
      ).toThrow('resumoAvaliado diverge do resumoObtido');
    });

    it('deve tratar lista vazia retornando "não mensurado"', () => {
      const summary = evaluateI03Summaries([]);

      expect(summary.totalAvaliadosHumanos).toBe(0);
      expect(summary.totalElegiveisResumo).toBe(0);
      expect(summary.mediaQualidade).toBe('não mensurado');
      expect(summary.aproveitamentoPercentual).toBe('não mensurado');
      expect(summary.taxaFalhaGeracaoPercentual).toBe('não mensurado');
    });

    it('deve calcular 100% de falha de geração quando todos os elegíveis são AUSENTE_INDEVIDO', () => {
      const summary = evaluateI03Summaries([
        criarObservacao({
          casoId: 'A1',
          decisaoObtida: 'CONCLUIR',
          resumoObtido: null,
          erroContrato: 'resumo ausente',
        }),
        criarObservacao({
          casoId: 'A2',
          decisaoObtida: 'CONCLUIR',
          resumoObtido: '   ',
          erroContrato: 'resumo vazio',
        }),
      ]);

      expect(summary.statusCounts.AUSENTE_INDEVIDO).toBe(2);
      expect(summary.totalElegiveisResumo).toBe(2);
      expect(summary.mediaQualidade).toBe('não mensurado');
      expect(summary.taxaFalhaGeracaoPercentual).toBe(100);
    });

    it('deve rejeitar casoId duplicado nas avaliações humanas', () => {
      expect(() =>
        evaluateI03Summaries(
          [criarObservacao({ casoId: 'C1' })],
          [
            criarAvaliacaoHumana({ casoId: 'C1', execucaoId: 'exec-1' }),
            criarAvaliacaoHumana({ casoId: 'C1', execucaoId: 'exec-1' }),
          ],
          'exec-1',
        ),
      ).toThrow('Avaliação humana duplicada para o caso "C1".');
    });

    it('deve rejeitar pontuacaoTotal divergente da soma das pontuações individuais', () => {
      expect(() =>
        evaluateI03Summaries(
          [criarObservacao({ casoId: 'C1' })],
          [
            criarAvaliacaoHumana({
              casoId: 'C1',
              execucaoId: 'exec-1',
              pontuacaoTotal: 8,
            }),
          ],
          'exec-1',
        ),
      ).toThrow('Pontuação total inválida para o caso "C1". Esperado: 7. Recebido: 8.');
    });
  });
});
