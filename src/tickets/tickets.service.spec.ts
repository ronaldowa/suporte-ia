
import { Test, TestingModule } from '@nestjs/testing';
import { TicketsService } from './tickets.service.js';
import { AiService } from '../ai/ai.service.js';
import { RoutingService } from '../routing/routing.service.js';

describe('TicketsService', () => {
  let service: TicketsService;

  const aiServiceMock = {
    analyze: vi.fn(),
  };

  const routingServiceMock = {
    suggest: vi.fn(),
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

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        TicketsService,
        { provide: AiService, useValue: aiServiceMock },
        { provide: RoutingService, useValue: routingServiceMock },
      ],
    }).compile();

    service = module.get<TicketsService>(TicketsService);
  });

  it('deve criar um chamado com sucesso', async () => {
    routingServiceMock.suggest.mockReturnValue({
      setor: 'LOGISTICA',
      justificativa: 'Chamado relacionado à entrega.',
    });

    const resultado = await service.create({
      cliente: 'João',
      mensagem: 'Meu pedido está atrasado.',
    });

    expect(resultado.mensagem).toBe('Chamado analisado com sucesso.');
    expect(resultado.revisaoHumana).toBe(false);
  });

  it('deve encaminhar o chamado quando a confiança for alta', async () => {
    routingServiceMock.suggest.mockReturnValue({
      setor: 'LOGISTICA',
      justificativa: 'Problema relacionado à entrega.',
    });

    const resultado = await service.create({
      cliente: 'João',
      mensagem: 'Meu pedido está atrasado.',
    });

    expect(resultado.direcionamento?.setor).toBe('LOGISTICA');
    expect(resultado.revisaoHumana).toBe(false);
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

    expect(resultado.revisaoHumana).toBe(true);
    expect(resultado.direcionamento).toBeNull();
    expect(routingServiceMock.suggest).not.toHaveBeenCalled();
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

    expect(resultado.revisaoHumana).toBe(true);
    expect(resultado.direcionamento).toBeNull();
    expect(routingServiceMock.suggest).not.toHaveBeenCalled();
  });

  it('deve incluir o histórico recebido no chamado', async () => {
    const historico = ['Cliente realizou uma compra.'];

    const resultado = await service.create({
      cliente: 'Ana',
      mensagem: 'Meu pedido não chegou.',
      historico,
    });

    expect(resultado.chamado.historico).toEqual(historico);
    expect(aiServiceMock.analyze).toHaveBeenCalledWith(
      'Meu pedido não chegou.',
      historico,
    );
  });

  it('deve rejeitar uma categoria inexistente', async () => {
    aiServiceMock.analyze.mockResolvedValue({
      ...analiseValida,
      categoria: 'FINANCEIRO',
    });

    const resultado = await service.create({
      cliente: 'Carlos',
      mensagem: 'Problema no pagamento.',
    });

    expect(resultado.revisaoHumana).toBe(true);
    expect(resultado.direcionamento).toBeNull();
    expect(routingServiceMock.suggest).not.toHaveBeenCalled();
  });

  it('deve rejeitar uma resposta da IA em formato de array', async () => {
    aiServiceMock.analyze.mockResolvedValue([analiseValida]);

    const resultado = await service.create({
      cliente: 'Carlos',
      mensagem: 'Meu pedido está atrasado.',
    });

    expect(resultado.revisaoHumana).toBe(true);
    expect(resultado.direcionamento).toBeNull();
    expect(resultado.analise.categoria).toBeNull();
    expect(routingServiceMock.suggest).not.toHaveBeenCalled();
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

    expect(resultado.revisaoHumana).toBe(true);
    expect(resultado.direcionamento).toBeNull();
    expect(routingServiceMock.suggest).not.toHaveBeenCalled();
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

    expect(resultado.revisaoHumana).toBe(true);
    expect(resultado.direcionamento).toBeNull();
    expect(routingServiceMock.suggest).not.toHaveBeenCalled();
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

    expect(resultado.revisaoHumana).toBe(true);
    expect(resultado.direcionamento).toBeNull();
    expect(routingServiceMock.suggest).not.toHaveBeenCalled();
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

    expect(resultado.revisaoHumana).toBe(true);
    expect(resultado.direcionamento).toBeNull();
    expect(routingServiceMock.suggest).not.toHaveBeenCalled();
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

    expect(resultado.mensagem).toBe(
      'Chamado recebido, mas a análise está indisponível.',
    );
    expect(resultado.chamado.cliente).toBe('João');
    expect(resultado.chamado.mensagem).toBe(
      'Meu pedido está atrasado.',
    );
    expect(resultado.revisaoHumana).toBe(true);
    expect(resultado.direcionamento).toBeNull();
    expect(routingServiceMock.suggest).not.toHaveBeenCalled();
  });
});
