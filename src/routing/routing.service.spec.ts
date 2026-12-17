import { Test, TestingModule } from '@nestjs/testing';
import { RoutingService } from './routing.service.js';

describe('RoutingService', () => {
  let service: RoutingService;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [RoutingService],
    }).compile();

    service = module.get<RoutingService>(RoutingService);
  });

  it('deve encaminhar ENTREGA para LOGISTICA', () => {
    const resultado = service.suggest('ENTREGA');

    expect(resultado.setor).toBe('LOGISTICA');
  });

  it('deve encaminhar PAGAMENTO para FINANCEIRO', () => {
    const resultado = service.suggest('PAGAMENTO');

    expect(resultado.setor).toBe('FINANCEIRO');
  });

  it('deve encaminhar TROCA_DEVOLUCAO para POS_VENDA', () => {
    const resultado = service.suggest('TROCA_DEVOLUCAO');

    expect(resultado.setor).toBe('POS_VENDA');
  });

  it('deve encaminhar CANCELAMENTO para ATENDIMENTO', () => {
    const resultado = service.suggest('CANCELAMENTO');

    expect(resultado.setor).toBe('ATENDIMENTO');
  });

  it('deve encaminhar PRODUTO para SUPORTE_PRODUTOS', () => {
    const resultado = service.suggest('PRODUTO');

    expect(resultado.setor).toBe('SUPORTE_PRODUTOS');
  });

  it('deve encaminhar OUTROS para TRIAGEM_MANUAL', () => {
    const resultado = service.suggest('OUTROS');

    expect(resultado.setor).toBe('TRIAGEM_MANUAL');
  });

  it('deve retornar uma justificativa para o direcionamento', () => {
    const resultado = service.suggest('ENTREGA');

    expect(resultado.justificativa).toBeTruthy();
  });
});
