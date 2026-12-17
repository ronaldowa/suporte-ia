
import { Inject, Injectable } from '@nestjs/common';
import { AI_MODEL } from './ai.provider.js';
import { AiAnalysisSchema } from './schemas/ai-analysis.schema.js';
import type { AiAnalysis } from './interfaces/ai-analysis.interface.js';

@Injectable()
export class AiService {
  private readonly structuredModel;

  constructor(
    @Inject(AI_MODEL)
    private readonly model: import('@langchain/openai').ChatOpenAI,
  ) {
    this.structuredModel = this.model.withStructuredOutput(
      AiAnalysisSchema,
      {
        name: 'ai_ticket_analysis',
        strict: true,
      },
    );
  }

  async analyze(
    mensagem: string,
    historico: string[],
  ): Promise<AiAnalysis> {
    const resposta = await this.structuredModel.invoke([
      {
        role: 'system',
        content: `
Você é um assistente de triagem de chamados de uma loja virtual.

Analise a mensagem atual e o histórico do cliente.

Classifique o chamado em uma destas categorias:
- ENTREGA
- PAGAMENTO
- TROCA_DEVOLUCAO
- CANCELAMENTO
- PRODUTO
- OUTROS

Regras:
1. Não invente informações.
2. Considere o histórico e a mensagem atual.
3. Gere um resumo objetivo.
4. Explique brevemente a classificação.
5. A confiança deve estar entre 0 e 1.
6. Se não houver informações suficientes, use categoria null e confiança baixa.
7. Não execute ações nem prometa soluções ao cliente.
        `.trim(),
      },
      {
        role: 'user',
        content: `
Mensagem atual:
${mensagem}

Histórico:
${historico.length > 0 ? historico.join('\n') : 'Sem histórico anterior.'}
        `.trim(),
      },
    ]);

    return AiAnalysisSchema.parse(resposta);
  }
}
