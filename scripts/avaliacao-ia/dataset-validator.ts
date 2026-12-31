import type { TicketCategory } from '../../src/ai/interfaces/ai-analysis.interface.js';
import type { InvestigationDecision } from '../../src/ai/interfaces/investigation-decision.interface.js';
import type { SupportDepartment } from '../../src/routing/interfaces/routing.interface.js';
import type { EvaluationDataset } from './types.js';

export const CATEGORIAS_VALIDAS: ReadonlySet<string> = new Set<TicketCategory>([
  'ENTREGA',
  'PAGAMENTO',
  'TROCA_DEVOLUCAO',
  'CANCELAMENTO',
  'PRODUTO',
  'OUTROS',
]);

export const SETORES_FINAIS_VALIDOS: ReadonlySet<string> = new Set<
  Exclude<SupportDepartment, 'TRIAGEM_MANUAL'>
>([
  'LOGISTICA',
  'FINANCEIRO',
  'POS_VENDA',
  'ATENDIMENTO',
  'SUPORTE_PRODUTOS',
]);

export const SETORES_VALIDOS: ReadonlySet<string> = new Set<SupportDepartment>([
  'LOGISTICA',
  'FINANCEIRO',
  'POS_VENDA',
  'ATENDIMENTO',
  'SUPORTE_PRODUTOS',
  'TRIAGEM_MANUAL',
]);

export const DECISOES_VALIDAS: ReadonlySet<string> = new Set<
  InvestigationDecision['decisao']
>(['CONCLUIR', 'PERGUNTAR', 'TRIAGEM_MANUAL']);

const SETOR_ESPERADO_POR_CATEGORIA: Record<TicketCategory, SupportDepartment> =
  {
    ENTREGA: 'LOGISTICA',
    PAGAMENTO: 'FINANCEIRO',
    TROCA_DEVOLUCAO: 'POS_VENDA',
    CANCELAMENTO: 'ATENDIMENTO',
    PRODUTO: 'SUPORTE_PRODUTOS',
    OUTROS: 'TRIAGEM_MANUAL',
  };

export type DatasetValidationCode =
  | 'DATASET_VAZIO'
  | 'QUANTIDADE_DIVERGENTE'
  | 'ID_INVALIDO'
  | 'ID_DUPLICADO'
  | 'CATEGORIA_CONTEXTO_INVALIDA'
  | 'DECISAO_ESPERADA_INVALIDA'
  | 'CATEGORIA_ESPERADA_INVALIDA'
  | 'SETOR_ESPERADO_INVALIDO'
  | 'INCONSISTENCIA_I01'
  | 'INCONSISTENCIA_I02'
  | 'INCONSISTENCIA_PERGUNTAR'
  | 'PERGUNTA_ESPERADA_INDEVIDA'
  | 'CRITERIOS_RESUMO_INDEVIDO'
  | 'CRITERIOS_RESUMO_AUSENTE';

export interface DatasetValidationIssue {
  casoId: string | null;
  campo: string;
  codigo: DatasetValidationCode;
  mensagem: string;
  tipo: 'ERRO_DE_DADOS';
}

export interface DatasetEligibilitySummary {
  i01Ids: string[];
  i02Ids: string[];
  i02ExcludedIds: string[];
  i05Ids: string[];
}

export interface DatasetValidationResult {
  valid: boolean;
  issues: DatasetValidationIssue[];
  eligibility: DatasetEligibilitySummary;
}

/**
 * Valida estruturalmente e metodologicamente um dataset de avaliação
 * conforme o Protocolo v1.6, separando erros de dados de falhas do modelo.
 */
