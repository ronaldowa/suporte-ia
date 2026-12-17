
import { Body, Controller, Post } from '@nestjs/common';
import { CreateTicketDto } from './dto/create-ticket.dto.js';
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
   * Recebe os dados e solicita a criação de um chamado.
   *
   * @param data - Dados validados do chamado.
   * @returns Confirmação de recebimento.
   */
  @Post()
  create(@Body() data: CreateTicketDto) {
    return this.ticketsService.create(data);
  }
}
