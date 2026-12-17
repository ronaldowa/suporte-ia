import { Injectable } from '@nestjs/common';
import { TicketCategory } from '../ai/interfaces/ai-analysis.interface.js';
import { RoutingResult } from './interfaces/routing.interface.js';

@Injectable()
export class RoutingService {
  suggest(categoria: TicketCategory): RoutingResult {
    const departamentos: Record<TicketCategory, RoutingResult> = {
      ENTREGA: {
        setor: 'LOGISTICA',
        justificativa: 'O chamado está relacionado à entrega.',
      },
      PAGAMENTO: {
        setor: 'FINANCEIRO',
        justificativa: 'O chamado está relacionado a pagamento.',
      },
      TROCA_DEVOLUCAO: {
        setor: 'POS_VENDA',
        justificativa: 'O chamado está relacionado à troca ou devolução.',
      },
      CANCELAMENTO: {
        setor: 'ATENDIMENTO',
        justificativa: 'O chamado solicita cancelamento.',
      },
      PRODUTO: {
        setor: 'SUPORTE_PRODUTOS',
        justificativa: 'O chamado contém uma dúvida sobre produto.',
      },
      OUTROS: {
        setor: 'TRIAGEM_MANUAL',
        justificativa: 'O chamado precisa de análise manual.',
      },
    };

    return departamentos[categoria];
  }
}