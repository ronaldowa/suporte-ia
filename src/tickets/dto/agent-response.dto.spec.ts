import { validate } from 'class-validator';
import { describe, expect, it } from 'vitest';
import { AgentResponseDto } from './agent-response.dto.js';

describe('AgentResponseDto', () => {
  it('deve aceitar mensagem válida', async () => {
    const dto = new AgentResponseDto();
    dto.mensagem = 'Estamos verificando sua entrega.';

    const errors = await validate(dto);
    expect(errors).toHaveLength(0);
  });

  it('deve rejeitar string vazia', async () => {
    const dto = new AgentResponseDto();
    dto.mensagem = '';

    const errors = await validate(dto);
    expect(errors.length).toBeGreaterThan(0);
  });

  it('deve rejeitar somente espaços', async () => {
    const dto = new AgentResponseDto();
    dto.mensagem = '   ';

    const errors = await validate(dto);
    expect(errors.length).toBeGreaterThan(0);
  });

  it('deve rejeitar valor não textual', async () => {
    const dto = new AgentResponseDto();
    dto.mensagem = 42 as unknown as string;

    const errors = await validate(dto);
    expect(errors.length).toBeGreaterThan(0);
  });

  it('deve rejeitar campo ausente', async () => {
    const dto = new AgentResponseDto();

    const errors = await validate(dto);
    expect(errors.length).toBeGreaterThan(0);
  });
});
