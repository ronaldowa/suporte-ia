import { Injectable } from '@nestjs/common';

export interface TelegramSession {
  telegramUserId: number;
  chatId: number;
  activeTicketId: string | null;
  updatedAt: string;
}

export interface PendingTelegramReply {
  chatId: number;
  text: string;
  ticketId?: string;
}

/**
 * Gerencia sessões em memória isoladas por telegramUserId,
 * controle de deduplicação por update_id e respostas pendentes
 * para garantir idempotência em falhas de envio.
 *
 * Limitação conhecida: como o estado é mantido apenas em memória,
 * reiniciar o servidor perde o vínculo entre telegramUserId e o chamado ativo,
 * bem como o histórico de update_id já processados e respostas pendentes.
 */
@Injectable()
export class TelegramSessionService {
  private readonly sessions = new Map<number, TelegramSession>();
  private readonly ticketSessions = new Map<string, TelegramSession>();
  private readonly processedUpdateIds = new Set<number>();
  private readonly pendingReplies = new Map<number, PendingTelegramReply>();
  private readonly sentAgentMessageIds = new Set<string>();
  private readonly userQueues = new Map<number, Promise<void>>();

  getSession(telegramUserId: number): TelegramSession | undefined {
    return this.sessions.get(telegramUserId);
  }

  getSessionByTicketId(ticketId: string): TelegramSession | undefined {
    return this.ticketSessions.get(ticketId);
  }

  getActiveTicketId(telegramUserId: number): string | null {
    return this.sessions.get(telegramUserId)?.activeTicketId ?? null;
  }

  setActiveTicket(
    telegramUserId: number,
    chatId: number,
    ticketId: string,
  ): TelegramSession {
    const previous = this.sessions.get(telegramUserId);
    if (previous?.activeTicketId && previous.activeTicketId !== ticketId) {
      this.ticketSessions.delete(previous.activeTicketId);
    }
    const session: TelegramSession = {
      telegramUserId,
      chatId,
      activeTicketId: ticketId,
      updatedAt: new Date().toISOString(),
    };
    this.sessions.set(telegramUserId, session);
    this.ticketSessions.set(ticketId, session);
    return session;
  }

  clearActiveTicket(telegramUserId: number): void {
    const current = this.sessions.get(telegramUserId);
    if (current) {
      if (current.activeTicketId) {
        this.ticketSessions.delete(current.activeTicketId);
      }
      this.sessions.set(telegramUserId, {
        ...current,
        activeTicketId: null,
        updatedAt: new Date().toISOString(),
      });
    }
  }

  isAgentMessageSent(messageId: string): boolean {
    return this.sentAgentMessageIds.has(messageId);
  }

  markAgentMessageSent(messageId: string): void {
    this.sentAgentMessageIds.add(messageId);
  }

  isUpdateProcessed(updateId: number): boolean {
    return this.processedUpdateIds.has(updateId);
  }

  markUpdateProcessed(updateId: number): void {
    this.pendingReplies.delete(updateId);
    this.processedUpdateIds.add(updateId);
  }

  getPendingReply(updateId: number): PendingTelegramReply | undefined {
    return this.pendingReplies.get(updateId);
  }

  setPendingReply(updateId: number, reply: PendingTelegramReply): void {
    this.pendingReplies.set(updateId, reply);
  }

  clearPendingReply(updateId: number): void {
    this.pendingReplies.delete(updateId);
  }

  /**
   * Serializa o processamento de mensagens do mesmo usuário para evitar
   * condições de corrida na criação ou continuação de chamados.
   */
  async runSerialized<T>(
    telegramUserId: number,
    task: () => Promise<T>,
  ): Promise<T> {
    const previous = this.userQueues.get(telegramUserId) ?? Promise.resolve();
    let release!: () => void;
    const current = new Promise<void>((resolve) => {
      release = resolve;
    });
    const chained = previous.then(() => current);
    this.userQueues.set(telegramUserId, chained);

    await previous;
    try {
      return await task();
    } finally {
      release();
      if (this.userQueues.get(telegramUserId) === chained) {
        this.userQueues.delete(telegramUserId);
      }
    }
  }
}
