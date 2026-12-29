import { Injectable, Logger, NotFoundException } from '@nestjs/common';
import { TicketsService } from '../tickets/tickets.service.js';
import type { TicketAnalysisResult } from '../tickets/interfaces/ticket.interface.js';
import { TelegramApiClient } from './telegram-api.client.js';
import { TelegramSessionService } from './telegram-session.service.js';
import type { TelegramUpdate } from './interfaces/telegram.interface.js';

const START_MESSAGE =
  'Olá! Sou o assistente de triagem do Suporte IA.\n' +
  'Envie uma mensagem descrevendo o seu problema para iniciarmos o atendimento.\n' +
  'Observação: nesta etapa, não consultamos pedidos ou dados reais da conta.';

const HUMAN_REVIEW_PENDING_MESSAGE =
  'Seu chamado já concluiu a etapa de investigação e está aguardando revisão humana de um atendente.';

const MANUAL_TRIAGE_PENDING_MESSAGE =
  'Seu chamado foi encaminhado para triagem manual e está aguardando análise de um atendente.';

@Injectable()
export class TelegramService {
  private readonly logger = new Logger(TelegramService.name);

  constructor(
    private readonly telegramApiClient: TelegramApiClient,
    private readonly sessionService: TelegramSessionService,
    private readonly ticketsService: TicketsService,
  ) {}

  async handleUpdate(update: TelegramUpdate): Promise<void> {
    if (this.sessionService.isUpdateProcessed(update.update_id)) {
      this.logger.debug(`Update ${update.update_id} ignorado (duplicado).`);
      return;
    }

    const message = update.message;
    if (!message || !message.from || message.chat.type !== 'private') {
      this.sessionService.markUpdateProcessed(update.update_id);
      return;
    }

    const text = message.text?.trim();
    if (!text) {
      this.sessionService.markUpdateProcessed(update.update_id);
      return;
    }

    const telegramUserId = message.from.id;
    const chatId = message.chat.id;
    const cliente = this.formatCustomerName(
      telegramUserId,
      message.from.first_name,
      message.from.username,
    );

    await this.sessionService.runSerialized(telegramUserId, async () => {
      if (this.sessionService.isUpdateProcessed(update.update_id)) {
        return;
      }

      // Idempotência: se o update já processou a regra de negócio e apenas o envio
      // da resposta falhou anteriormente, reenviamos a resposta pendente sem
      // recriar ou avançar o chamado novamente.
      const pendingReply = this.sessionService.getPendingReply(update.update_id);
      if (pendingReply) {
        await this.telegramApiClient.sendMessage({
          chat_id: pendingReply.chatId,
          text: pendingReply.text,
        });
        this.sessionService.markUpdateProcessed(update.update_id);
        return;
      }

      await this.processPrivateMessage(
        update.update_id,
        telegramUserId,
        chatId,
        cliente,
        text,
      );
      this.sessionService.markUpdateProcessed(update.update_id);
    });
  }

  private async processPrivateMessage(
    updateId: number,
    telegramUserId: number,
    chatId: number,
    cliente: string,
    text: string,
  ): Promise<void> {
    if (text === '/start' || text.startsWith('/start ')) {
      this.sessionService.setPendingReply(updateId, {
        chatId,
        text: START_MESSAGE,
      });
      await this.telegramApiClient.sendMessage({
        chat_id: chatId,
        text: START_MESSAGE,
      });
      return;
    }

    const activeTicketId = this.sessionService.getActiveTicketId(telegramUserId);

    if (activeTicketId) {
      let existingTicket: TicketAnalysisResult | null = null;
      try {
        existingTicket = await this.ticketsService.findById(activeTicketId);
      } catch (error) {
        if (error instanceof NotFoundException) {
          this.sessionService.clearActiveTicket(telegramUserId);
        } else {
          throw error;
        }
      }

      if (existingTicket) {
        const { status } = existingTicket.ticket;

        if (
          status === 'AGUARDANDO_RESPOSTA_CLIENTE' &&
          existingTicket.investigacao.status === 'EM_ANDAMENTO'
        ) {
          const updated = await this.ticketsService.respondToInvestigation(
            activeTicketId,
            { resposta: text },
          );
          await this.sendTicketReply(updateId, telegramUserId, chatId, updated);
          return;
        }

        if (status === 'AGUARDANDO_REVISAO_HUMANA') {
          this.sessionService.setPendingReply(updateId, {
            chatId,
            text: HUMAN_REVIEW_PENDING_MESSAGE,
            ticketId: activeTicketId,
          });
          await this.telegramApiClient.sendMessage({
            chat_id: chatId,
            text: HUMAN_REVIEW_PENDING_MESSAGE,
          });
          return;
        }

        if (status === 'TRIAGEM_MANUAL') {
          this.sessionService.setPendingReply(updateId, {
            chatId,
            text: MANUAL_TRIAGE_PENDING_MESSAGE,
            ticketId: activeTicketId,
          });
          await this.telegramApiClient.sendMessage({
            chat_id: chatId,
            text: MANUAL_TRIAGE_PENDING_MESSAGE,
          });
          return;
        }

        // Chamado anterior já foi encerrado/revisado: limpa sessão e abre novo chamado.
        this.sessionService.clearActiveTicket(telegramUserId);
      }
    }

    const created = await this.ticketsService.create({
      cliente,
      mensagem: text,
    });
    this.sessionService.setActiveTicket(telegramUserId, chatId, created.ticket.id);
    await this.sendTicketReply(updateId, telegramUserId, chatId, created);
  }

