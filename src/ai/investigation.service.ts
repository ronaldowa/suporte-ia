
import { Inject, Injectable, Logger } from '@nestjs/common';
import type { ChatOpenAI } from '@langchain/openai';

import type { InvestigationDecision } from './interfaces/investigation-decision.interface.js';
import { AI_MODEL } from './ai.provider.js';
import {
  MOTIVO_FALLBACK_CATEGORIA_INVALIDA,
  MOTIVO_FALLBACK_ERRO_EXECUCAO,
  MOTIVO_TRIAGEM_CONTAGEM_INVALIDA,
  MOTIVO_TRIAGEM_LIMITE_PERGUNTAS,
  MOTIVO_TRIAGEM_PERGUNTA_REPETIDA,
} from './constants/investigation-fallback.constants.js';
import { InvestigationDecisionSchema } from './schemas/investigation-decision.schema.js';

@Injectable()
export class InvestigationService {
  private readonly logger = new Logger(InvestigationService.name);
  private readonly structuredModel;

  constructor(
    @Inject(AI_MODEL)
    private readonly model: ChatOpenAI,
  ) {
    this.structuredModel = this.model.withStructuredOutput(
      InvestigationDecisionSchema,
      {
        name: 'ai_ticket_investigation_decision',
        strict: true,
      },
    );
  }

  async decide(
    mensagem: string,
    historico: string[],
    perguntasRealizadas: number,
    perguntasAnteriores: string[],
  ): Promise<InvestigationDecision> {
    if (
      !Number.isInteger(perguntasRealizadas) ||
      perguntasRealizadas < 0 ||
      perguntasRealizadas > 3
    ) {
      return this.toManualTriage(MOTIVO_TRIAGEM_CONTAGEM_INVALIDA);
    }

    try {
      const resposta = await this.structuredModel.invoke([
        {
          role: 'system',
          content: `
Você é um agente de investigação de chamados de uma loja virtual.

Sua função é investigar o problema antes de recomendar uma classificação.

Você deve retornar exatamente uma destas decisões:

1. CONCLUIR:
   - Use quando houver informações suficientes.
   - Forneça a análise final com categoria, confiança,
     justificativa e resumo.
   - A categoria não pode ser nula.

2. PERGUNTAR:
   - Use somente quando faltar informação essencial.
   - Faça apenas uma pergunta objetiva por vez.
   - Informe quais dados ainda estão faltando.
   - Nunca repita perguntas anteriores.

3. TRIAGEM_MANUAL:
   - Use quando não conseguir avançar com segurança.
   - Informe o motivo do encaminhamento.

Categorias permitidas:
- ENTREGA
- PAGAMENTO
- TROCA_DEVOLUCAO
- CANCELAMENTO
- PRODUTO
- OUTROS

Regras obrigatórias:
- Nunca invente informações.
- Considere toda a conversa, não apenas a última mensagem.
- Não prometa soluções ao cliente.
- Não execute ações no pedido ou na conta.
- Não solicite dados sensíveis desnecessários.
- Não faça mais de uma pergunta por decisão.
- Se não houver informação suficiente para classificar,
  pergunte ou encaminhe para triagem manual.
- Se já foram realizadas três perguntas, não faça outra.
  Nesse caso, conclua se houver informação suficiente;
  caso contrário, encaminhe para triagem manual.
- A classificação final ainda dependerá de revisão humana.
          `.trim(),
        },
        {
          role: 'user',
          content: `
Mensagem atual:
${mensagem}

Histórico cronológico:
${historico.length > 0 ? historico.join('\n') : 'Sem histórico anterior.'}

Perguntas complementares já realizadas:
${perguntasAnteriores.length > 0
  ? perguntasAnteriores.join('\n')
  : 'Nenhuma pergunta anterior.'}

Quantidade de perguntas realizadas: ${perguntasRealizadas}
Limite máximo: 3

Decida se deve concluir, perguntar ou encaminhar para triagem manual.
          `.trim(),
        },
      ]);

      const decisao = InvestigationDecisionSchema.parse(resposta);

      if (
        decisao.decisao === 'CONCLUIR' &&
        decisao.analise?.categoria === null
      ) {
        return this.toManualTriage(MOTIVO_FALLBACK_CATEGORIA_INVALIDA);
      }

      if (decisao.decisao === 'PERGUNTAR') {
        if (perguntasRealizadas >= 3) {
          return this.toManualTriage(
            MOTIVO_TRIAGEM_LIMITE_PERGUNTAS,
            decisao.informacoesFaltantes,
          );
        }

        if (
          this.isRepeatedQuestion(
            decisao.pergunta!,
            perguntasAnteriores,
          )
        ) {
          return this.toManualTriage(
            MOTIVO_TRIAGEM_PERGUNTA_REPETIDA,
            decisao.informacoesFaltantes,
          );
        }
      }

      return decisao;
    } catch (error) {
      this.logger.error(
        'Falha durante a decisão de investigação pela IA.',
        error instanceof Error ? error.stack : String(error),
      );

      return this.toManualTriage(MOTIVO_FALLBACK_ERRO_EXECUCAO);
    }
  }

  private isRepeatedQuestion(
    pergunta: string,
    perguntasAnteriores: string[],
  ): boolean {
    const normalize = (value: string): string =>
      value
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '')
        .toLowerCase()
        .replace(/[^\p{L}\p{N}\s]/gu, '')
        .replace(/\s+/g, ' ')
        .trim();

    const perguntaNormalizada = normalize(pergunta);

    return perguntasAnteriores.some(
      (anterior) => normalize(anterior) === perguntaNormalizada,
    );
  }

  private toManualTriage(
    motivoTriagem: string,
    informacoesFaltantes: string[] = [],
  ): InvestigationDecision {
    return {
      decisao: 'TRIAGEM_MANUAL',
      analise: null,
      pergunta: null,
      informacoesFaltantes,
      motivoTriagem,
    };
  }
}
