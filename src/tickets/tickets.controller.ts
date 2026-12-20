
import {
  Body,
  Controller,
  Get,
  Param,
  Patch,
  Post,
} from '@nestjs/common';

import { CreateTicketDto } from './dto/create-ticket.dto.js';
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
   * Registra a decisão humana sobre a recomendação da IA.
   */
  @Patch(':id/review')
  review(
    @Param('id') id: string,
    @Body() data: ReviewTicketDto,
  ) {
    return this.ticketsService.review(id, data);
  }
}
