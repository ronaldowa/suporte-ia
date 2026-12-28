
import type { TicketCategory } from '../../src/ai/interfaces/ai-analysis.interface.js';
import type { InvestigationDecision } from '../../src/ai/interfaces/investigation-decision.interface.js';
import type {
  RoutingResult,
  SupportDepartment,
} from '../../src/routing/interfaces/routing.interface.js';

export interface EvaluationInput {
  mensagem: string;
  historico: string[];
  perguntasRealizadas: number;
  perguntasAnteriores: string[];
}

export type SummaryCriterionId =
  | 'fidelidade'
  | 'problema_principal'
  | 'informacoes_importantes'
  | 'ausencia_alucinacoes';

export type SummaryCriterionScore = 0 | 1 | 2;

export type SummaryScores = Record<
  SummaryCriterionId,
  SummaryCriterionScore
>;

export interface SummaryRubricCriterion {
  id: SummaryCriterionId;
  descricao: string;
  pontuacao: {
    0: string;
    1: string;
    2: string;
  };
}

export interface SummaryRubric {
  pontuacaoMinima: number;
  pontuacaoMaxima: number;
  criterios: SummaryRubricCriterion[];
  regraFalha: string;
}

export interface EvaluationCase {
  id: string;
  categoriaContexto: TicketCategory;
  descricao: string;
  entrada: EvaluationInput;
  decisaoEsperada: InvestigationDecision['decisao'];
  categoriaEsperada: TicketCategory | null;
  setorEsperado: SupportDepartment | null;
  justificativaReferencia: string;
  criteriosResumo: string[];
  perguntaEsperada?: string;
  informacoesFaltantes?: string[];
}

export interface EvaluationDataset {
  versao: string;
  descricao: string;
  quantidadeCasos: number;
  categorias: TicketCategory[];
  setores: Record<TicketCategory, SupportDepartment>;
  casos: EvaluationCase[];
  rubricaResumo: SummaryRubric;
  observacao: string;
}

export interface EvaluationObservation {
  casoId: string;
  decisaoObtida: InvestigationDecision['decisao'];
  categoriaObtida: TicketCategory | null;
  setorObtido: RoutingResult['setor'] | null;
  justificativaObtida: string | null;
  perguntaObtida: string | null;
  informacoesFaltantesObtidas: string[];
  motivoTriagemObtido: string | null;
  resumoObtido: string | null;
  tempoProcessamentoMs: number;
  erro?: string;
}

export interface EvaluationResult {
  observacoes: EvaluationObservation[];
  totalCasos: number;

  totalDecisoesValidas: number;
  decisoesCorretas: number;

  totalClassificacoesValidas: number;
  classificacoesCorretas: number;

  totalEncaminhamentosValidos: number;
  encaminhamentosCorretos: number;
  totalCasosExcluidosEncaminhamento: number;

  tempoMedioMs: number;
  tempoMedianoMs: number;
  tempoMinimoMs: number;
  tempoMaximoMs: number;
}

export interface SummaryHumanEvaluation {
  casoId: string;
  execucaoId: string;
  avaliador: string;
  dataAvaliacao: string;
  resumoAvaliado: string;
  pontuacoes: SummaryScores;
  pontuacaoTotal: number;
  observacoes?: string;
}

export interface SummaryEvaluationDocument {
  versao: string;
  projeto: string;
  tipoAvaliacao: 'HUMANA';
  pontuacaoMaximaPorResumo: 8;
  criterios: SummaryCriterionId[];
  avaliacoes: SummaryHumanEvaluation[];
  observacao: string;
}
