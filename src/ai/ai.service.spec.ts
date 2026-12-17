
import { Test, TestingModule } from '@nestjs/testing';
import { AiService } from './ai.service.js';
import { AI_MODEL } from './ai.provider.js';

describe('AiService', () => {
  let service: AiService;

  const respostaMock = {
    categoria: 'ENTREGA',
    confianca: 0.9,
    justificativa: 'O cliente informa atraso na entrega.',
    resumo: 'Cliente solicita informações sobre o pedido.',
  };

  const invokeMock = vi.fn();

  const structuredModelMock = {
    invoke: invokeMock,
  };

  const modelMock = {
    withStructuredOutput: vi.fn().mockReturnValue(structuredModelMock),
  };

  beforeEach(async () => {
    vi.clearAllMocks();

    invokeMock.mockResolvedValue(respostaMock);

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        AiService,
        {
          provide: AI_MODEL,
          useValue: modelMock,
        },
      ],
    }).compile();

    service = module.get<AiService>(AiService);
  });

  it('deve ser definido', () => {
    expect(service).toBeDefined();
  });

  it('deve analisar um chamado de entrega', async () => {
    const resultado = await service.analyze(
      'Meu pedido está atrasado.',
      [],
    );

    expect(resultado.categoria).toBe('ENTREGA');
    expect(resultado.confianca).toBeGreaterThan(0.7);
  });

  it('deve retornar uma análise de pagamento', async () => {
    invokeMock.mockResolvedValue({
      ...respostaMock,
      categoria: 'PAGAMENTO',
    });

    const resultado = await service.analyze(
      'Meu pagamento foi cobrado duas vezes.',
      [],
    );

    expect(resultado.categoria).toBe('PAGAMENTO');
  });

  it('deve aceitar categoria OUTROS', async () => {
    invokeMock.mockResolvedValue({
      ...respostaMock,
      categoria: 'OUTROS',
      confianca: 0.4,
    });

    const resultado = await service.analyze('Tenho uma dúvida.', []);

    expect(resultado.categoria).toBe('OUTROS');
    expect(resultado.confianca).toBeLessThan(0.7);
  });

  it('deve incluir o histórico na análise', async () => {
    await service.analyze(
      'Meu pedido ainda não chegou.',
      ['Pedido realizado há cinco dias.'],
    );

    expect(invokeMock).toHaveBeenCalledWith(
      expect.arrayContaining([
        expect.objectContaining({
          role: 'user',
          content: expect.stringContaining(
            'Pedido realizado há cinco dias.',
          ),
        }),
      ]),
    );
  });

  it('deve retornar justificativa e resumo', async () => {
    const resultado = await service.analyze(
      'Meu pedido está atrasado.',
      [],
    );

    expect(resultado.resumo).toContain('Cliente');
    expect(resultado.justificativa).toBeTruthy();
  });
});
