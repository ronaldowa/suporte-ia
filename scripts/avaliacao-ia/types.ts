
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

export type I03SummaryStatus =
  | 'PRESENTE'
  | 'PENDENTE_AVALIACAO_HUMANA'
  | 'NAO_APLICAVEL_CONTRATO'
  | 'AUSENTE_INDEVIDO'
  | 'NAO_AVALIADO_FALHA_TECNICA';

export type MeasuredMetric = number | 'não mensurado';

export interface I03MetricsSummary {
  statusCounts: Record<I03SummaryStatus, number>;
  totalAvaliadosHumanos: number;
  totalElegiveisResumo: number;
  mediaQualidade: MeasuredMetric;
  aproveitamentoPercentual: MeasuredMetric;
  taxaFalhaGeracaoPercentual: MeasuredMetric;
}

export interface ExecutionMetadata {
  execucaoId: string;
  projeto: string;
  tipoExecucao: 'REAL' | 'MOCK';
  modelo: string;
  versaoCodigo: string;
  versaoProtocolo: string;
  versaoDataset: string;
  datasetSha256: string;
  executadoEm: string;
  ambiente: string;
  totalFalhasExecucao: number;
  taxaFalhaExecucao: MeasuredMetric;
  totalViolacoesContrato: number;
  taxaViolacaoContrato: MeasuredMetric;
  totalFalhasTecnicas?: number;
  taxaFalhaTecnica?: MeasuredMetric;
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
  erroExecucao?: string;
  erroContrato?: string;
  statusResumo?: I03SummaryStatus;
}

export interface EvaluationResult {
  observacoes: EvaluationObservation[];
  totalCasos: number;

  totalDecisoesValidas: number;
  totalDecisoesElegiveis?: number;
  decisoesCorretas: number;

  totalClassificacoesValidas: number;
  classificacoesCorretas: number;

  totalEncaminhamentosValidos: number;
  encaminhamentosCorretos: number;
  totalCasosExcluidosEncaminhamento: number;

  totalFalhasExecucao?: number;
  taxaFalhaExecucao?: MeasuredMetric;
  totalViolacoesContrato?: number;
  taxaViolacaoContrato?: MeasuredMetric;
  totalFalhasTecnicas?: number;
  taxaFalhaTecnica?: MeasuredMetric;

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
  resumoAvaliado: string | null;
  pontuacoes: SummaryScores | null;
  pontuacaoTotal: number | null;
  observacoes?: string;
  statusResumo?: I03SummaryStatus;
}

export interface SummaryEvaluationDocument {
  versao: string;
  projeto: string;
  tipoAvaliacao: 'HUMANA';
  pontuacaoMaximaPorResumo: 8;
  criterios: SummaryCriterionId[];
  avaliacoes: SummaryHumanEvaluation[];
  observacao: string;
  versaoProtocolo?: string;
  versaoDataset?: string;
  execucaoId?: string;
}
