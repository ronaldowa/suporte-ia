
import { Module } from '@nestjs/common';
import { TicketsController } from './tickets.controller.js';
import { TicketsService } from './tickets.service.js';
import { HumanReviewService } from './review/human-review.service.js';
import { TicketStateMachineService } from './workflow/ticket-state-machine.service.js';
import { TicketsRepository } from './repositories/tickets.repository.js';
import { JsonTicketsRepository } from './repositories/json-tickets.repository.js';
import { AiModule } from '../ai/ai.module.js';
import { RoutingModule } from '../routing/routing.module.js';

@Module({
  imports: [AiModule, RoutingModule],
  controllers: [TicketsController],
  providers: [
    TicketsService,
    HumanReviewService,
    TicketStateMachineService,
    {
      provide: TicketsRepository,
      useClass: JsonTicketsRepository,
    },
  ],
  exports: [
    TicketsService,
    HumanReviewService,
    TicketStateMachineService,
    TicketsRepository,
  ],
})
export class TicketsModule {}
