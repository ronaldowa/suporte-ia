
import type { AiAnalysis } from './ai-analysis.interface.js';

/**
 * Decisão tomada pelo motor de investigação.
 */
export type InvestigationDecisionType =
  | 'CONCLUIR'
  | 'PERGUNTAR'
  | 'TRIAGEM_MANUAL';

/**
 * Resultado estruturado da investigação.
 */
export interface InvestigationDecision {
  decisao: InvestigationDecisionType;

  /**
   * Análise final.
   * Obrigatória quando a decisão for CONCLUIR.
   */
  analise: AiAnalysis | null;

  /**
   * Pergunta complementar ao cliente.
   * Obrigatória quando a decisão for PERGUNTAR.
   */
  pergunta: string | null;

  /**
   * Informações que ainda precisam ser esclarecidas.
   */
  informacoesFaltantes: string[];

  /**
   * Justificativa para encaminhamento manual.
   * Obrigatória quando a decisão for TRIAGEM_MANUAL.
   */
  motivoTriagem: string | null;
}
