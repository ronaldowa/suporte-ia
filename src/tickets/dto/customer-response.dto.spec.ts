import { validate } from 'class-validator';
import { CustomerResponseDto } from './customer-response.dto.js';

describe('CustomerResponseDto', () => {
  function criarDto(
    dados: Partial<CustomerResponseDto> = {},
  ): CustomerResponseDto {
    return Object.assign(new CustomerResponseDto(), dados);
  }

  it('deve aceitar uma resposta válida', async () => {
    const dto = criarDto({
      resposta: 'A entrega está prevista para amanhã.',
    });

    expect(await validate(dto)).toHaveLength(0);
  });

  it('deve rejeitar resposta vazia', async () => {
    const dto = criarDto({
      resposta: '',
    });

    expect(await validate(dto)).not.toHaveLength(0);
  });

  it('deve rejeitar resposta contendo apenas espaços', async () => {
    const dto = criarDto({
      resposta: '   ',
    });

    expect(await validate(dto)).not.toHaveLength(0);
  });

  it('deve rejeitar resposta que não seja uma string', async () => {
    const dto = criarDto({
      resposta: 123 as unknown as string,
    });

    expect(await validate(dto)).not.toHaveLength(0);
  });
})