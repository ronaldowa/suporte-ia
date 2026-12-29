import { Body, Controller, Param, Post } from '@nestjs/common';
import { AgentResponseDto } from '../tickets/dto/agent-response.dto.js';
import { TicketsService } from '../tickets/tickets.service.js';
import { TelegramService } from './telegram.service.js';

@Controller('tickets')
export class TelegramAgentResponsesController {
  constructor(
    private readonly ticketsService: TicketsService,
    private readonly telegramService: TelegramService,
  ) {}

  /**
   * Persiste a resposta do atendente via TicketsService e, em seguida,
   * tenta enviá-la ao cliente no Telegram sem reverter o histórico em caso de falha.
   */
  @Post(':id/agent-responses/telegram')
  async addAndSendAgentResponse(
    @Param('id') id: string,
    @Body() data: AgentResponseDto,
  ) {
    const chamado = await this.ticketsService.addAgentResponse(id, data);
    const ultimaMensagem = chamado.ticket.mensagens.at(-1)!;

    const delivery = await this.telegramService.sendAgentMessage(
      id,
      ultimaMensagem.id,
      ultimaMensagem.conteudo,
    );

    return {
      ...chamado,
      telegramEntregue: delivery.telegramEntregue,
      ...(delivery.motivo ? { telegramMotivo: delivery.motivo } : {}),
    };
  }
}
