import { validate } from 'class-validator';
import { describe, expect, it } from 'vitest';
import { AssignTicketDto } from './assign-ticket.dto.js';

describe('AssignTicketDto', () => {
  it('deve aceitar responsável válido', async () => {
    const dto = new AssignTicketDto();
    dto.responsavel = 'Atendente João';

    const errors = await validate(dto);
    expect(errors).toHaveLength(0);
  });

  it('deve rejeitar string vazia', async () => {
    const dto = new AssignTicketDto();
    dto.responsavel = '';

    const errors = await validate(dto);
    expect(errors.length).toBeGreaterThan(0);
  });

  it('deve rejeitar somente espaços', async () => {
    const dto = new AssignTicketDto();
    dto.responsavel = '   ';

    const errors = await validate(dto);
    expect(errors.length).toBeGreaterThan(0);
  });

  it('deve rejeitar valor que não seja string', async () => {
    const dto = new AssignTicketDto();
    dto.responsavel = 123 as unknown as string;

    const errors = await validate(dto);
    expect(errors.length).toBeGreaterThan(0);
  });
});
