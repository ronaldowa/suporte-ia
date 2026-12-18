
import { BadRequestException } from '@nestjs/common';
import { HumanReviewService } from './human-review.service.js';

describe('HumanReviewService', () => {
  let service: HumanReviewService;

  beforeEach(() => {
    service = new HumanReviewService();
  });

  it('deve criar uma revisão pendente', () => {
    const resultado = service.createPending();

    expect(resultado).toEqual({
      obrigatoria: true,
      status: 'PENDENTE',
      decisao: null,
      responsavel: null,
      dataDecisao: null,
      categoriaFinal: null,
      setorFinal: null,
    });
  });

  it('deve aprovar uma recomendação', () => {
    const revisao = service.createPending();

    const resultado = service.decide(
      revisao,
      'APROVAR',
      'atendente-01',
      'ENTREGA',
      'LOGISTICA',
    );

    expect(resultado.status).toBe('APROVADA');
    expect(resultado.decisao).toBe('APROVAR');
    expect(resultado.responsavel).toBe('atendente-01');
    expect(resultado.categoriaFinal).toBe('ENTREGA');
    expect(resultado.setorFinal).toBe('LOGISTICA');
    expect(resultado.dataDecisao).toBeTruthy();
  });

  it('deve registrar uma correção humana', () => {
    const revisao = service.createPending();

    const resultado = service.decide(
      revisao,
      'CORRIGIR',
      'atendente-02',
      'PAGAMENTO',
      'FINANCEIRO',
    );

    expect(resultado.status).toBe('CORRIGIDA');
    expect(resultado.decisao).toBe('CORRIGIR');
    expect(resultado.responsavel).toBe('atendente-02');
    expect(resultado.categoriaFinal).toBe('PAGAMENTO');
    expect(resultado.setorFinal).toBe('FINANCEIRO');
  });

  it('não deve aceitar responsável vazio', () => {
    const revisao = service.createPending();

    expect(() =>
      service.decide(
        revisao,
        'APROVAR',
        '   ',
        'ENTREGA',
        'LOGISTICA',
      ),
    ).toThrow(BadRequestException);
  });

  it('não deve permitir decisão duplicada', () => {
    const revisao = service.createPending();

    const aprovada = service.decide(
      revisao,
      'APROVAR',
      'atendente-01',
      'ENTREGA',
      'LOGISTICA',
    );

    expect(() =>
      service.decide(
        aprovada,
        'CORRIGIR',
        'atendente-02',
        'PAGAMENTO',
        'FINANCEIRO',
      ),
    ).toThrow(BadRequestException);
  });
});
