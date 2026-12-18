
import { BadRequestException, Injectable } from '@nestjs/common';
import type {
  HumanReview,
  HumanReviewDecision,
} from '../interfaces/ticket.interface.js';
import type { TicketCategory } from '../../ai/interfaces/ai-analysis.interface.js';
import type { SupportDepartment } from '../../routing/interfaces/routing.interface.js';

@Injectable()
export class HumanReviewService {
  /**
   * Cria uma revisão humana pendente.
   */
  createPending(): HumanReview {
    return {
      obrigatoria: true,
      status: 'PENDENTE',
      decisao: null,
      responsavel: null,
      dataDecisao: null,
      categoriaFinal: null,
      setorFinal: null,
    };
  }

  /**
   * Registra a decisão humana e os valores confirmados.
   */
  decide(
    revisao: HumanReview,
    decisao: HumanReviewDecision,
    responsavel: string,
    categoria: TicketCategory,
    setor: SupportDepartment,
  ): HumanReview {
    if (revisao.status !== 'PENDENTE') {
      throw new BadRequestException(
        'Esta revisão humana já foi concluída.',
      );
    }

    if (!responsavel.trim()) {
      throw new BadRequestException(
        'O responsável pela revisão é obrigatório.',
      );
    }

    return {
      obrigatoria: true,
      status: decisao === 'APROVAR' ? 'APROVADA' : 'CORRIGIDA',
      decisao,
      responsavel: responsavel.trim(),
      dataDecisao: new Date().toISOString(),
      categoriaFinal: categoria,
      setorFinal: setor,
    };
  }
}
