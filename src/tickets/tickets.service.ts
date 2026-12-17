
import { Injectable, Logger } from '@nestjs/common';
import { CreateTicketDto } from './dto/create-ticket.dto.js';
import { AiService } from '../ai/ai.service.js';
import { RoutingService } from '../routing/routing.service.js';
import type {
  AiAnalysis,
  TicketCategory,
} from '../ai/interfaces/ai-analysis.interface.js';

const CONFIANCA_MINIMA = 0.7;

const CATEGORIAS_PERMITIDAS: TicketCategory[] = [
  'ENTREGA',
  'PAGAMENTO',
  'TROCA_DEVOLUCAO',
  'CANCELAMENTO',
  'PRODUTO',
  'OUTROS',
];

@Injectable()
export class TicketsService {
  private readonly logger = new Logger(TicketsService.name);

  constructor(
    private readonly aiService: AiService,
    private readonly routingService: RoutingService,
  ) {}

  async create(data: CreateTicketDto) {
    const historico = data.historico ?? [];

    let analise: AiAnalysis;
    let analiseDisponivel = true;

    try {
      const resposta: unknown = await this.aiService.analyze(
        data.mensagem,
        historico,
      );

      if (!this.isValidAnalysis(resposta)) {
        throw new Error('Resposta da IA inválida.');
      }

      analise = resposta;
    } catch (error: unknown) {
      this.logger.error(
        'Falha na análise do chamado pela IA.',
        error instanceof Error
          ? `${error.name}: ${error.message}`
          : 'Erro desconhecido.',
      );

      analiseDisponivel = false;

      analise = {
        categoria: null,
        confianca: 0,
        justificativa: 'Não foi possível validar a análise da IA.',
        resumo: 'Análise indisponível. Necessária revisão humana.',
      };
    }

    const revisaoHumana =
      !analiseDisponivel ||
      analise.categoria === null ||
      analise.confianca < CONFIANCA_MINIMA;

    const direcionamento =
      !revisaoHumana && analise.categoria !== null
        ? this.routingService.suggest(analise.categoria)
        : null;

    return {
      mensagem: analiseDisponivel
        ? 'Chamado analisado com sucesso.'
        : 'Chamado recebido, mas a análise está indisponível.',
      chamado: {
        cliente: data.cliente,
        mensagem: data.mensagem,
        historico,
      },
      analise,
      direcionamento,
      revisaoHumana,
    };
  }

  private isValidAnalysis(value: unknown): value is AiAnalysis {
    if (
      typeof value !== 'object' ||
      value === null ||
      Array.isArray(value)
    ) {
      return false;
    }

    const analise = value as Record<string, unknown>;

    const categoriaValida =
      analise.categoria === null ||
      (typeof analise.categoria === 'string' &&
        CATEGORIAS_PERMITIDAS.includes(
          analise.categoria as TicketCategory,
        ));

    const confiancaValida =
      typeof analise.confianca === 'number' &&
      Number.isFinite(analise.confianca) &&
      analise.confianca >= 0 &&
      analise.confianca <= 1;

    const justificativaValida =
      typeof analise.justificativa === 'string' &&
      analise.justificativa.trim().length > 0;

    const resumoValido =
      typeof analise.resumo === 'string' &&
      analise.resumo.trim().length > 0;

    return (
      categoriaValida &&
      confiancaValida &&
      justificativaValida &&
      resumoValido
    );
  }
}
