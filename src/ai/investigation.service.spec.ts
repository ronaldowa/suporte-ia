
import { describe, expect, it, vi, beforeEach } from 'vitest';

import { InvestigationService } from './investigation.service.js';
import type { InvestigationDecision } from './interfaces/investigation-decision.interface.js';

const analiseValida = {
  categoria: 'ENTREGA' as const,
  confianca: 0.95,
  justificativa: 'O cliente informa atraso na entrega.',
  resumo: 'Pedido com entrega atrasada.',
};

const criarDecisao = (
  decisao: InvestigationDecision,
): InvestigationDecision => decisao;

describe('InvestigationService', () => {
  let service: InvestigationService;
  let invoke: ReturnType<typeof vi.fn>;

  beforeEach(() => {
    invoke = vi.fn();

    const model = {
      withStructuredOutput: vi.fn(() => ({
        invoke,
      })),
    };

    service = new InvestigationService(model as never);
  });

  it('deve concluir quando houver informações suficientes', async () => {
    invoke.mockResolvedValue(
      criarDecisao({
        decisao: 'CONCLUIR',
        analise: analiseValida,
        pergunta: null,
        informacoesFaltantes: [],
        motivoTriagem: null,
      }),
    );

    const resultado = await service.decide(
      'Meu pedido está atrasado.',
      [],
      0,
      [],
    );

    expect(resultado.decisao).toBe('CONCLUIR');
    expect(resultado.analise?.categoria).toBe('ENTREGA');
  });

  it('deve solicitar informação complementar quando necessário', async () => {
    invoke.mockResolvedValue({
      decisao: 'PERGUNTAR',
      analise: null,
      pergunta: 'Qual é o número do pedido?',
      informacoesFaltantes: ['Número do pedido'],
      motivoTriagem: null,
    });

    const resultado = await service.decide(
      'Meu pedido não chegou.',
      [],
      0,
      [],
    );

    expect(resultado.decisao).toBe('PERGUNTAR');
    expect(resultado.pergunta).toBe('Qual é o número do pedido?');
  });

  it('deve encaminhar para triagem manual quando solicitado', async () => {
    invoke.mockResolvedValue({
      decisao: 'TRIAGEM_MANUAL',
      analise: null,
      pergunta: null,
      informacoesFaltantes: ['Informações insuficientes'],
      motivoTriagem: 'Não foi possível esclarecer o problema.',
    });

    const resultado = await service.decide(
      'Preciso de ajuda.',
      [],
      0,
      [],
    );

    expect(resultado.decisao).toBe('TRIAGEM_MANUAL');
  });

  it('não deve permitir uma quarta pergunta', async () => {
    invoke.mockResolvedValue({
      decisao: 'PERGUNTAR',
      analise: null,
      pergunta: 'Pode informar o endereço?',
      informacoesFaltantes: ['Endereço'],
      motivoTriagem: null,
    });

    const resultado = await service.decide(
      'Ainda não resolvi.',
      [],
      3,
      ['Qual é o pedido?', 'Qual é o CPF?', 'Qual é a data?'],
    );

    expect(resultado.decisao).toBe('TRIAGEM_MANUAL');
    expect(invoke).toHaveBeenCalledOnce();
  });

  it('não deve repetir uma pergunta anterior', async () => {
    invoke.mockResolvedValue({
      decisao: 'PERGUNTAR',
      analise: null,
      pergunta: 'Qual e o numero do pedido?',
      informacoesFaltantes: ['Número do pedido'],
      motivoTriagem: null,
    });

    const resultado = await service.decide(
      'Meu pedido não chegou.',
      [],
      1,
      ['Qual é o número do pedido?'],
    );

    expect(resultado.decisao).toBe('TRIAGEM_MANUAL');
  });

  it('deve encaminhar para triagem manual quando o modelo falhar', async () => {
    invoke.mockRejectedValue(new Error('Falha simulada da IA'));

    const resultado = await service.decide(
      'Meu pedido não chegou.',
      [],
      0,
      [],
    );

    expect(resultado.decisao).toBe('TRIAGEM_MANUAL');
    expect(resultado.motivoTriagem).toBe(
      'Não foi possível concluir a investigação automaticamente.',
    );
  });

  it('deve permitir concluir após a terceira resposta do cliente', async () => {
    invoke.mockResolvedValue({
      decisao: 'CONCLUIR',
      analise: analiseValida,
      pergunta: null,
      informacoesFaltantes: [],
      motivoTriagem: null,
    });

    const resultado = await service.decide(
      'O pedido é 12345 e deveria chegar ontem.',
      ['IA: Qual é o número do pedido?', 'CLIENTE: 12345'],
      3,
      [
        'Qual é o número do pedido?',
        'Qual é a data prevista?',
        'Qual é o produto?',
      ],
    );

    expect(resultado.decisao).toBe('CONCLUIR');
  });

  it('deve encaminhar para triagem quando a contagem for inválida', async () => {
    const resultado = await service.decide(
      'Meu pedido não chegou.',
      [],
      4,
      [],
    );

    expect(resultado.decisao).toBe('TRIAGEM_MANUAL');
    expect(invoke).not.toHaveBeenCalled();
  });

  it('não deve repetir pergunta com diferenças de pontuação e acentuação', async () => {
    invoke.mockResolvedValue({
      decisao: 'PERGUNTAR',
      analise: null,
      pergunta: 'QUAL É O NÚMERO DO PEDIDO!!!',
      informacoesFaltantes: ['Número do pedido'],
      motivoTriagem: null,
    });

    const resultado = await service.decide(
      'Ainda preciso de ajuda.',
      [],
      1,
      ['Qual e o numero do pedido?'],
    );

    expect(resultado.decisao).toBe('TRIAGEM_MANUAL');
    expect(resultado.pergunta).toBeNull();
    expect(invoke).toHaveBeenCalledOnce();
  });

  it('não deve repetir pergunta com diferenças de espaços', async () => {
    invoke.mockResolvedValue({
      decisao: 'PERGUNTAR',
      analise: null,
      pergunta: 'Qual   é   o número   do pedido?',
      informacoesFaltantes: ['Número do pedido'],
      motivoTriagem: null,
    });

    const resultado = await service.decide(
      'Ainda preciso de ajuda.',
      [],
      1,
      ['Qual é o número do pedido?'],
    );

    expect(resultado.decisao).toBe('TRIAGEM_MANUAL');
    expect(resultado.pergunta).toBeNull();
  });

  it('deve encaminhar para triagem quando o modelo retornar decisão inválida', async () => {
    invoke.mockResolvedValue({
      decisao: 'PERGUNTAR',
      analise: null,
      pergunta: null,
      informacoesFaltantes: ['Número do pedido'],
      motivoTriagem: null,
    });

    const resultado = await service.decide(
      'Meu pedido não chegou.',
      [],
      0,
      [],
    );

    expect(resultado.decisao).toBe('TRIAGEM_MANUAL');
    expect(invoke).toHaveBeenCalledOnce();
    expect(resultado.motivoTriagem).toBe(
      'Não foi possível concluir a investigação automaticamente.',
    );
  });

  it('deve manter a decisão de triagem quando o modelo retornar motivo válido', async () => {
    invoke.mockResolvedValue({
      decisao: 'TRIAGEM_MANUAL',
      analise: null,
      pergunta: null,
      informacoesFaltantes: ['Dados insuficientes'],
      motivoTriagem: 'Não foi possível identificar o problema.',
    });

    const resultado = await service.decide(
      'Preciso de ajuda.',
      [],
      0,
      [],
    );

    expect(resultado.decisao).toBe('TRIAGEM_MANUAL');
    expect(resultado.motivoTriagem).toBe(
      'Não foi possível identificar o problema.',
    );
  });
});
