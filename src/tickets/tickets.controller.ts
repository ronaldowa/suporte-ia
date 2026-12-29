
import {
  Body,
  Controller,
  Get,
  Param,
  Patch,
  Post,
} from '@nestjs/common';

import { AgentResponseDto } from './dto/agent-response.dto.js';
import { AssignTicketDto } from './dto/assign-ticket.dto.js';
import { CreateTicketDto } from './dto/create-ticket.dto.js';
import { CustomerResponseDto } from './dto/customer-response.dto.js';
import { ReviewTicketDto } from './dto/review-ticket.dto.js';
import { TicketsService } from './tickets.service.js';

/**
 * Controla os endpoints HTTP relacionados aos chamados.
 */
@Controller('tickets')
export class TicketsController {
  constructor(
    private readonly ticketsService: TicketsService,
  ) {}

  /**
   * Cria um novo chamado.
   */
  @Post()
  create(@Body() data: CreateTicketDto) {
    return this.ticketsService.create(data);
  }

  /**
   * Lista todos os chamados persistidos.
   */
  @Get()
  findAll() {
    return this.ticketsService.findAll();
  }

  /**
   * Consulta um chamado pelo identificador.
   */
  @Get(':id')
  findById(@Param('id') id: string) {
    return this.ticketsService.findById(id);
  }

  /**
   * Registra a resposta complementar do cliente.
   */
  @Post(':id/responses')
  respondToInvestigation(
    @Param('id') id: string,
    @Body() data: CustomerResponseDto,
  ) {
    return this.ticketsService.respondToInvestigation(id, data);
  }

  /**
   * Registra a decisão humana sobre a recomendação da IA.
   */
  @Patch(':id/review')
  review(
    @Param('id') id: string,
    @Body() data: ReviewTicketDto,
  ) {
    return this.ticketsService.review(id, data);
  }

  /**
   * Atribui um chamado a um responsável humano.
   */
  @Patch(':id/assign')
  assign(
    @Param('id') id: string,
    @Body() data: AssignTicketDto,
  ) {
    return this.ticketsService.assign(id, data);
  }

  /**
   * Registra a resposta de um atendente humano no histórico do chamado.
   */
  @Post(':id/agent-responses')
  addAgentResponse(
    @Param('id') id: string,
    @Body() data: AgentResponseDto,
  ) {
    return this.ticketsService.addAgentResponse(id, data);
  }
}
