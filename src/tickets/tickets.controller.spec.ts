
import { Test, type TestingModule } from '@nestjs/testing';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { TicketsController } from './tickets.controller.js';
import { TicketsService } from './tickets.service.js';

describe('TicketsController', () => {
  let controller: TicketsController;

  const ticketsServiceMock = {
    create: vi.fn(),
    findAll: vi.fn(),
    findById: vi.fn(),
    respondToInvestigation: vi.fn(),
    review: vi.fn(),
    assign: vi.fn(),
    addAgentResponse: vi.fn(),
  };

  beforeEach(async () => {
    vi.clearAllMocks();

    const module: TestingModule = await Test.createTestingModule({
      controllers: [TicketsController],
      providers: [
        {
          provide: TicketsService,
          useValue: ticketsServiceMock,
        },
      ],
    }).compile();

    controller = module.get<TicketsController>(TicketsController);
  });

  it('deve ser definido', () => {
    expect(controller).toBeDefined();
  });

  it('deve encaminhar os dados para o serviço', async () => {
    const dados = {
      cliente: 'João',
      mensagem: 'Meu pedido está atrasado.',
    };

    const respostaEsperada = {
      mensagem: 'Chamado analisado com sucesso.',
    };

    ticketsServiceMock.create.mockResolvedValue(respostaEsperada);

    const resultado = await controller.create(dados);

    expect(ticketsServiceMock.create).toHaveBeenCalledWith(dados);
    expect(resultado).toEqual(respostaEsperada);
  });

  it('deve listar todos os chamados', async () => {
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

    ticketsServiceMock.findAll.mockResolvedValue(chamados);

    const resultado = await controller.findAll();

    expect(ticketsServiceMock.findAll).toHaveBeenCalledTimes(1);
    expect(resultado).toEqual(chamados);
  });

  it('deve consultar um chamado pelo identificador', async () => {
    const chamado = {
      ticket: {
        id: 'ticket-001',
        cliente: 'João',
      },
    };

    ticketsServiceMock.findById.mockResolvedValue(chamado);

    const resultado = await controller.findById('ticket-001');

    expect(ticketsServiceMock.findById).toHaveBeenCalledWith(
      'ticket-001',
    );
    expect(resultado).toEqual(chamado);
  });

  it('deve propagar erro quando a consulta por ID falhar', async () => {
    ticketsServiceMock.findById.mockRejectedValue(
      new Error('Chamado não encontrado.'),
    );

    await expect(
      controller.findById('ticket-inexistente'),
    ).rejects.toThrow('Chamado não encontrado.');
  });

  it('deve encaminhar a resposta complementar do cliente para o serviço', async () => {
    const id = 'ticket-001';

    const dados = {
      resposta: 'Meu pedido está atrasado há cinco dias.',
    };

    const respostaEsperada = {
      ticket: {
        id,
        status: 'EM_ANALISE',
      },
    };

    ticketsServiceMock.respondToInvestigation.mockResolvedValue(
      respostaEsperada,
    );

    const resultado = await controller.respondToInvestigation(
      id,
      dados,
    );

    expect(
      ticketsServiceMock.respondToInvestigation,
    ).toHaveBeenCalledWith(id, dados);

    expect(resultado).toEqual(respostaEsperada);
  });

  it('deve encaminhar a decisão humana para o serviço', async () => {
    const id = 'ticket-001';

    const dados = {
      decisao: 'APROVAR' as const,
      responsavel: 'Maria',
    };

    const respostaEsperada = {
      ticket: {
        id,
        status: 'APROVADO',
      },
      revisaoHumana: {
        obrigatoria: true,
        status: 'APROVADA',
        decisao: 'APROVAR',
        responsavel: 'Maria',
      },
    };

    ticketsServiceMock.review.mockResolvedValue(respostaEsperada);

    const resultado = await controller.review(id, dados);

    expect(ticketsServiceMock.review).toHaveBeenCalledWith(id, dados);
    expect(resultado).toEqual(respostaEsperada);
  });

  it('deve encaminhar correção de categoria e setor para o serviço', async () => {
    const id = 'ticket-002';

    const dados = {
      decisao: 'CORRIGIR' as const,
      responsavel: 'João',
      categoria: 'PAGAMENTO' as const,
      setor: 'FINANCEIRO' as const,
    };

    const respostaEsperada = {
      ticket: {
        id,
        status: 'CORRIGIDO',
      },
    };

    ticketsServiceMock.review.mockResolvedValue(respostaEsperada);

    const resultado = await controller.review(id, dados);

    expect(ticketsServiceMock.review).toHaveBeenCalledWith(id, dados);
    expect(resultado).toEqual(respostaEsperada);
  });

  it('deve propagar erro quando a revisão humana falhar', async () => {
    ticketsServiceMock.review.mockRejectedValue(
      new Error('Esta revisão humana já foi concluída.'),
    );

    await expect(
      controller.review('ticket-001', {
        decisao: 'APROVAR',
        responsavel: 'Maria',
      }),
    ).rejects.toThrow('Esta revisão humana já foi concluída.');
  });

  it('deve encaminhar atribuição de responsável para o serviço', async () => {
    const id = 'ticket-001';
    const dados = { responsavel: 'Atendente João' };
    const respostaEsperada = {
      ticket: { id, status: 'ATRIBUIDO' },
      atribuicao: { realizada: true, responsavel: 'Atendente João' },
    };

    ticketsServiceMock.assign.mockResolvedValue(respostaEsperada);

    const resultado = await controller.assign(id, dados);

    expect(ticketsServiceMock.assign).toHaveBeenCalledWith(id, dados);
    expect(resultado).toEqual(respostaEsperada);
  });

  it('deve encaminhar resposta do atendente para o serviço', async () => {
    const id = 'ticket-001';
    const dados = { mensagem: 'Estamos verificando sua entrega.' };
    const respostaEsperada = {
      ticket: { id, status: 'ATRIBUIDO', mensagens: [] },
    };

    ticketsServiceMock.addAgentResponse.mockResolvedValue(respostaEsperada);

    const resultado = await controller.addAgentResponse(id, dados);

    expect(ticketsServiceMock.addAgentResponse).toHaveBeenCalledWith(id, dados);
    expect(resultado).toEqual(respostaEsperada);
  });

  it('deve propagar erro quando o registro de resposta do atendente falhar', async () => {
    ticketsServiceMock.addAgentResponse.mockRejectedValue(
      new Error('Chamado não encontrado.'),
    );

    await expect(
      controller.addAgentResponse('inexistente', { mensagem: 'Olá' }),
    ).rejects.toThrow('Chamado não encontrado.');
  });
});
