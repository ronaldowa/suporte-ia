import type {
  AiAnalysis,
  TicketCategory,
} from '../../ai/interfaces/ai-analysis.interface.js';
import type {
  RoutingResult,
  SupportDepartment,
} from '../../routing/interfaces/routing.interface.js';

/**
 * Estados possíveis durante o ciclo de vida do chamado.
 */
export type TicketStatus =
  | 'RECEBIDO'
  | 'EM_ANALISE'
  | 'AGUARDANDO_RESPOSTA_CLIENTE'
  | 'AGUARDANDO_CLIENTE'
  | 'TRIAGEM_MANUAL'
  | 'AGUARDANDO_REVISAO_HUMANA'
  | 'APROVADO'
  | 'CORRIGIDO'
  | 'CLASSIFICADO_MANUALMENTE'
  | 'ATRIBUIDO'
  | 'RESPOSTA_PENDENTE_APROVACAO'
  | 'CONCLUIDO';

/**
 * Estados possíveis da investigação conduzida pela IA.
 */
export type InvestigationStatus =
  | 'EM_ANDAMENTO'
  | 'CONCLUIDA'
  | 'ENCAMINHADA_TRIAGEM_MANUAL';

/**
 * Identifica quem enviou cada mensagem da conversa.
 */
export type TicketMessageSender =
  | 'CLIENTE'
  | 'IA'
  | 'ATENDENTE';

/**
 * Mensagem registrada na conversa do chamado.
 */
export interface TicketMessage {
  id: string;
  remetente: TicketMessageSender;
  conteudo: string;
  dataHora: string;
}

/**
 * Controle do processo investigativo da IA.
 */
export interface TicketInvestigation {
  status: InvestigationStatus;
  perguntasRealizadas: number;
  limitePerguntas: 3;
  informacoesFaltantes: string[];
  ultimaPergunta: string | null;
}

/**
 * Estados da revisão humana.
 */
export type HumanReviewStatus =
  | 'PENDENTE'
  | 'APROVADA'
  | 'CORRIGIDA'
  | 'CLASSIFICADA_MANUALMENTE';

/**
 * Decisões possíveis do responsável pela revisão.
 */
export type HumanReviewDecision =
  | 'APROVAR'
  | 'CORRIGIR'
  | 'CLASSIFICAR_MANUALMENTE';

/**
 * Registro da revisão humana.
 */
export interface HumanReview {
  obrigatoria: true;
  status: HumanReviewStatus;
  decisao: HumanReviewDecision | null;
  responsavel: string | null;
  dataDecisao: string | null;
  categoriaFinal: TicketCategory | null;
  setorFinal: SupportDepartment | null;
}

/**
 * Situação da atribuição do chamado.
 */
export interface TicketAssignment {
  realizada: boolean;
  responsavel: string | null;
}

/**
 * Contrato de dados do chamado.
 */
export interface Ticket {
  id: string;
  cliente: string;
  mensagem: string;
  historico: string[];
  mensagens: TicketMessage[];
  status: TicketStatus;
}

/**
 * Estrutura consolidada da análise, investigação e revisão do chamado.
 */
export interface TicketAnalysisResult {
  ticket: Ticket;
  analise: AiAnalysis;
  investigacao: TicketInvestigation;
  direcionamento: RoutingResult | null;
  revisaoHumana: HumanReview | null;
  atribuicao: TicketAssignment;
}