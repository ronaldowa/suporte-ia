
import { describe, expect, it } from 'vitest';

import { InvestigationDecisionSchema } from './investigation-decision.schema.js';

const analiseValida = {
  categoria: 'ENTREGA' as const,
  confianca: 0.95,
  justificativa: 'O cliente informa atraso na entrega.',
  resumo: 'Pedido com entrega atrasada.',
};

describe('InvestigationDecisionSchema', () => {
  it('deve aceitar uma decisão CONCLUIR válida', () => {
    const resultado = InvestigationDecisionSchema.safeParse({
      decisao: 'CONCLUIR',
      analise: analiseValida,
      pergunta: null,
      informacoesFaltantes: [],
      motivoTriagem: null,
    });

    expect(resultado.success).toBe(true);
  });

  it('deve aceitar uma decisão PERGUNTAR válida', () => {
    const resultado = InvestigationDecisionSchema.safeParse({
      decisao: 'PERGUNTAR',
      analise: null,
      pergunta: 'Qual é o número do pedido?',
      informacoesFaltantes: ['Número do pedido'],
      motivoTriagem: null,
    });

    expect(resultado.success).toBe(true);
  });

  it('deve aceitar uma decisão TRIAGEM_MANUAL válida', () => {
    const resultado = InvestigationDecisionSchema.safeParse({
      decisao: 'TRIAGEM_MANUAL',
      analise: null,
      pergunta: null,
      informacoesFaltantes: ['Informação não disponível'],
      motivoTriagem: 'Não foi possível esclarecer o problema.',
    });

    expect(resultado.success).toBe(true);
  });

  it('não deve concluir sem análise', () => {
    const resultado = InvestigationDecisionSchema.safeParse({
      decisao: 'CONCLUIR',
      analise: null,
      pergunta: null,
      informacoesFaltantes: [],
      motivoTriagem: null,
    });

    expect(resultado.success).toBe(false);
  });

  it('não deve perguntar sem pergunta complementar', () => {
    const resultado = InvestigationDecisionSchema.safeParse({
      decisao: 'PERGUNTAR',
      analise: null,
      pergunta: null,
      informacoesFaltantes: ['Número do pedido'],
      motivoTriagem: null,
    });

    expect(resultado.success).toBe(false);
  });

  it('não deve encaminhar para triagem sem justificativa', () => {
    const resultado = InvestigationDecisionSchema.safeParse({
      decisao: 'TRIAGEM_MANUAL',
      analise: null,
      pergunta: null,
      informacoesFaltantes: [],
      motivoTriagem: null,
    });

    expect(resultado.success).toBe(false);
  });

  it('não deve aceitar análise junto com decisão PERGUNTAR', () => {
    const resultado = InvestigationDecisionSchema.safeParse({
      decisao: 'PERGUNTAR',
      analise: analiseValida,
      pergunta: 'Qual é o número do pedido?',
      informacoesFaltantes: ['Número do pedido'],
      motivoTriagem: null,
    });

    expect(resultado.success).toBe(false);
  });

  it('não deve aceitar campos adicionais', () => {
    const resultado = InvestigationDecisionSchema.safeParse({
      decisao: 'PERGUNTAR',
      analise: null,
      pergunta: 'Qual é o número do pedido?',
      informacoesFaltantes: [],
      motivoTriagem: null,
      campoExtra: 'não permitido',
    });

    expect(resultado.success).toBe(false);
  });

  it('não deve concluir com categoria inválida', () => {
    const resultado = InvestigationDecisionSchema.safeParse({
      decisao: 'CONCLUIR',
      analise: {
        ...analiseValida,
        categoria: 'CATEGORIA_INVALIDA',
      },
      pergunta: null,
      informacoesFaltantes: [],
      motivoTriagem: null,
    });

    expect(resultado.success).toBe(false);
  });

  it('não deve aceitar pergunta vazia ou contendo apenas espaços', () => {
    const resultado = InvestigationDecisionSchema.safeParse({
      decisao: 'PERGUNTAR',
      analise: null,
      pergunta: '   ',
      informacoesFaltantes: ['Número do pedido'],
      motivoTriagem: null,
    });

    expect(resultado.success).toBe(false);
  });

  it('não deve aceitar análise junto com decisão TRIAGEM_MANUAL', () => {
    const resultado = InvestigationDecisionSchema.safeParse({
      decisao: 'TRIAGEM_MANUAL',
      analise: analiseValida,
      pergunta: null,
      informacoesFaltantes: [],
      motivoTriagem: 'Não foi possível esclarecer o problema.',
    });

    expect(resultado.success).toBe(false);
  });

  it('não deve aceitar informações faltantes vazias ou contendo apenas espaços', () => {
    const resultado = InvestigationDecisionSchema.safeParse({
      decisao: 'PERGUNTAR',
      analise: null,
      pergunta: 'Qual é o número do pedido?',
      informacoesFaltantes: ['   '],
      motivoTriagem: null,
    });

    expect(resultado.success).toBe(false);
  });
});
