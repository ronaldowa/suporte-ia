import { BadRequestException, Injectable } from '@nestjs/common';
import type { TicketStatus } from '../interfaces/ticket.interface.js';

/**
 * Centraliza e valida as transições de estado dos chamados.
 */
@Injectable()
export class TicketStateMachineService {
  private readonly transitions: Record<TicketStatus, TicketStatus[]> = {
    RECEBIDO: ['EM_ANALISE'],

    EM_ANALISE: [
      'AGUARDANDO_REVISAO_HUMANA',
      'TRIAGEM_MANUAL',
    ],

    AGUARDANDO_CLIENTE: [
      'ATRIBUIDO',
      'RESPOSTA_PENDENTE_APROVACAO',
    ],

    TRIAGEM_MANUAL: ['CLASSIFICADO_MANUALMENTE'],

    AGUARDANDO_REVISAO_HUMANA: [
      'APROVADO',
      'CORRIGIDO',
    ],

    APROVADO: ['ATRIBUIDO'],

    CORRIGIDO: ['ATRIBUIDO'],

    CLASSIFICADO_MANUALMENTE: ['ATRIBUIDO'],

    ATRIBUIDO: [
      'AGUARDANDO_CLIENTE',
      'RESPOSTA_PENDENTE_APROVACAO',
    ],

    RESPOSTA_PENDENTE_APROVACAO: ['CONCLUIDO'],

    CONCLUIDO: [],
  };

  /**
   * Verifica se uma transição de estado é permitida.
   */
  canTransition(
    currentStatus: TicketStatus,
    nextStatus: TicketStatus,
  ): boolean {
    return this.transitions[currentStatus].includes(nextStatus);
  }

  /**
   * Valida e retorna o próximo estado do chamado.
   */
  transition(
    currentStatus: TicketStatus,
    nextStatus: TicketStatus,
  ): TicketStatus {
    if (!this.canTransition(currentStatus, nextStatus)) {
      throw new BadRequestException(
        `Transição de chamado inválida: ${currentStatus} -> ${nextStatus}`,
      );
    }

    return nextStatus;
  }
}