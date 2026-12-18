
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

    const decisoesPermitidas: HumanReviewDecision[] = [
      'APROVAR',
      'CORRIGIR',
      'CLASSIFICAR_MANUALMENTE',
    ];

    if (!decisoesPermitidas.includes(decisao)) {
      throw new BadRequestException(
        'Decisão de revisão humana inválida.',
      );
    }

    if (typeof responsavel !== 'string' || !responsavel.trim()) {
      throw new BadRequestException(
        'O responsável pela revisão é obrigatório.',
      );
    }

    const statusPorDecisao: Record<
      HumanReviewDecision,
      HumanReview['status']
    > = {
      APROVAR: 'APROVADA',
      CORRIGIR: 'CORRIGIDA',
      CLASSIFICAR_MANUALMENTE: 'CLASSIFICADA_MANUALMENTE',
    };

    return {
      obrigatoria: true,
      status: statusPorDecisao[decisao],
      decisao,
      responsavel: responsavel.trim(),
      dataDecisao: new Date().toISOString(),
      categoriaFinal: categoria,
      setorFinal: setor,
    };
  }
}
