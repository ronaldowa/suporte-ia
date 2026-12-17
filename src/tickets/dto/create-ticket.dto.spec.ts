import { validate } from 'class-validator';
import { CreateTicketDto } from './create-ticket.dto.js';

describe('CreateTicketDto', () => {
  function criarDto(
    dados: Partial<CreateTicketDto> = {},
  ): CreateTicketDto {
    return Object.assign(new CreateTicketDto(), dados);
  }

  it('deve aceitar um chamado válido', async () => {
    const dto = criarDto({
      cliente: 'João',
      mensagem: 'Meu pedido está atrasado.',
      historico: ['Compra realizada.'],
    });

    expect(await validate(dto)).toHaveLength(0);
  });

  it('deve rejeitar cliente vazio', async () => {
    const dto = criarDto({
      cliente: '',
      mensagem: 'Mensagem válida.',
    });

    expect(await validate(dto)).not.toHaveLength(0);
  });

  it('deve rejeitar cliente contendo apenas espaços', async () => {
    const dto = criarDto({
      cliente: '   ',
      mensagem: 'Mensagem válida.',
    });

    expect(await validate(dto)).not.toHaveLength(0);
  });

  it('deve rejeitar mensagem vazia', async () => {
    const dto = criarDto({
      cliente: 'João',
      mensagem: '',
    });

    expect(await validate(dto)).not.toHaveLength(0);
  });

  it('deve rejeitar mensagem contendo apenas espaços', async () => {
    const dto = criarDto({
      cliente: 'João',
      mensagem: '   ',
    });

    expect(await validate(dto)).not.toHaveLength(0);
  });

  it('deve aceitar histórico ausente', async () => {
    const dto = criarDto({
      cliente: 'João',
      mensagem: 'Meu pedido chegou.',
    });

    expect(await validate(dto)).toHaveLength(0);
  });

  it('deve rejeitar histórico que não seja um array', async () => {
    const dto = criarDto({
      cliente: 'João',
      mensagem: 'Meu pedido chegou.',
      historico: 'Histórico inválido' as unknown as string[],
    });

    expect(await validate(dto)).not.toHaveLength(0);
  });

  it('deve rejeitar elementos não textuais no histórico', async () => {
    const dto = criarDto({
      cliente: 'João',
      mensagem: 'Meu pedido chegou.',
      historico: [123] as unknown as string[],
    });

    expect(await validate(dto)).not.toHaveLength(0);
  });
});
