
import { randomUUID } from 'node:crypto';
import {
  BadRequestException,
  Injectable,
  Logger,
  NotFoundException,
} from '@nestjs/common';

import { CreateTicketDto } from './dto/create-ticket.dto.js';
import { ReviewTicketDto } from './dto/review-ticket.dto.js';
import { AiService } from '../ai/ai.service.js';
import { HumanReviewService } from './review/human-review.service.js';
import { TicketStateMachineService } from './workflow/ticket-state-machine.service.js';
import { TicketsRepository } from './repositories/tickets.repository.js';

import type {
  AiAnalysis,
  TicketCategory,
} from '../ai/interfaces/ai-analysis.interface.js';
import type { SupportDepartment } from '../routing/interfaces/routing.interface.js';
import type {
  Ticket,
  TicketAnalysisResult,
} from './interfaces/ticket.interface.js';

const CATEGORIAS_PERMITIDAS: TicketCategory[] = [
  'ENTREGA',
  'PAGAMENTO',
  'TROCA_DEVOLUCAO',
  'CANCELAMENTO',
  'PRODUTO',
  'OUTROS',
];

const LIMITE_PERGUNTAS_INVESTIGACAO = 3;

@Injectable()
export class TicketsService {
  private readonly logger = new Logger(TicketsService.name);

  constructor(
    private readonly aiService: AiService,
    private readonly humanReviewService: HumanReviewService,
    private readonly stateMachine: TicketStateMachineService,
    private readonly ticketsRepository: TicketsRepository,
  ) {}

  /**
   * Cria um chamado e inicia o processo de investigação.
   *
   * A análise atual é preliminar.
   * A investigação permanece aberta até a implementação
   * do fluxo conversacional da IA.
   */
  async create(
    data: CreateTicketDto,
  ): Promise<TicketAnalysisResult & { mensagem: string }> {
    const historico = data.historico ?? [];

    const ticket: Ticket = {
      id: randomUUID(),
      cliente: data.cliente,
      mensagem: data.mensagem,
      historico,
      mensagens: [
        {
          id: randomUUID(),
          remetente: 'CLIENTE',
          conteudo: data.mensagem,
          dataHora: new Date().toISOString(),
        },
      ],
      status: 'RECEBIDO',
    };

    ticket.status = this.stateMachine.transition(
      ticket.status,
      'EM_ANALISE',
    );

    let analise: AiAnalysis;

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
        'Falha na análise preliminar do chamado pela IA.',
        error instanceof Error
          ? `${error.name}: ${error.message}`
          : 'Erro desconhecido.',
      );

