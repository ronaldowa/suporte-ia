export type TicketCategory =
  | 'ENTREGA'
  | 'PAGAMENTO'
  | 'TROCA_DEVOLUCAO'
  | 'CANCELAMENTO'
  | 'PRODUTO'
  | 'OUTROS';

export interface AiAnalysis {
  categoria: TicketCategory | null;
  confianca: number;
  justificativa: string;
  resumo: string;
}