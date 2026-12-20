
import type { TicketAnalysisResult } from '../interfaces/ticket.interface.js';

/**
 * Contrato de persistência dos chamados.
 *
 * A implementação poderá utilizar JSON inicialmente
 * e PostgreSQL futuramente, sem alterar as regras de negócio.
 */
export abstract class TicketsRepository {
  abstract create(
    ticket: TicketAnalysisResult,
  ): Promise<void>;

  abstract update(
    ticket: TicketAnalysisResult,
  ): Promise<void>;

  abstract findById(
    id: string,
  ): Promise<TicketAnalysisResult | null>;

  abstract findAll(): Promise<TicketAnalysisResult[]>;
}
