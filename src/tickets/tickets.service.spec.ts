
import { Test, TestingModule } from '@nestjs/testing';
import { TicketsService } from './tickets.service.js';
import { AiService } from '../ai/ai.service.js';
import { RoutingService } from '../routing/routing.service.js';
import { HumanReviewService } from './review/human-review.service.js';
import { TicketStateMachineService } from './workflow/ticket-state-machine.service.js';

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
  };

  const stateMachineMock = {
    transition: vi.fn(
      (_currentStatus: string, nextStatus: string) => nextStatus,
    ),
  };

  const analiseValida = {
    categoria: 'ENTREGA',
    confianca: 0.96,
    justificativa: 'Problema relacionado à entrega.',
    resumo: 'Cliente relata atraso.',
  };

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
});