export function validateDataset(
  dataset: EvaluationDataset,
): DatasetValidationResult {
  const issues: DatasetValidationIssue[] = [];
  const seenIds = new Set<string>();

  const i01Ids: string[] = [];
  const i02Ids: string[] = [];
  const i02ExcludedIds: string[] = [];
  const i05Ids: string[] = [];

  if (!Array.isArray(dataset.casos) || dataset.casos.length === 0) {
    issues.push({
      casoId: null,
      campo: 'casos',
      codigo: 'DATASET_VAZIO',
      mensagem: 'O dataset não contém casos de avaliação.',
      tipo: 'ERRO_DE_DADOS',
    });

    return {
      valid: false,
      issues,
      eligibility: { i01Ids, i02Ids, i02ExcludedIds, i05Ids },
    };
  }

  if (dataset.quantidadeCasos !== dataset.casos.length) {
    issues.push({
      casoId: null,
      campo: 'quantidadeCasos',
      codigo: 'QUANTIDADE_DIVERGENTE',
      mensagem: `quantidadeCasos (${dataset.quantidadeCasos}) diverge de casos.length (${dataset.casos.length}).`,
      tipo: 'ERRO_DE_DADOS',
    });
  }

  for (const caso of dataset.casos) {
    const rawId = typeof caso.id === 'string' ? caso.id.trim() : '';
    let isDuplicateId = false;

    if (!rawId) {
      issues.push({
        casoId: null,
        campo: 'id',
        codigo: 'ID_INVALIDO',
        mensagem: 'Caso encontrado com identificador vazio ou inválido.',
        tipo: 'ERRO_DE_DADOS',
      });
    } else if (seenIds.has(rawId)) {
      isDuplicateId = true;
      issues.push({
        casoId: rawId,
        campo: 'id',
        codigo: 'ID_DUPLICADO',
        mensagem: `Identificador de caso duplicado: "${rawId}".`,
        tipo: 'ERRO_DE_DADOS',
      });
    } else {
      seenIds.add(rawId);
    }

    const casoId = rawId || null;
    const canAddToEligibility = casoId !== null && !isDuplicateId;

    if (!CATEGORIAS_VALIDAS.has(caso.categoriaContexto)) {
      issues.push({
        casoId,
        campo: 'categoriaContexto',
        codigo: 'CATEGORIA_CONTEXTO_INVALIDA',
        mensagem: `categoriaContexto inválida: "${String(caso.categoriaContexto)}".`,
        tipo: 'ERRO_DE_DADOS',
      });
    }

    const decisaoValida = DECISOES_VALIDAS.has(caso.decisaoEsperada);
    if (!decisaoValida) {
      issues.push({
        casoId,
        campo: 'decisaoEsperada',
        codigo: 'DECISAO_ESPERADA_INVALIDA',
        mensagem: `decisaoEsperada inválida: "${String(caso.decisaoEsperada)}".`,
        tipo: 'ERRO_DE_DADOS',
      });
    } else if (canAddToEligibility) {
      i05Ids.push(casoId);
    }

    const categoriaEnumInvalida =
      caso.categoriaEsperada !== null &&
      !CATEGORIAS_VALIDAS.has(caso.categoriaEsperada);
    if (categoriaEnumInvalida) {
      issues.push({
        casoId,
        campo: 'categoriaEsperada',
        codigo: 'CATEGORIA_ESPERADA_INVALIDA',
        mensagem: `categoriaEsperada inválida: "${String(caso.categoriaEsperada)}".`,
        tipo: 'ERRO_DE_DADOS',
      });
    }

    const setorEnumInvalido =
      caso.setorEsperado !== null &&
      !SETORES_VALIDOS.has(caso.setorEsperado);
    if (setorEnumInvalido) {
      issues.push({
        casoId,
        campo: 'setorEsperado',
        codigo: 'SETOR_ESPERADO_INVALIDO',
        mensagem: `setorEsperado inválido: "${String(caso.setorEsperado)}".`,
        tipo: 'ERRO_DE_DADOS',
      });
    }

    if (caso.decisaoEsperada === 'CONCLUIR') {
      const categoriaOk =
        caso.categoriaEsperada !== null && !categoriaEnumInvalida;
      if (caso.categoriaEsperada === null) {
        issues.push({
          casoId,
          campo: 'categoriaEsperada',
          codigo: 'INCONSISTENCIA_I01',
          mensagem: 'Casos CONCLUIR exigem categoriaEsperada pertencente a CATEGORIAS_VALIDAS.',
          tipo: 'ERRO_DE_DADOS',
        });
      } else if (categoriaOk && canAddToEligibility) {
        i01Ids.push(casoId);
      }

      if (caso.setorEsperado === null) {
        issues.push({
          casoId,
          campo: 'setorEsperado',
          codigo: 'INCONSISTENCIA_I02',
          mensagem: 'Casos CONCLUIR exigem setorEsperado válido (setor final ou TRIAGEM_MANUAL).',
          tipo: 'ERRO_DE_DADOS',
        });
      } else if (!setorEnumInvalido) {
        const setorOk =
          !categoriaOk ||
          caso.setorEsperado ===
            SETOR_ESPERADO_POR_CATEGORIA[caso.categoriaEsperada!];

        if (!setorOk) {
          const esperado =
            SETOR_ESPERADO_POR_CATEGORIA[caso.categoriaEsperada!];
          issues.push({
            casoId,
            campo: 'setorEsperado',
            codigo: 'INCONSISTENCIA_I02',
            mensagem: `Mapeamento inconsistente para ${caso.categoriaEsperada}: esperado "${esperado}", recebido "${caso.setorEsperado}".`,
            tipo: 'ERRO_DE_DADOS',
          });
        } else if (SETORES_FINAIS_VALIDOS.has(caso.setorEsperado)) {
          if (canAddToEligibility) {
            i02Ids.push(casoId);
          }
        } else if (canAddToEligibility) {
          i02ExcludedIds.push(casoId);
        }
      }

      if (
        typeof caso.perguntaEsperada === 'string' &&
        caso.perguntaEsperada.trim().length > 0
      ) {
        issues.push({
          casoId,
          campo: 'perguntaEsperada',
          codigo: 'PERGUNTA_ESPERADA_INDEVIDA',
          mensagem: 'Casos CONCLUIR não devem possuir perguntaEsperada preenchida.',
          tipo: 'ERRO_DE_DADOS',
        });
      }

      if (
        !Array.isArray(caso.criteriosResumo) ||
        caso.criteriosResumo.length === 0
      ) {
        issues.push({
          casoId,
          campo: 'criteriosResumo',
          codigo: 'CRITERIOS_RESUMO_AUSENTE',
          mensagem: 'Casos CONCLUIR devem possuir ao menos um item em criteriosResumo.',
          tipo: 'ERRO_DE_DADOS',
        });
      }
    } else if (decisaoValida) {
      if (caso.categoriaEsperada !== null && !categoriaEnumInvalida) {
        issues.push({
          casoId,
          campo: 'categoriaEsperada',
          codigo: 'INCONSISTENCIA_I01',
          mensagem: `Casos ${caso.decisaoEsperada} devem possuir categoriaEsperada igual a null.`,
          tipo: 'ERRO_DE_DADOS',
        });
      }

      if (caso.setorEsperado !== null && !setorEnumInvalido) {
        issues.push({
          casoId,
          campo: 'setorEsperado',
          codigo: 'INCONSISTENCIA_I02',
          mensagem: `Casos ${caso.decisaoEsperada} devem possuir setorEsperado igual a null.`,
          tipo: 'ERRO_DE_DADOS',
        });
      } else if (caso.setorEsperado === null && canAddToEligibility) {
        i02ExcludedIds.push(casoId);
      }

      if (
        Array.isArray(caso.criteriosResumo) &&
        caso.criteriosResumo.length > 0
      ) {
        issues.push({
          casoId,
          campo: 'criteriosResumo',
          codigo: 'CRITERIOS_RESUMO_INDEVIDO',
          mensagem: `Casos ${caso.decisaoEsperada} devem possuir criteriosResumo vazio ([]).`,
          tipo: 'ERRO_DE_DADOS',
        });
      }

      if (caso.decisaoEsperada === 'PERGUNTAR') {
        if (caso.entrada?.perguntasRealizadas >= 3) {
          issues.push({
            casoId,
            campo: 'entrada.perguntasRealizadas',
            codigo: 'INCONSISTENCIA_PERGUNTAR',
            mensagem: 'Casos PERGUNTAR não podem ter perguntasRealizadas >= 3 (limite atingido).',
            tipo: 'ERRO_DE_DADOS',
          });
        }

        const perguntaOk =
          typeof caso.perguntaEsperada === 'string' &&
          caso.perguntaEsperada.trim().length > 0;
        const faltantesOk =
          Array.isArray(caso.informacoesFaltantes) &&
          caso.informacoesFaltantes.length > 0 &&
          caso.informacoesFaltantes.every(
            (item) => typeof item === 'string' && item.trim().length > 0,
          );

        if (!perguntaOk || !faltantesOk) {
          issues.push({
            casoId,
            campo: !perguntaOk ? 'perguntaEsperada' : 'informacoesFaltantes',
            codigo: 'INCONSISTENCIA_PERGUNTAR',
            mensagem: 'Casos PERGUNTAR exigem perguntaEsperada e informacoesFaltantes não vazios.',
            tipo: 'ERRO_DE_DADOS',
          });
        }
      } else if (
        typeof caso.perguntaEsperada === 'string' &&
        caso.perguntaEsperada.trim().length > 0
      ) {
        issues.push({
          casoId,
          campo: 'perguntaEsperada',
          codigo: 'PERGUNTA_ESPERADA_INDEVIDA',
          mensagem: 'Casos TRIAGEM_MANUAL não devem possuir perguntaEsperada preenchida.',
          tipo: 'ERRO_DE_DADOS',
        });
      }
    }
  }

  return {
    valid: issues.length === 0,
    issues,
    eligibility: {
      i01Ids,
      i02Ids,
      i02ExcludedIds,
      i05Ids,
    },
  };
}