      analise = {
        categoria: null,
        confianca: 0,
        justificativa: 'Não foi possível validar a análise preliminar da IA.',
        resumo: 'A investigação precisa continuar.',
      };
    }

    const resultado: TicketAnalysisResult = {
      ticket,
      analise,
      investigacao: {
        status: 'EM_ANDAMENTO',
        perguntasRealizadas: 0,
        limitePerguntas: LIMITE_PERGUNTAS_INVESTIGACAO,
        informacoesFaltantes: [],
        ultimaPergunta: null,
      },
      direcionamento: null,
      revisaoHumana: null,
      atribuicao: {
        realizada: false,
        responsavel: null,
      },
    };

    await this.ticketsRepository.create(resultado);

    return {
      ...resultado,
      mensagem: 'Chamado recebido. Investigação em andamento.',
    };
  }

  /**
   * Registra a decisão do atendente sobre a análise do chamado.
   */
  async review(
    id: string,
    data: ReviewTicketDto,
  ): Promise<TicketAnalysisResult> {
    const chamado = await this.findById(id);

    if (chamado.investigacao.status === 'EM_ANDAMENTO') {
      throw new BadRequestException(
        'A revisão humana não está disponível enquanto a investigação estiver em andamento.',
      );
    }

    if (chamado.revisaoHumana === null) {
      throw new BadRequestException(
        'Este chamado ainda não possui uma revisão humana disponível.',
      );
    }

    if (chamado.revisaoHumana.status !== 'PENDENTE') {
      throw new BadRequestException(
        'Esta revisão humana já foi concluída.',
      );
    }

    const statusAtual = chamado.ticket.status;

    let categoriaFinal: TicketCategory;
    let setorFinal: SupportDepartment;
    let statusDestino: TicketAnalysisResult['ticket']['status'];

    if (data.decisao === 'APROVAR') {
      if (statusAtual !== 'AGUARDANDO_REVISAO_HUMANA') {
        throw new BadRequestException(
          'Este chamado não possui uma recomendação disponível para aprovação.',
        );
      }

      if (
        chamado.analise.categoria === null ||
        chamado.direcionamento === null
      ) {
        throw new BadRequestException(
          'Não existe recomendação válida da IA para aprovar. Utilize a classificação manual.',
        );
      }

      categoriaFinal = chamado.analise.categoria;
      setorFinal = chamado.direcionamento.setor;
      statusDestino = 'APROVADO';
    } else if (data.decisao === 'CORRIGIR') {
      if (statusAtual !== 'AGUARDANDO_REVISAO_HUMANA') {
        throw new BadRequestException(
          'A correção exige um chamado aguardando revisão humana.',
        );
      }

      if (!data.categoria || !data.setor) {
        throw new BadRequestException(
          'Categoria e setor são obrigatórios para corrigir a classificação.',
        );
      }

      if (data.setor === 'TRIAGEM_MANUAL') {
        throw new BadRequestException(
          'TRIAGEM_MANUAL não pode ser utilizada como setor final.',
        );
      }

      categoriaFinal = data.categoria;
      setorFinal = data.setor;
      statusDestino = 'CORRIGIDO';
    } else if (data.decisao === 'CLASSIFICAR_MANUALMENTE') {
      if (statusAtual !== 'TRIAGEM_MANUAL') {
        throw new BadRequestException(
          'A classificação manual exige um chamado encaminhado para triagem manual.',
        );
      }

      if (!data.categoria || !data.setor) {
        throw new BadRequestException(
          'Categoria e setor são obrigatórios para a classificação manual.',
        );
      }

      if (data.setor === 'TRIAGEM_MANUAL') {
        throw new BadRequestException(
          'TRIAGEM_MANUAL não pode ser utilizada como setor final.',
        );
      }

      categoriaFinal = data.categoria;
      setorFinal = data.setor;
      statusDestino = 'CLASSIFICADO_MANUALMENTE';
    } else {
      throw new BadRequestException(
        'Decisão de revisão humana inválida.',
      );
    }

    const revisaoHumana = this.humanReviewService.decide(
      chamado.revisaoHumana,
      data.decisao,
      data.responsavel,
      categoriaFinal,
      setorFinal,
    );

    const direcionamentoFinal =
      data.decisao === 'APROVAR'
        ? chamado.direcionamento
        : {
            setor: setorFinal,
            justificativa: `Direcionamento definido pelo responsável pela revisão: ${data.responsavel.trim()}.`,
          };

    chamado.ticket.status = this.stateMachine.transition(
      statusAtual,
      statusDestino,
    );

    chamado.revisaoHumana = revisaoHumana;
    chamado.direcionamento = direcionamentoFinal;

    await this.ticketsRepository.update(chamado);

    return chamado;
  }

  /**
   * Retorna todos os chamados persistidos.
   */
  async findAll(): Promise<TicketAnalysisResult[]> {
    return this.ticketsRepository.findAll();
  }

  /**
   * Busca um chamado pelo identificador.
   */
  async findById(id: string): Promise<TicketAnalysisResult> {
    const chamado = await this.ticketsRepository.findById(id);

    if (!chamado) {
      throw new NotFoundException('Chamado não encontrado.');
    }

    return chamado;
  }

  /**
   * Valida a estrutura da análise preliminar recebida da IA.
   */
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
