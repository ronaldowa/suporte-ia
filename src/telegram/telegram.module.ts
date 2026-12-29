import { Module } from '@nestjs/common';
import { TicketsModule } from '../tickets/tickets.module.js';
import { TelegramAgentResponsesController } from './telegram-agent-responses.controller.js';
import { TelegramApiClient } from './telegram-api.client.js';
import { TelegramPollingService } from './telegram-polling.service.js';
import { TelegramSessionService } from './telegram-session.service.js';
import { TelegramService } from './telegram.service.js';

@Module({
  imports: [TicketsModule],
  controllers: [TelegramAgentResponsesController],
  providers: [
    TelegramApiClient,
    TelegramSessionService,
    TelegramService,
    TelegramPollingService,
  ],
  exports: [TelegramService, TelegramSessionService],
})
export class TelegramModule {}
