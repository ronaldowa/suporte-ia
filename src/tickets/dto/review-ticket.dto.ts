
import {
  IsDefined,
  IsIn,
  IsNotEmpty,
  IsString,
  Matches,
  ValidateIf,
} from 'class-validator';

import type { HumanReviewDecision } from '../interfaces/ticket.interface.js';
import type { TicketCategory } from '../../ai/interfaces/ai-analysis.interface.js';
import type { SupportDepartment } from '../../routing/interfaces/routing.interface.js';

const DECISOES_PERMITIDAS: HumanReviewDecision[] = [
  'APROVAR',
  'CORRIGIR',
  'CLASSIFICAR_MANUALMENTE',
];

const CATEGORIAS_PERMITIDAS: TicketCategory[] = [
  'ENTREGA',
  'PAGAMENTO',
  'TROCA_DEVOLUCAO',
  'CANCELAMENTO',
  'PRODUTO',
  'OUTROS',
];

const SETORES_PERMITIDOS: SupportDepartment[] = [
  'LOGISTICA',
  'FINANCEIRO',
  'POS_VENDA',
  'ATENDIMENTO',
  'SUPORTE_PRODUTOS',
];

/**
 * Define e valida os dados necessários para a revisão humana.
 */
export class ReviewTicketDto {
  @IsIn(DECISOES_PERMITIDAS, {
    message: 'A decisão informada é inválida.',
  })
  decisao!: HumanReviewDecision;

  @IsString()
  @IsNotEmpty()
  @Matches(/\S/, {
    message: 'O responsável não pode conter apenas espaços.',
  })
  responsavel!: string;

  @ValidateIf((dto: ReviewTicketDto) => dto.decisao !== 'APROVAR')
  @IsDefined({
    message: 'A categoria é obrigatória para corrigir ou classificar manualmente.',
  })
  @IsIn(CATEGORIAS_PERMITIDAS, {
    message: 'A categoria informada é inválida.',
  })
  categoria?: TicketCategory;

  @ValidateIf((dto: ReviewTicketDto) => dto.decisao !== 'APROVAR')
  @IsDefined({
    message: 'O setor é obrigatório para corrigir ou classificar manualmente.',
  })
  @IsIn(SETORES_PERMITIDOS, {
    message: 'O setor informado é inválido.',
  })
  setor?: SupportDepartment;
}
