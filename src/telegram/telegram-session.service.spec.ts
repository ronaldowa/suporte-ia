import { describe, expect, it } from 'vitest';
import { TelegramSessionService } from './telegram-session.service.js';

describe('TelegramSessionService', () => {
  it('deve isolar sessões entre usuários diferentes', () => {
    const service = new TelegramSessionService();

    service.setActiveTicket(100, 100, 'ticket-a');
    service.setActiveTicket(200, 200, 'ticket-b');

    expect(service.getActiveTicketId(100)).toBe('ticket-a');
    expect(service.getActiveTicketId(200)).toBe('ticket-b');

    service.clearActiveTicket(100);
    expect(service.getActiveTicketId(100)).toBeNull();
    expect(service.getActiveTicketId(200)).toBe('ticket-b');
  });

  it('deve rastrear update_id processados para deduplicação', () => {
    const service = new TelegramSessionService();

    expect(service.isUpdateProcessed(42)).toBe(false);
    service.markUpdateProcessed(42);
    expect(service.isUpdateProcessed(42)).toBe(true);
  });

  it('deve serializar execuções do mesmo usuário', async () => {
    const service = new TelegramSessionService();
    const order: string[] = [];

    const first = service.runSerialized(1, async () => {
      order.push('first-start');
      await new Promise((resolve) => setTimeout(resolve, 20));
      order.push('first-end');
    });

    const second = service.runSerialized(1, async () => {
      order.push('second-start');
      order.push('second-end');
    });

    await Promise.all([first, second]);

    expect(order).toEqual(['first-start', 'first-end', 'second-start', 'second-end']);
  });

  it('deve localizar sessão pelo índice reverso ticketId -> sessão', () => {
    const service = new TelegramSessionService();
    service.setActiveTicket(100, 1000, 'ticket-x');

    expect(service.getSessionByTicketId('ticket-x')).toEqual(
      expect.objectContaining({ telegramUserId: 100, chatId: 1000, activeTicketId: 'ticket-x' }),
    );
    expect(service.getSessionByTicketId('inexistente')).toBeUndefined();

    service.clearActiveTicket(100);
    expect(service.getSessionByTicketId('ticket-x')).toBeUndefined();
  });
});
