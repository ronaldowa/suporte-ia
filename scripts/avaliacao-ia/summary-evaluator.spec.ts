
import { describe, expect, it } from 'vitest';

import {
  calculateSummaryScore,
  validateSummaryScores,
} from './summary-evaluator.js';

import type { SummaryScores } from './types.js';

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
});
