
import { validate } from 'class-validator';
import { ReviewTicketDto } from './review-ticket.dto.js';

describe('ReviewTicketDto', () => {
  function criarDto(
    dados: Partial<ReviewTicketDto> = {},
  ): ReviewTicketDto {
    return Object.assign(new ReviewTicketDto(), dados);
  }

  it('deve aceitar aprovação sem categoria e setor', async () => {
    const dto = criarDto({
      decisao: 'APROVAR',
      responsavel: 'Maria',
    });

    expect(await validate(dto)).toHaveLength(0);
  });

  it('deve aceitar correção com categoria e setor válidos', async () => {
    const dto = criarDto({
      decisao: 'CORRIGIR',
      responsavel: 'Maria',
      categoria: 'ENTREGA',
      setor: 'LOGISTICA',
    });

    expect(await validate(dto)).toHaveLength(0);
  });

  it('deve aceitar classificação manual válida', async () => {
    const dto = criarDto({
      decisao: 'CLASSIFICAR_MANUALMENTE',
      responsavel: 'Maria',
      categoria: 'PAGAMENTO',
      setor: 'FINANCEIRO',
    });

    expect(await validate(dto)).toHaveLength(0);
  });

  it('deve rejeitar correção sem categoria', async () => {
    const dto = criarDto({
      decisao: 'CORRIGIR',
      responsavel: 'Maria',
      setor: 'LOGISTICA',
    });

    expect(await validate(dto)).not.toHaveLength(0);
  });

  it('deve rejeitar correção sem setor', async () => {
    const dto = criarDto({
      decisao: 'CORRIGIR',
      responsavel: 'Maria',
      categoria: 'ENTREGA',
    });

    expect(await validate(dto)).not.toHaveLength(0);
  });

  it('deve rejeitar classificação manual sem categoria e setor', async () => {
    const dto = criarDto({
      decisao: 'CLASSIFICAR_MANUALMENTE',
      responsavel: 'Maria',
    });

    expect(await validate(dto)).not.toHaveLength(0);
  });

  it('deve rejeitar TRIAGEM_MANUAL como setor final', async () => {
    const dto = criarDto({
      decisao: 'CORRIGIR',
      responsavel: 'Maria',
      categoria: 'ENTREGA',
      setor: 'TRIAGEM_MANUAL',
    });

    expect(await validate(dto)).not.toHaveLength(0);
  });

  it('deve rejeitar decisão inválida', async () => {
    const dto = criarDto({
      decisao: 'REJEITAR' as ReviewTicketDto['decisao'],
      responsavel: 'Maria',
    });

    expect(await validate(dto)).not.toHaveLength(0);
  });

  it('deve rejeitar categoria inválida', async () => {
    const dto = criarDto({
      decisao: 'CORRIGIR',
      responsavel: 'Maria',
      categoria: 'OUTRA' as ReviewTicketDto['categoria'],
      setor: 'LOGISTICA',
    });

    expect(await validate(dto)).not.toHaveLength(0);
  });

  it('deve rejeitar responsável vazio', async () => {
    const dto = criarDto({
      decisao: 'APROVAR',
      responsavel: '',
    });

    expect(await validate(dto)).not.toHaveLength(0);
  });

  it('deve rejeitar responsável contendo apenas espaços', async () => {
    const dto = criarDto({
      decisao: 'APROVAR',
      responsavel: '   ',
    });

    expect(await validate(dto)).not.toHaveLength(0);
  });
});
