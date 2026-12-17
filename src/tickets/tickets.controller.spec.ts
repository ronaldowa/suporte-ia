import { Test, TestingModule } from '@nestjs/testing';
import { TicketsController } from './tickets.controller.js';
import { TicketsService } from './tickets.service.js';

describe('TicketsController', () => {
  let controller: TicketsController;

  const ticketsServiceMock = {
    create: vi.fn(),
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
});
