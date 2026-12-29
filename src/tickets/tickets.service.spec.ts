
import {
  BadRequestException,
  NotFoundException,
} from '@nestjs/common';
import { Test, type TestingModule } from '@nestjs/testing';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { InvestigationService } from '../ai/investigation.service.js';
import type { InvestigationDecision } from '../ai/interfaces/investigation-decision.interface.js';
import { RoutingService } from '../routing/routing.service.js';
import { HumanReviewService } from './review/human-review.service.js';
import { TicketsRepository } from './repositories/tickets.repository.js';
import type { TicketAnalysisResult } from './interfaces/ticket.interface.js';
import { TicketStateMachineService } from './workflow/ticket-state-machine.service.js';
import { TicketsService } from './tickets.service.js';

describe('TicketsService', () => {
  let service: TicketsService;

  const investigationServiceMock = {
    decide: vi.fn(),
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

  const analiseValida = {
    categoria: 'ENTREGA' as const,
    confianca: 0.96,
    justificativa: 'Problema relacionado à entrega.',
    resumo: 'Cliente relata atraso.',
  };

  const decisaoPerguntar: InvestigationDecision = {
    decisao: 'PERGUNTAR',
    analise: null,
    pergunta: 'Qual é o número do seu pedido?',
    informacoesFaltantes: ['Número do pedido'],
    motivoTriagem: null,
  };

  const decisaoConcluir: InvestigationDecision = {
    decisao: 'CONCLUIR',
    analise: analiseValida,
    pergunta: null,
    informacoesFaltantes: [],
    motivoTriagem: null,
  };

  const decisaoTriagem: InvestigationDecision = {
    decisao: 'TRIAGEM_MANUAL',
    analise: null,
    pergunta: null,
    informacoesFaltantes: ['Informação insuficiente'],
    motivoTriagem: 'Não foi possível concluir a investigação.',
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
        mensagens: [
          {
            id: 'message-001',
            remetente: 'CLIENTE',
            conteudo: 'Meu pedido está atrasado.',
            dataHora: '2026-12-19T22:00:00.000Z',
          },
        ],
        status,
      },
      analise: { ...analiseValida },
      investigacao: {
        status: 'CONCLUIDA',
        perguntasRealizadas: 0,
        limitePerguntas: 3,
        informacoesFaltantes: [],
        ultimaPergunta: null,
      },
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

  function criarChamadoAguardandoResposta(): TicketAnalysisResult {
    const chamado = criarChamado('AGUARDANDO_RESPOSTA_CLIENTE');

    chamado.analise = {
      categoria: null,
      confianca: 0,
      justificativa: 'A classificação ainda não foi concluída.',
      resumo: 'Investigação em andamento.',
    };

    chamado.investigacao = {
      status: 'EM_ANDAMENTO',
      perguntasRealizadas: 1,
      limitePerguntas: 3,
      informacoesFaltantes: ['Número do pedido'],
      ultimaPergunta: 'Qual é o número do seu pedido?',
    };

    chamado.ticket.mensagens.push({
      id: 'message-002',
      remetente: 'IA',
      conteudo: 'Qual é o número do seu pedido?',
      dataHora: '2026-12-19T22:01:00.000Z',
    });

    chamado.direcionamento = null;
    chamado.revisaoHumana = null;

    return chamado;
  }

  beforeEach(async () => {
    vi.clearAllMocks();

    investigationServiceMock.decide.mockResolvedValue(
      decisaoPerguntar,
    );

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
        {
          provide: InvestigationService,
          useValue: investigationServiceMock,
        },
        {
          provide: RoutingService,
          useValue: routingServiceMock,
        },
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

  describe('create', () => {
    it('deve criar chamado e registrar pergunta da IA', async () => {
      const resultado = await service.create({
        cliente: 'João',
        mensagem: 'Meu pedido está atrasado.',
      });

      expect(resultado.ticket.id).toBeTruthy();
      expect(resultado.ticket.status).toBe(
        'AGUARDANDO_RESPOSTA_CLIENTE',
      );
      expect(resultado.investigacao.status).toBe('EM_ANDAMENTO');
      expect(resultado.investigacao.perguntasRealizadas).toBe(1);
      expect(resultado.investigacao.limitePerguntas).toBe(3);
      expect(resultado.investigacao.ultimaPergunta).toBe(
        'Qual é o número do seu pedido?',
      );
      expect(resultado.revisaoHumana).toBeNull();
      expect(resultado.direcionamento).toBeNull();
      expect(resultado.atribuicao.realizada).toBe(false);

      expect(resultado.ticket.mensagens).toHaveLength(2);
      expect(resultado.ticket.mensagens[0]?.remetente).toBe('CLIENTE');
      expect(resultado.ticket.mensagens[1]?.remetente).toBe('IA');

      expect(investigationServiceMock.decide).toHaveBeenCalledWith(
        'Meu pedido está atrasado.',
        [],
        0,
        [],
      );

      expect(ticketsRepositoryMock.create).toHaveBeenCalledTimes(1);
    });

    it('deve concluir investigação e aguardar revisão humana', async () => {
      investigationServiceMock.decide.mockResolvedValueOnce(
        decisaoConcluir,
      );

      const resultado = await service.create({
        cliente: 'João',
        mensagem: 'Meu pedido está atrasado.',
      });

      expect(resultado.ticket.status).toBe(
        'AGUARDANDO_REVISAO_HUMANA',
      );
      expect(resultado.investigacao.status).toBe('CONCLUIDA');
      expect(resultado.analise.categoria).toBe('ENTREGA');
      expect(resultado.direcionamento?.setor).toBe('LOGISTICA');
      expect(resultado.revisaoHumana?.status).toBe('PENDENTE');
      expect(resultado.atribuicao.realizada).toBe(false);

      expect(routingServiceMock.suggest).toHaveBeenCalledWith(
        'ENTREGA',
      );

      expect(humanReviewServiceMock.createPending).toHaveBeenCalledTimes(1);
    });

    it('deve encaminhar para triagem manual quando a IA solicitar', async () => {
      investigationServiceMock.decide.mockResolvedValueOnce(
        decisaoTriagem,
      );

      const resultado = await service.create({
        cliente: 'Maria',
        mensagem: 'Preciso de ajuda.',
      });

      expect(resultado.ticket.status).toBe('TRIAGEM_MANUAL');
      expect(resultado.investigacao.status).toBe(
        'ENCAMINHADA_TRIAGEM_MANUAL',
      );
      expect(resultado.direcionamento).toBeNull();
      expect(resultado.revisaoHumana?.status).toBe('PENDENTE');
      expect(resultado.atribuicao.realizada).toBe(false);

      expect(routingServiceMock.suggest).not.toHaveBeenCalled();
    });

    it('deve preservar o histórico recebido na investigação', async () => {
      const historico = ['Cliente realizou uma compra.'];

      const resultado = await service.create({
        cliente: 'Ana',
        mensagem: 'Meu pedido não chegou.',
        historico,
      });

      expect(resultado.ticket.historico).toEqual(historico);

      expect(investigationServiceMock.decide).toHaveBeenCalledWith(
        'Meu pedido não chegou.',
        historico,
        0,
        [],
      );
    });

    it('deve propagar erro quando não conseguir persistir o chamado', async () => {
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
  });

  describe('respondToInvestigation', () => {
    it('deve registrar resposta e fazer uma nova pergunta', async () => {
      const chamado = criarChamadoAguardandoResposta();
      ticketsRepositoryMock.findById.mockResolvedValue(chamado);

      investigationServiceMock.decide.mockResolvedValueOnce({
        ...decisaoPerguntar,
        pergunta: 'Em qual data realizou a compra?',
        informacoesFaltantes: ['Data da compra'],
      });

      const resultado = await service.respondToInvestigation(
        'ticket-001',
        { resposta: 'PED-12345' },
      );

      expect(resultado.ticket.status).toBe(
        'AGUARDANDO_RESPOSTA_CLIENTE',
      );
      expect(resultado.investigacao.perguntasRealizadas).toBe(2);
      expect(resultado.ticket.mensagens).toHaveLength(4);
      expect(resultado.ticket.mensagens[2]?.remetente).toBe('CLIENTE');
      expect(resultado.ticket.mensagens[3]?.remetente).toBe('IA');

      // A resposta atual é enviada separadamente, sem duplicação no histórico.
      expect(investigationServiceMock.decide).toHaveBeenCalledWith(
        'PED-12345',
        [
          'CLIENTE: Meu pedido está atrasado.',
          'IA: Qual é o número do seu pedido?',
        ],
        1,
        ['Qual é o número do seu pedido?'],
      );

      expect(ticketsRepositoryMock.update).toHaveBeenCalledWith(
        expect.objectContaining({
          ticket: resultado.ticket,
          analise: resultado.analise,
          investigacao: resultado.investigacao,
          direcionamento: resultado.direcionamento,
          revisaoHumana: resultado.revisaoHumana,
          atribuicao: resultado.atribuicao,
        }),
      );
    });

    it('deve concluir investigação após resposta do cliente', async () => {
      const chamado = criarChamadoAguardandoResposta();
      ticketsRepositoryMock.findById.mockResolvedValue(chamado);
      investigationServiceMock.decide.mockResolvedValueOnce(
        decisaoConcluir,
      );

      const resultado = await service.respondToInvestigation(
        'ticket-001',
        { resposta: 'PED-12345' },
      );

      expect(resultado.ticket.status).toBe(
        'AGUARDANDO_REVISAO_HUMANA',
      );
      expect(resultado.investigacao.status).toBe('CONCLUIDA');
      expect(resultado.analise.categoria).toBe('ENTREGA');
      expect(resultado.direcionamento?.setor).toBe('LOGISTICA');
      expect(resultado.revisaoHumana?.status).toBe('PENDENTE');

      expect(ticketsRepositoryMock.update).toHaveBeenCalledWith(
        expect.objectContaining({
          ticket: resultado.ticket,
          analise: resultado.analise,
          investigacao: resultado.investigacao,
          direcionamento: resultado.direcionamento,
          revisaoHumana: resultado.revisaoHumana,
          atribuicao: resultado.atribuicao,
        }),
      );
    });

    it('deve manter o contexto durante três interações e concluir a investigação', async () => {
      const chamado = criarChamadoAguardandoResposta();
      ticketsRepositoryMock.findById.mockResolvedValue(chamado);

      investigationServiceMock.decide
        .mockResolvedValueOnce({
          ...decisaoPerguntar,
          pergunta: 'Em qual data realizou a compra?',
          informacoesFaltantes: ['Data da compra'],
        })
        .mockResolvedValueOnce({
          ...decisaoPerguntar,
          pergunta: 'Qual produto foi comprado?',
          informacoesFaltantes: ['Produto comprado'],
        })
        .mockResolvedValueOnce(decisaoConcluir);

      await service.respondToInvestigation('ticket-001', {
        resposta: 'PED-12345',
      });

      await service.respondToInvestigation('ticket-001', {
        resposta: '20/12/2026',
      });

      const resultado = await service.respondToInvestigation(
        'ticket-001',
        {
          resposta: 'Notebook',
        },
      );

      expect(investigationServiceMock.decide).toHaveBeenCalledTimes(3);

      // Primeira interação: histórico anterior + primeira resposta separada.
      expect(investigationServiceMock.decide).toHaveBeenNthCalledWith(
        1,
        'PED-12345',
        [
          'CLIENTE: Meu pedido está atrasado.',
          'IA: Qual é o número do seu pedido?',
        ],
        1,
        ['Qual é o número do seu pedido?'],
      );

      // Segunda interação: a primeira resposta já integra o histórico.
      expect(investigationServiceMock.decide).toHaveBeenNthCalledWith(
        2,
        '20/12/2026',
        [
          'CLIENTE: Meu pedido está atrasado.',
          'IA: Qual é o número do seu pedido?',
          'CLIENTE: PED-12345',
          'IA: Em qual data realizou a compra?',
        ],
        2,
        [
          'Qual é o número do seu pedido?',
          'Em qual data realizou a compra?',
        ],
      );

      // Terceira interação: as duas respostas anteriores estão no histórico.
      expect(investigationServiceMock.decide).toHaveBeenNthCalledWith(
        3,
        'Notebook',
        [
          'CLIENTE: Meu pedido está atrasado.',
          'IA: Qual é o número do seu pedido?',
          'CLIENTE: PED-12345',
          'IA: Em qual data realizou a compra?',
          'CLIENTE: 20/12/2026',
          'IA: Qual produto foi comprado?',
        ],
        3,
        [
          'Qual é o número do seu pedido?',
          'Em qual data realizou a compra?',
          'Qual produto foi comprado?',
        ],
      );

      expect(resultado.investigacao.status).toBe('CONCLUIDA');
      expect(resultado.investigacao.perguntasRealizadas).toBe(3);

      expect(resultado.ticket.status).toBe(
        'AGUARDANDO_REVISAO_HUMANA',
      );

      expect(resultado.ticket.mensagens).toHaveLength(7);

      expect(resultado.ticket.mensagens.map((mensagem) => mensagem.remetente))
        .toEqual([
          'CLIENTE',
          'IA',
          'CLIENTE',
          'IA',
          'CLIENTE',
          'IA',
          'CLIENTE',
        ]);

      expect(resultado.revisaoHumana?.status).toBe('PENDENTE');
      expect(resultado.atribuicao.realizada).toBe(false);

      expect(ticketsRepositoryMock.update).toHaveBeenCalledTimes(3);
    });

    it('deve encaminhar para triagem manual após resposta do cliente', async () => {
      const chamado = criarChamadoAguardandoResposta();
      ticketsRepositoryMock.findById.mockResolvedValue(chamado);
      investigationServiceMock.decide.mockResolvedValueOnce(
        decisaoTriagem,
      );

      const resultado = await service.respondToInvestigation(
        'ticket-001',
        { resposta: 'Não tenho essa informação.' },
      );

      expect(resultado.ticket.status).toBe('TRIAGEM_MANUAL');
      expect(resultado.investigacao.status).toBe(
        'ENCAMINHADA_TRIAGEM_MANUAL',
      );
      expect(resultado.revisaoHumana?.status).toBe('PENDENTE');
    });

    it('não deve aceitar resposta quando o chamado não estiver aguardando o cliente', async () => {
      const chamado = criarChamado();
      ticketsRepositoryMock.findById.mockResolvedValue(chamado);

      await expect(
        service.respondToInvestigation('ticket-001', {
          resposta: 'PED-12345',
        }),
      ).rejects.toThrow(BadRequestException);

      expect(investigationServiceMock.decide).not.toHaveBeenCalled();
      expect(ticketsRepositoryMock.update).not.toHaveBeenCalled();
    });
  });

  describe('findAll', () => {
    it('deve listar todos os chamados persistidos', async () => {
      const chamados = [
        { ticket: { id: 'ticket-001', cliente: 'João' } },
        { ticket: { id: 'ticket-002', cliente: 'Maria' } },
      ];

      ticketsRepositoryMock.findAll.mockResolvedValue(chamados);

      const resultado = await service.findAll();

      expect(ticketsRepositoryMock.findAll).toHaveBeenCalledTimes(1);
      expect(resultado).toEqual(chamados);
    });
  });

  describe('findById', () => {
    it('deve consultar um chamado pelo identificador', async () => {
      const chamado = {
        ticket: { id: 'ticket-001', cliente: 'João' },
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
    });
  });

  describe('review', () => {
    it('deve aprovar recomendação da IA e registrar decisão humana', async () => {
      const chamado = criarChamado();
      ticketsRepositoryMock.findById.mockResolvedValue(chamado);

      const resultado = await service.review('ticket-001', {
        decisao: 'APROVAR',
        responsavel: ' Maria ',
      });

      expect(resultado.ticket.status).toBe('APROVADO');
      expect(resultado.direcionamento?.setor).toBe('LOGISTICA');
      expect(resultado.revisaoHumana?.status).toBe('APROVADA');
      expect(resultado.revisaoHumana?.responsavel).toBe('Maria');
      expect(resultado.atribuicao.realizada).toBe(false);

      expect(humanReviewServiceMock.decide).toHaveBeenCalledWith(
        expect.objectContaining({
          obrigatoria: true,
          status: 'PENDENTE',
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

      expect(ticketsRepositoryMock.update).toHaveBeenCalledWith(
        resultado,
      );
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
      expect(resultado.revisaoHumana?.status).toBe('CORRIGIDA');
      expect(resultado.revisaoHumana?.categoriaFinal).toBe(
        'PAGAMENTO',
      );
      expect(resultado.atribuicao.realizada).toBe(false);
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
      expect(resultado.direcionamento?.setor).toBe(
        'SUPORTE_PRODUTOS',
      );
      expect(resultado.revisaoHumana?.status).toBe(
        'CLASSIFICADA_MANUALMENTE',
      );
      expect(resultado.atribuicao.realizada).toBe(false);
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

      if (chamado.revisaoHumana) {
        chamado.revisaoHumana.status = 'APROVADA';
      }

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

  describe('assign', () => {
    it.each([
      'APROVADO',
      'CORRIGIDO',
      'CLASSIFICADO_MANUALMENTE',
      'AGUARDANDO_CLIENTE',
    ] as const)(
      'deve atribuir chamado com status %s e preservar dados anteriores',
      async (statusInicial) => {
        const chamado = criarChamado(statusInicial);
        const mensagemOriginal = chamado.ticket.mensagem;
        ticketsRepositoryMock.findById.mockResolvedValue(chamado);

        const resultado = await service.assign('ticket-001', {
          responsavel: '  Atendente João  ',
        });

        expect(stateMachineMock.transition).toHaveBeenCalledWith(
          statusInicial,
          'ATRIBUIDO',
        );
        expect(resultado.ticket.status).toBe('ATRIBUIDO');
        expect(resultado.ticket.mensagem).toBe(mensagemOriginal);
        expect(resultado.atribuicao).toEqual({
          realizada: true,
          responsavel: 'Atendente João',
        });
        expect(ticketsRepositoryMock.update).toHaveBeenCalledWith(resultado);
      },
    );

    it.each([
      'AGUARDANDO_REVISAO_HUMANA',
      'TRIAGEM_MANUAL',
      'AGUARDANDO_RESPOSTA_CLIENTE',
      'CONCLUIDO',
      'ATRIBUIDO',
    ] as const)(
      'deve rejeitar atribuição para chamado com status %s',
      async (statusInicial) => {
        const chamado = criarChamado(statusInicial);
        ticketsRepositoryMock.findById.mockResolvedValue(chamado);
        stateMachineMock.transition.mockImplementationOnce(
          (current: string, next: string) => {
            throw new BadRequestException(
              `Transição de chamado inválida: ${current} -> ${next}`,
            );
          },
        );

        await expect(
          service.assign('ticket-001', { responsavel: 'Atendente João' }),
        ).rejects.toThrow(BadRequestException);

        expect(ticketsRepositoryMock.update).not.toHaveBeenCalled();
      },
    );

    it('deve lançar NotFoundException para ID inexistente', async () => {
      ticketsRepositoryMock.findById.mockResolvedValue(null);

      await expect(
        service.assign('ticket-inexistente', {
          responsavel: 'Atendente João',
        }),
      ).rejects.toThrow(NotFoundException);

      expect(ticketsRepositoryMock.update).not.toHaveBeenCalled();
    });
  });

  describe('addAgentResponse', () => {
    it.each(['ATRIBUIDO', 'AGUARDANDO_CLIENTE'] as const)(
      'deve registrar resposta de ATENDENTE em %s preservando histórico e status',
      async (statusInicial) => {
        const chamado = criarChamado(statusInicial);
        chamado.atribuicao = {
          realizada: true,
          responsavel: 'Atendente João',
        };
        const quantidadeAnterior = chamado.ticket.mensagens.length;
        ticketsRepositoryMock.findById.mockResolvedValue(chamado);

        const resultado = await service.addAgentResponse('ticket-001', {
          mensagem: '  Estamos verificando sua entrega.  ',
        });

        expect(resultado.ticket.status).toBe(statusInicial);
        expect(resultado.ticket.mensagens).toHaveLength(quantidadeAnterior + 1);
        const ultima = resultado.ticket.mensagens.at(-1)!;
        expect(ultima.remetente).toBe('ATENDENTE');
        expect(ultima.conteudo).toBe('Estamos verificando sua entrega.');
        expect(ultima.id).toBeTruthy();
        expect(ultima.dataHora).toBeTruthy();
        expect(ticketsRepositoryMock.update).toHaveBeenCalledWith(resultado);
      },
    );

    it('deve rejeitar AGUARDANDO_CLIENTE sem atribuição', async () => {
      const chamado = criarChamado('AGUARDANDO_CLIENTE');
      chamado.atribuicao = { realizada: false, responsavel: null };
      ticketsRepositoryMock.findById.mockResolvedValue(chamado);

      await expect(
        service.addAgentResponse('ticket-001', { mensagem: 'Olá' }),
      ).rejects.toThrow(BadRequestException);
      expect(ticketsRepositoryMock.update).not.toHaveBeenCalled();
    });

    it('deve rejeitar ATRIBUIDO sem responsável válido', async () => {
      const chamado = criarChamado('ATRIBUIDO');
      chamado.atribuicao = { realizada: true, responsavel: '   ' };
      ticketsRepositoryMock.findById.mockResolvedValue(chamado);

      await expect(
        service.addAgentResponse('ticket-001', { mensagem: 'Olá' }),
      ).rejects.toThrow(BadRequestException);
      expect(ticketsRepositoryMock.update).not.toHaveBeenCalled();
    });

    it.each([
      'APROVADO',
      'CORRIGIDO',
      'CLASSIFICADO_MANUALMENTE',
      'AGUARDANDO_REVISAO_HUMANA',
      'TRIAGEM_MANUAL',
      'CONCLUIDO',
      'RECEBIDO',
      'EM_ANALISE',
      'AGUARDANDO_RESPOSTA_CLIENTE',
    ] as const)(
      'deve rejeitar resposta do atendente em status %s',
      async (statusBloqueado) => {
        const chamado = criarChamado(statusBloqueado);
        chamado.atribuicao = {
          realizada: true,
          responsavel: 'Atendente João',
        };
        ticketsRepositoryMock.findById.mockResolvedValue(chamado);

        await expect(
          service.addAgentResponse('ticket-001', { mensagem: 'Olá' }),
        ).rejects.toThrow(BadRequestException);
        expect(ticketsRepositoryMock.update).not.toHaveBeenCalled();
      },
    );

    it('deve lançar NotFoundException para chamado inexistente', async () => {
      ticketsRepositoryMock.findById.mockResolvedValue(null);

      await expect(
        service.addAgentResponse('inexistente', { mensagem: 'Olá' }),
      ).rejects.toThrow(NotFoundException);
      expect(ticketsRepositoryMock.update).not.toHaveBeenCalled();
    });
  });
});
