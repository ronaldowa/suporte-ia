
import {
  BadRequestException,
  NotFoundException,
} from '@nestjs/common';
import { Test, type TestingModule } from '@nestjs/testing';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import type { AiAnalysis } from '../ai/interfaces/ai-analysis.interface.js';
import { AiService } from '../ai/ai.service.js';
import { RoutingService } from '../routing/routing.service.js';
import { HumanReviewService } from './review/human-review.service.js';
import { TicketsRepository } from './repositories/tickets.repository.js';
import type { TicketAnalysisResult } from './interfaces/ticket.interface.js';
import { TicketStateMachineService } from './workflow/ticket-state-machine.service.js';
import { TicketsService } from './tickets.service.js';

describe('TicketsService', () => {
  let service: TicketsService;

  const aiServiceMock = {
    analyze: vi.fn(),
  };

  const routingServiceMock = {
    suggest: vi.fn(),
  };

  const humanReviewServiceMock = {
    createPending: vi.fn(),
    decide: vi.fn(),
  };

  const stateMachineMock = {
    transition: vi.fn(
      (_currentStatus: string, nextStatus: string) => nextStatus,
    ),
  };

  const ticketsRepositoryMock = {
    create: vi.fn(),
    update: vi.fn(),
    findById: vi.fn(),
    findAll: vi.fn(),
  };

  const analiseValida: AiAnalysis = {
    categoria: 'ENTREGA',
    confianca: 0.96,
    justificativa: 'Problema relacionado à entrega.',
    resumo: 'Cliente relata atraso.',
  };

  function criarChamado(
    status: TicketAnalysisResult['ticket']['status'] =
      'AGUARDANDO_REVISAO_HUMANA',
  ): TicketAnalysisResult {
    return {
      ticket: {
        id: 'ticket-001',
        cliente: 'João',
        mensagem: 'Meu pedido está atrasado.',
        historico: [],
        status,
      },
      analise: { ...analiseValida },
      direcionamento: {
        setor: 'LOGISTICA',
        justificativa: 'Chamado relacionado à entrega.',
      },
      revisaoHumana: {
        obrigatoria: true,
        status: 'PENDENTE',
        decisao: null,
        responsavel: null,
        dataDecisao: null,
        categoriaFinal: null,
        setorFinal: null,
      },
      atribuicao: {
        realizada: false,
        responsavel: null,
      },
    };
  }

  beforeEach(async () => {
    vi.clearAllMocks();

    aiServiceMock.analyze.mockResolvedValue(analiseValida);

    routingServiceMock.suggest.mockReturnValue({
      setor: 'LOGISTICA',
      justificativa: 'Chamado relacionado à entrega.',
    });

    humanReviewServiceMock.createPending.mockReturnValue({
      obrigatoria: true,
      status: 'PENDENTE',
      decisao: null,
      responsavel: null,
      dataDecisao: null,
      categoriaFinal: null,
      setorFinal: null,
    });

    humanReviewServiceMock.decide.mockImplementation(
      (
        _revisao: unknown,
        decisao: string,
        responsavel: string,
        categoria: string,
        setor: string,
      ) => ({
        obrigatoria: true,
        status:
          decisao === 'APROVAR'
            ? 'APROVADA'
            : decisao === 'CORRIGIR'
              ? 'CORRIGIDA'
              : 'CLASSIFICADA_MANUALMENTE',
        decisao,
        responsavel: responsavel.trim(),
        dataDecisao: '2026-12-19T22:00:00.000Z',
        categoriaFinal: categoria,
        setorFinal: setor,
      }),
    );

    stateMachineMock.transition.mockImplementation(
      (_currentStatus: string, nextStatus: string) => nextStatus,
    );

    ticketsRepositoryMock.create.mockResolvedValue(undefined);
    ticketsRepositoryMock.update.mockResolvedValue(undefined);
    ticketsRepositoryMock.findAll.mockResolvedValue([]);
    ticketsRepositoryMock.findById.mockResolvedValue(null);

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        TicketsService,
        { provide: AiService, useValue: aiServiceMock },
        { provide: RoutingService, useValue: routingServiceMock },
        {
          provide: HumanReviewService,
          useValue: humanReviewServiceMock,
        },
        {
          provide: TicketStateMachineService,
          useValue: stateMachineMock,
        },
        {
          provide: TicketsRepository,
          useValue: ticketsRepositoryMock,
        },
      ],
    }).compile();

    service = module.get<TicketsService>(TicketsService);
  });

  it('deve criar um chamado aguardando revisão humana', async () => {
    const resultado = await service.create({
      cliente: 'João',
      mensagem: 'Meu pedido está atrasado.',
    });

    expect(resultado.mensagem).toContain('Aguardando revisão humana.');
    expect(resultado.ticket.id).toBeTruthy();
    expect(resultado.ticket.status).toBe('AGUARDANDO_REVISAO_HUMANA');
    expect(resultado.revisaoHumana.status).toBe('PENDENTE');
    expect(resultado.atribuicao.realizada).toBe(false);
    expect(resultado.atribuicao.responsavel).toBeNull();

    expect(stateMachineMock.transition).toHaveBeenNthCalledWith(
      1,
      'RECEBIDO',
      'EM_ANALISE',
    );

    expect(stateMachineMock.transition).toHaveBeenNthCalledWith(
      2,
      'EM_ANALISE',
      'AGUARDANDO_REVISAO_HUMANA',
    );
  });

  it('deve recomendar o setor mesmo quando a confiança for alta', async () => {
    const resultado = await service.create({
      cliente: 'João',
      mensagem: 'Meu pedido está atrasado.',
    });

    expect(resultado.direcionamento?.setor).toBe('LOGISTICA');
    expect(resultado.revisaoHumana.status).toBe('PENDENTE');
    expect(resultado.atribuicao.realizada).toBe(false);
    expect(routingServiceMock.suggest).toHaveBeenCalledWith('ENTREGA');
  });

  it('deve solicitar revisão humana quando a confiança for baixa', async () => {
    aiServiceMock.analyze.mockResolvedValue({
      ...analiseValida,
      categoria: 'OUTROS',
      confianca: 0.5,
    });

    const resultado = await service.create({
      cliente: 'Maria',
      mensagem: 'Gostaria de mais informações.',
    });

    expect(resultado.revisaoHumana.status).toBe('PENDENTE');
    expect(resultado.direcionamento?.setor).toBe('LOGISTICA');
    expect(resultado.atribuicao.realizada).toBe(false);
    expect(routingServiceMock.suggest).toHaveBeenCalledWith('OUTROS');
  });

  it('deve solicitar revisão humana quando a categoria for null', async () => {
    aiServiceMock.analyze.mockResolvedValue({
      ...analiseValida,
      categoria: null,
    });

    const resultado = await service.create({
      cliente: 'Carlos',
      mensagem: 'Preciso de ajuda.',
    });

    expect(resultado.revisaoHumana.status).toBe('PENDENTE');
    expect(resultado.direcionamento).toBeNull();
    expect(resultado.atribuicao.realizada).toBe(false);
    expect(routingServiceMock.suggest).not.toHaveBeenCalled();
  });

  it('deve incluir o histórico recebido no chamado', async () => {
    const historico = ['Cliente realizou uma compra.'];

    const resultado = await service.create({
      cliente: 'Ana',
      mensagem: 'Meu pedido não chegou.',
      historico,
    });

    expect(resultado.ticket.historico).toEqual(historico);
    expect(aiServiceMock.analyze).toHaveBeenCalledWith(
      'Meu pedido não chegou.',
      historico,
    );
  });

  it('deve rejeitar uma categoria inexistente', async () => {
    aiServiceMock.analyze.mockResolvedValue({
      ...analiseValida,
      categoria: 'INVALIDA',
    });

    const resultado = await service.create({
      cliente: 'Carlos',
      mensagem: 'Problema no pagamento.',
    });

    expect(resultado.ticket.status).toBe('TRIAGEM_MANUAL');
    expect(resultado.revisaoHumana.status).toBe('PENDENTE');
    expect(resultado.analise.categoria).toBeNull();
    expect(resultado.direcionamento).toBeNull();
    expect(routingServiceMock.suggest).not.toHaveBeenCalled();
  });

  it('deve rejeitar uma resposta da IA em formato de array', async () => {
    aiServiceMock.analyze.mockResolvedValue([analiseValida]);

    const resultado = await service.create({
      cliente: 'Carlos',
      mensagem: 'Meu pedido está atrasado.',
    });

    expect(resultado.ticket.status).toBe('TRIAGEM_MANUAL');
    expect(resultado.revisaoHumana.status).toBe('PENDENTE');
    expect(resultado.direcionamento).toBeNull();
    expect(resultado.analise.categoria).toBeNull();
  });

  it('deve rejeitar confiança maior que 1', async () => {
    aiServiceMock.analyze.mockResolvedValue({
      ...analiseValida,
      confianca: 1.5,
    });

    const resultado = await service.create({
      cliente: 'Maria',
      mensagem: 'Meu pedido atrasou.',
    });

    expect(resultado.ticket.status).toBe('TRIAGEM_MANUAL');
    expect(resultado.analise.categoria).toBeNull();
    expect(resultado.direcionamento).toBeNull();
  });

  it('deve rejeitar confiança negativa', async () => {
    aiServiceMock.analyze.mockResolvedValue({
      ...analiseValida,
      confianca: -0.1,
    });

    const resultado = await service.create({
      cliente: 'Maria',
      mensagem: 'Meu pedido atrasou.',
    });

    expect(resultado.ticket.status).toBe('TRIAGEM_MANUAL');
    expect(resultado.analise.categoria).toBeNull();
    expect(resultado.direcionamento).toBeNull();
  });

  it('deve rejeitar justificativa vazia', async () => {
    aiServiceMock.analyze.mockResolvedValue({
      ...analiseValida,
      justificativa: '   ',
    });

    const resultado = await service.create({
      cliente: 'Maria',
      mensagem: 'Meu pedido atrasou.',
    });

    expect(resultado.ticket.status).toBe('TRIAGEM_MANUAL');
    expect(resultado.analise.categoria).toBeNull();
    expect(resultado.direcionamento).toBeNull();
  });

  it('deve rejeitar resumo vazio', async () => {
    aiServiceMock.analyze.mockResolvedValue({
      ...analiseValida,
      resumo: '',
    });

    const resultado = await service.create({
      cliente: 'Maria',
      mensagem: 'Meu pedido atrasou.',
    });

    expect(resultado.ticket.status).toBe('TRIAGEM_MANUAL');
    expect(resultado.analise.categoria).toBeNull();
    expect(resultado.direcionamento).toBeNull();
  });

  it('deve preservar o chamado quando o serviço de IA falhar', async () => {
    aiServiceMock.analyze.mockRejectedValue(
      new Error('Falha na análise.'),
    );

    const resultado = await service.create({
      cliente: 'João',
      mensagem: 'Meu pedido está atrasado.',
      historico: ['Cliente realizou uma compra.'],
    });

    expect(resultado.mensagem).toContain('análise está indisponível');
    expect(resultado.ticket.status).toBe('TRIAGEM_MANUAL');
    expect(resultado.ticket.cliente).toBe('João');
    expect(resultado.ticket.mensagem).toBe(
      'Meu pedido está atrasado.',
    );
    expect(resultado.revisaoHumana.status).toBe('PENDENTE');
    expect(resultado.direcionamento).toBeNull();
    expect(resultado.atribuicao.realizada).toBe(false);
    expect(routingServiceMock.suggest).not.toHaveBeenCalled();

    expect(stateMachineMock.transition).toHaveBeenNthCalledWith(
      2,
      'EM_ANALISE',
      'TRIAGEM_MANUAL',
    );
  });

  it('deve persistir o resultado completo do chamado', async () => {
    const resultado = await service.create({
      cliente: 'João',
      mensagem: 'Meu pedido está atrasado.',
    });

    expect(ticketsRepositoryMock.create).toHaveBeenCalledTimes(1);
    expect(ticketsRepositoryMock.create).toHaveBeenCalledWith({
      ticket: resultado.ticket,
      analise: resultado.analise,
      direcionamento: resultado.direcionamento,
      revisaoHumana: resultado.revisaoHumana,
      atribuicao: resultado.atribuicao,
    });
  });

  it('deve propagar o erro quando não conseguir persistir o chamado', async () => {
    ticketsRepositoryMock.create.mockRejectedValue(
      new Error('Falha ao salvar o chamado.'),
    );

    await expect(
      service.create({
        cliente: 'João',
        mensagem: 'Meu pedido está atrasado.',
      }),
    ).rejects.toThrow('Falha ao salvar o chamado.');

    expect(ticketsRepositoryMock.create).toHaveBeenCalledTimes(1);
  });

  it('deve listar todos os chamados persistidos', async () => {
    const chamados = [
      {
        ticket: {
          id: 'ticket-001',
          cliente: 'João',
        },
      },
      {
        ticket: {
          id: 'ticket-002',
          cliente: 'Maria',
        },
      },
    ];

    ticketsRepositoryMock.findAll.mockResolvedValue(chamados);

    const resultado = await service.findAll();

    expect(ticketsRepositoryMock.findAll).toHaveBeenCalledTimes(1);
    expect(resultado).toEqual(chamados);
  });

  it('deve consultar um chamado pelo identificador', async () => {
    const chamado = {
      ticket: {
        id: 'ticket-001',
        cliente: 'João',
      },
    };

    ticketsRepositoryMock.findById.mockResolvedValue(chamado);

    const resultado = await service.findById('ticket-001');

    expect(ticketsRepositoryMock.findById).toHaveBeenCalledWith(
      'ticket-001',
    );
    expect(resultado).toEqual(chamado);
  });

  it('deve lançar NotFoundException quando o chamado não existir', async () => {
    ticketsRepositoryMock.findById.mockResolvedValue(null);

    await expect(
      service.findById('ticket-inexistente'),
    ).rejects.toThrow(NotFoundException);

    expect(ticketsRepositoryMock.findById).toHaveBeenCalledWith(
      'ticket-inexistente',
    );
  });

  it('deve aprovar a recomendação da IA e persistir a decisão humana', async () => {
    const chamado = criarChamado();
    ticketsRepositoryMock.findById.mockResolvedValue(chamado);

    const resultado = await service.review('ticket-001', {
      decisao: 'APROVAR',
      responsavel: ' Maria ',
    });

    expect(resultado.ticket.status).toBe('APROVADO');
    expect(resultado.direcionamento?.setor).toBe('LOGISTICA');
    expect(resultado.revisaoHumana.status).toBe('APROVADA');
    expect(resultado.revisaoHumana.responsavel).toBe('Maria');
    expect(resultado.atribuicao.realizada).toBe(false);
    expect(resultado.atribuicao.responsavel).toBeNull();

    expect(humanReviewServiceMock.decide).toHaveBeenCalledWith(
      expect.objectContaining({
        obrigatoria: true,
        status: 'PENDENTE',
        decisao: null,
      }),
      'APROVAR',
      ' Maria ',
      'ENTREGA',
      'LOGISTICA',
    );

    expect(stateMachineMock.transition).toHaveBeenCalledWith(
      'AGUARDANDO_REVISAO_HUMANA',
      'APROVADO',
    );

    expect(ticketsRepositoryMock.update).toHaveBeenCalledWith(resultado);
  });

  it('deve corrigir categoria e setor conforme decisão do atendente', async () => {
    const chamado = criarChamado();
    ticketsRepositoryMock.findById.mockResolvedValue(chamado);

    const resultado = await service.review('ticket-001', {
      decisao: 'CORRIGIR',
      responsavel: 'Maria',
      categoria: 'PAGAMENTO',
      setor: 'FINANCEIRO',
    });

    expect(resultado.ticket.status).toBe('CORRIGIDO');
    expect(resultado.direcionamento?.setor).toBe('FINANCEIRO');
    expect(resultado.direcionamento?.justificativa).toContain(
      'Maria',
    );
    expect(resultado.revisaoHumana.status).toBe('CORRIGIDA');
    expect(resultado.revisaoHumana.categoriaFinal).toBe('PAGAMENTO');
    expect(resultado.revisaoHumana.setorFinal).toBe('FINANCEIRO');
    expect(resultado.atribuicao.realizada).toBe(false);

    expect(stateMachineMock.transition).toHaveBeenCalledWith(
      'AGUARDANDO_REVISAO_HUMANA',
      'CORRIGIDO',
    );

    expect(ticketsRepositoryMock.update).toHaveBeenCalledWith(resultado);
  });

  it('deve classificar manualmente um chamado em triagem manual', async () => {
    const chamado = criarChamado('TRIAGEM_MANUAL');
    chamado.analise.categoria = null;
    chamado.direcionamento = null;

    ticketsRepositoryMock.findById.mockResolvedValue(chamado);

    const resultado = await service.review('ticket-001', {
      decisao: 'CLASSIFICAR_MANUALMENTE',
      responsavel: 'Carlos',
      categoria: 'PRODUTO',
      setor: 'SUPORTE_PRODUTOS',
    });

    expect(resultado.ticket.status).toBe(
      'CLASSIFICADO_MANUALMENTE',
    );
    expect(resultado.direcionamento?.setor).toBe('SUPORTE_PRODUTOS');
    expect(resultado.revisaoHumana.status).toBe(
      'CLASSIFICADA_MANUALMENTE',
    );
    expect(resultado.revisaoHumana.categoriaFinal).toBe('PRODUTO');
    expect(resultado.atribuicao.realizada).toBe(false);

    expect(stateMachineMock.transition).toHaveBeenCalledWith(
      'TRIAGEM_MANUAL',
      'CLASSIFICADO_MANUALMENTE',
    );

    expect(ticketsRepositoryMock.update).toHaveBeenCalledWith(resultado);
  });

  it('não deve aprovar chamado sem recomendação válida da IA', async () => {
    const chamado = criarChamado();
    chamado.analise.categoria = null;
    chamado.direcionamento = null;

    ticketsRepositoryMock.findById.mockResolvedValue(chamado);

    await expect(
      service.review('ticket-001', {
        decisao: 'APROVAR',
        responsavel: 'Maria',
      }),
    ).rejects.toThrow(BadRequestException);

    expect(humanReviewServiceMock.decide).not.toHaveBeenCalled();
    expect(ticketsRepositoryMock.update).not.toHaveBeenCalled();
  });

  it('não deve classificar manualmente chamado fora da triagem manual', async () => {
    const chamado = criarChamado();
    ticketsRepositoryMock.findById.mockResolvedValue(chamado);

    await expect(
      service.review('ticket-001', {
        decisao: 'CLASSIFICAR_MANUALMENTE',
        responsavel: 'Maria',
        categoria: 'ENTREGA',
        setor: 'LOGISTICA',
      }),
    ).rejects.toThrow(BadRequestException);

    expect(ticketsRepositoryMock.update).not.toHaveBeenCalled();
  });

  it('não deve revisar um chamado cuja revisão já foi concluída', async () => {
    const chamado = criarChamado();
    chamado.revisaoHumana.status = 'APROVADA';

    ticketsRepositoryMock.findById.mockResolvedValue(chamado);

    await expect(
      service.review('ticket-001', {
        decisao: 'APROVAR',
        responsavel: 'Maria',
      }),
    ).rejects.toThrow(BadRequestException);

    expect(humanReviewServiceMock.decide).not.toHaveBeenCalled();
    expect(ticketsRepositoryMock.update).not.toHaveBeenCalled();
  });

  it('deve propagar erro quando a atualização do chamado falhar', async () => {
    const chamado = criarChamado();
    ticketsRepositoryMock.findById.mockResolvedValue(chamado);
    ticketsRepositoryMock.update.mockRejectedValue(
      new Error('Falha ao atualizar o chamado.'),
    );

    await expect(
      service.review('ticket-001', {
        decisao: 'APROVAR',
        responsavel: 'Maria',
      }),
    ).rejects.toThrow('Falha ao atualizar o chamado.');

    expect(ticketsRepositoryMock.update).toHaveBeenCalledTimes(1);
  });
});
