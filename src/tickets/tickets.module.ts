import { Module } from '@nestjs/common';
import { TicketsController } from './tickets.controller.js';
import { TicketsService } from './tickets.service.js';
import { AiModule } from '../ai/ai.module.js';
import { RoutingModule } from '../routing/routing.module.js';

@Module({
  imports: [AiModule, RoutingModule],
  controllers: [TicketsController],
  providers: [TicketsService],
})
export class TicketsModule {}