  private async sendTicketReply(
    updateId: number,
    telegramUserId: number,
    chatId: number,
    result: TicketAnalysisResult & { mensagem: string },
  ): Promise<void> {
    const replyText = this.buildReplyText(result);

    if (
      result.ticket.status === 'AGUARDANDO_REVISAO_HUMANA' ||
      result.ticket.status === 'TRIAGEM_MANUAL'
    ) {
      this.sessionService.setActiveTicket(
        telegramUserId,
        chatId,
        result.ticket.id,
      );
    }

    this.sessionService.setPendingReply(updateId, {
      chatId,
      text: replyText,
      ticketId: result.ticket.id,
    });

    await this.telegramApiClient.sendMessage({
      chat_id: chatId,
      text: replyText,
    });
  }

  private buildReplyText(
    result: TicketAnalysisResult & { mensagem: string },
  ): string {
    if (
      result.ticket.status === 'AGUARDANDO_RESPOSTA_CLIENTE' &&
      result.investigacao.ultimaPergunta
    ) {
      return result.investigacao.ultimaPergunta;
    }

    if (result.ticket.status === 'AGUARDANDO_REVISAO_HUMANA') {
      return HUMAN_REVIEW_PENDING_MESSAGE;
    }

    if (result.ticket.status === 'TRIAGEM_MANUAL') {
      return MANUAL_TRIAGE_PENDING_MESSAGE;
    }

    return result.mensagem;
  }

  private formatCustomerName(
    telegramUserId: number,
    firstName?: string,
    username?: string,
  ): string {
    if (firstName?.trim()) {
      return `${firstName.trim()} (telegram:${telegramUserId})`;
    }
    if (username?.trim()) {
      return `@${username.trim()} (telegram:${telegramUserId})`;
    }
    return `telegram:${telegramUserId}`;
  }

  /**
   * Envia ao cliente no Telegram uma resposta humana já persistida no chamado.
   * Nunca lança exceção para preservar o registro já salvo em JSON.
   *
   * Limitação: o controle de duplicidade (sentAgentMessageIds) e o índice reverso
   * ticketId -> sessão permanecem em memória e não sobrevivem a reinicializações.
   */
  async sendAgentMessage(
    ticketId: string,
    messageId: string,
    text: string,
  ): Promise<{ telegramEntregue: boolean; motivo?: string }> {
    if (this.sessionService.isAgentMessageSent(messageId)) {
      return { telegramEntregue: false, motivo: 'DUPLICADO' };
    }

    const session = this.sessionService.getSessionByTicketId(ticketId);
    if (!session) {
      return { telegramEntregue: false, motivo: 'SESSAO_NAO_ENCONTRADA' };
    }

    try {
      await this.telegramApiClient.sendMessage({
        chat_id: session.chatId,
        text,
      });
      this.sessionService.markAgentMessageSent(messageId);
      return { telegramEntregue: true };
    } catch (error) {
      const errorType = error instanceof Error ? error.name : 'UnknownError';
      this.logger.warn(
        `Falha ao enviar resposta humana ao Telegram (ticket: ${ticketId}, tipo: ${errorType}).`,
      );
      return { telegramEntregue: false, motivo: 'FALHA_ENVIO' };
    }
  }
}
