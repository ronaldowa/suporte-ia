export type SupportDepartment =
  | 'LOGISTICA'
  | 'FINANCEIRO'
  | 'POS_VENDA'
  | 'ATENDIMENTO'
  | 'SUPORTE_PRODUTOS'
  | 'TRIAGEM_MANUAL';

export interface RoutingResult {
  setor: SupportDepartment;
  justificativa: string;
}