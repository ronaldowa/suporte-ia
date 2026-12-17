import { z } from 'zod';

export const AiAnalysisSchema = z
  .object({
    categoria: z
      .enum([
        'ENTREGA',
        'PAGAMENTO',
        'TROCA_DEVOLUCAO',
        'CANCELAMENTO',
        'PRODUTO',
        'OUTROS',
      ])
      .nullable(),

    confianca: z.number().min(0).max(1),

    justificativa: z.string().trim().min(1),

    resumo: z.string().trim().min(1),
  })
  .strict();