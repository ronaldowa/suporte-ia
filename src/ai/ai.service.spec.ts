import { Test, TestingModule } from '@nestjs/testing';
import { AiService } from './ai.service.js';

describe('AiService', () => {
  let service: AiService;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [AiService],
    }).compile();

    service = module.get<AiService>(AiService);
  });

  it('deve identificar um problema de entrega', () => {
    const resultado = service.analyze(
      'Meu pedido ainda não chegou.',
      [],
    );

    expect(resultado.categoria).toBe('ENTREGA');
    expect(resultado.confianca).toBeGreaterThan(0.7);
  });

  it('deve identificar um problema de pagamento', () => {
    const resultado = service.analyze(
      'Tive um problema com o pagamento.',
      [],
    );

    expect(resultado.categoria).toBe('PAGAMENTO');
  });

  it('deve classificar uma mensagem genérica como OUTROS', () => {
    const resultado = service.analyze(
      'Gostaria de obter mais informações.',
      [],
    );

    expect(resultado.categoria).toBe('OUTROS');
    expect(resultado.confianca).toBeLessThan(0.7);
  });

  it('deve incluir o histórico e a mensagem atual no resumo', () => {
    const resultado = service.analyze(
      'Meu pedido está atrasado.',
      ['Cliente realizou uma compra.'],
    );

    expect(resultado.resumo).toContain(
      'Cliente realizou uma compra.',
    );

    expect(resultado.resumo).toContain(
      'Meu pedido está atrasado.',
    );
  });

  it('deve retornar uma justificativa para a classificação', () => {
    const resultado = service.analyze(
      'Meu pedido ainda não chegou.',
      [],
    );

    expect(resultado.justificativa).toBeTruthy();
  });
});
