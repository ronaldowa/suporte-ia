
import { z } from 'zod';

import { AiAnalysisSchema } from './ai-analysis.schema.js';

export const InvestigationDecisionSchema = z
  .object({
    decisao: z.enum([
      'CONCLUIR',
      'PERGUNTAR',
      'TRIAGEM_MANUAL',
    ]),

    analise: AiAnalysisSchema.nullable(),

    pergunta: z.string().trim().min(1).nullable(),

    informacoesFaltantes: z.array(
      z.string().trim().min(1),
    ),

    motivoTriagem: z.string().trim().min(1).nullable(),
  })
  .strict()
  .superRefine((dados, contexto) => {
    if (dados.decisao === 'CONCLUIR') {
      if (dados.analise === null) {
        contexto.addIssue({
          code: 'custom',
          path: ['analise'],
          message: 'A análise é obrigatória para concluir.',
        });
      }

      if (dados.pergunta !== null) {
        contexto.addIssue({
          code: 'custom',
          path: ['pergunta'],
          message: 'Uma conclusão não pode conter pergunta.',
        });
      }

      if (dados.motivoTriagem !== null) {
        contexto.addIssue({
          code: 'custom',
          path: ['motivoTriagem'],
          message: 'Uma conclusão não pode conter motivo de triagem.',
        });
      }
    }

    if (dados.decisao === 'PERGUNTAR') {
      if (dados.pergunta === null) {
        contexto.addIssue({
          code: 'custom',
          path: ['pergunta'],
          message: 'A pergunta é obrigatória.',
        });
      }

      if (dados.analise !== null) {
        contexto.addIssue({
          code: 'custom',
          path: ['analise'],
          message: 'Uma pergunta não pode conter análise final.',
        });
      }

      if (dados.motivoTriagem !== null) {
        contexto.addIssue({
          code: 'custom',
          path: ['motivoTriagem'],
          message: 'Uma pergunta não pode conter motivo de triagem.',
        });
      }
    }

    if (dados.decisao === 'TRIAGEM_MANUAL') {
      if (dados.motivoTriagem === null) {
        contexto.addIssue({
          code: 'custom',
          path: ['motivoTriagem'],
          message: 'O motivo da triagem manual é obrigatório.',
        });
      }

      if (dados.analise !== null || dados.pergunta !== null) {
        contexto.addIssue({
          code: 'custom',
          path: ['analise'],
          message: 'A triagem manual não pode conter análise final ou pergunta.',
        });
      }
    }
  });

export type InvestigationDecisionSchemaType = z.infer<
  typeof InvestigationDecisionSchema
>;
