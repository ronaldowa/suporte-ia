
import { randomUUID } from 'node:crypto';
import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';

import { CreateTicketDto } from './dto/create-ticket.dto.js';
import { ReviewTicketDto } from './dto/review-ticket.dto.js';
import { CustomerResponseDto } from './dto/customer-response.dto.js';
import { AgentResponseDto } from './dto/agent-response.dto.js';
import { AssignTicketDto } from './dto/assign-ticket.dto.js';

import { InvestigationService } from '../ai/investigation.service.js';
import { HumanReviewService } from './review/human-review.service.js';
import { TicketStateMachineService } from './workflow/ticket-state-machine.service.js';
import { TicketsRepository } from './repositories/tickets.repository.js';
import { RoutingService } from '../routing/routing.service.js';

import type {
  AiAnalysis,
  TicketCategory,
} from '../ai/interfaces/ai-analysis.interface.js';
import type { InvestigationDecision } from '../ai/interfaces/investigation-decision.interface.js';
import type { SupportDepartment } from '../routing/interfaces/routing.interface.js';
import type {
  Ticket,
  TicketAnalysisResult,
} from './interfaces/ticket.interface.js';

const LIMITE_PERGUNTAS_INVESTIGACAO = 3;

@Injectable()
export class TicketsService {
  constructor(
    private readonly investigationService: InvestigationService,
    private readonly routingService: RoutingService,
    private readonly humanReviewService: HumanReviewService,
    private readonly stateMachine: TicketStateMachineService,
    private readonly ticketsRepository: TicketsRepository,
  ) {}

  /**
   * Cria um chamado e inicia sua investigação pela IA.
   */
  async create(
    data: CreateTicketDto,
  ): Promise<TicketAnalysisResult & { mensagem: string }> {
    const ticket: Ticket = {
      id: randomUUID(),
      cliente: data.cliente,
      mensagem: data.mensagem,
      historico: data.historico ?? [],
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

    const resultado: TicketAnalysisResult = {
      ticket,
      analise: this.createEmptyAnalysis(),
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

    const decisao = await this.investigationService.decide(
      data.mensagem,
      ticket.historico,
      0,
      [],
    );

    const mensagem = this.applyInvestigationDecision(
      resultado,
      decisao,
    );

    await this.ticketsRepository.create(resultado);

    return {
      ...resultado,
      mensagem,
    };
  }

  /**
   * Registra a resposta do cliente e continua a investigação.
   */
  async respondToInvestigation(
    id: string,
    data: CustomerResponseDto,
  ): Promise<TicketAnalysisResult & { mensagem: string }> {
    const chamado = await this.findById(id);

    if (
      chamado.ticket.status !== 'AGUARDANDO_RESPOSTA_CLIENTE' ||
      chamado.investigacao.status !== 'EM_ANDAMENTO'
    ) {
      throw new BadRequestException(
        'Este chamado não está aguardando uma resposta do cliente.',
      );
    }

    // Registra a resposta atual na conversa persistida.
    chamado.ticket.mensagens.push({
      id: randomUUID(),
      remetente: 'CLIENTE',
      conteudo: data.resposta,
      dataHora: new Date().toISOString(),
    });

    chamado.ticket.status = this.stateMachine.transition(
      chamado.ticket.status,
      'EM_ANALISE',
    );

    // O histórico contém somente as mensagens anteriores.
    // A resposta atual é enviada separadamente ao motor de investigação.
    const mensagensAnteriores = chamado.ticket.mensagens.slice(0, -1);

    const historico = [
      ...chamado.ticket.historico,
      ...mensagensAnteriores.map(
        (mensagem) => `${mensagem.remetente}: ${mensagem.conteudo}`,
      ),
    ];

    const perguntasAnteriores = mensagensAnteriores
      .filter((mensagem) => mensagem.remetente === 'IA')
      .map((mensagem) => mensagem.conteudo);

    const decisao = await this.investigationService.decide(
      data.resposta,
      historico,
      chamado.investigacao.perguntasRealizadas,
      perguntasAnteriores,
    );

    const mensagem = this.applyInvestigationDecision(
      chamado,
      decisao,
    );

    await this.ticketsRepository.update(chamado);

    return {
      ...chamado,
      mensagem,
    };
  }

  /**
   * Aplica a decisão do motor de investigação ao chamado.
   */
  private applyInvestigationDecision(
    chamado: TicketAnalysisResult,
    decisao: InvestigationDecision,
  ): string {
    if (decisao.decisao === 'PERGUNTAR') {
      chamado.investigacao.perguntasRealizadas += 1;
      chamado.investigacao.informacoesFaltantes =
        decisao.informacoesFaltantes;
      chamado.investigacao.ultimaPergunta = decisao.pergunta;
      chamado.investigacao.status = 'EM_ANDAMENTO';

      chamado.ticket.mensagens.push({
        id: randomUUID(),
        remetente: 'IA',
        conteudo: decisao.pergunta!,
        dataHora: new Date().toISOString(),
      });

      chamado.ticket.status = this.stateMachine.transition(
        chamado.ticket.status,
        'AGUARDANDO_RESPOSTA_CLIENTE',
      );

      chamado.direcionamento = null;
      chamado.revisaoHumana = null;

      return 'O chamado precisa de informações complementares. Aguardando resposta do cliente.';
    }

    if (decisao.decisao === 'CONCLUIR' && decisao.analise) {
      const categoria = decisao.analise.categoria;

      if (categoria !== null) {
        const direcionamento = this.routingService.suggest(categoria);

        if (direcionamento.setor !== 'TRIAGEM_MANUAL') {
          chamado.analise = decisao.analise;
          chamado.direcionamento = direcionamento;
          chamado.investigacao.status = 'CONCLUIDA';
          chamado.investigacao.informacoesFaltantes = [];
          chamado.investigacao.ultimaPergunta = null;
          chamado.revisaoHumana =
            this.humanReviewService.createPending();

          chamado.ticket.status = this.stateMachine.transition(
            chamado.ticket.status,
            'AGUARDANDO_REVISAO_HUMANA',
          );

          return 'Investigação concluída. Recomendação aguardando revisão humana.';
        }
      }
    }

    // Decisões TRIAGEM_MANUAL e conclusões sem categoria válida.
    chamado.analise =
      decisao.decisao === 'CONCLUIR' && decisao.analise
        ? decisao.analise
        : this.createEmptyAnalysis();

    chamado.investigacao.status = 'ENCAMINHADA_TRIAGEM_MANUAL';
    chamado.investigacao.informacoesFaltantes =
      decisao.informacoesFaltantes;
    chamado.investigacao.ultimaPergunta = null;
    chamado.direcionamento = null;
    chamado.revisaoHumana =
      this.humanReviewService.createPending();

    chamado.ticket.status = this.stateMachine.transition(
      chamado.ticket.status,
      'TRIAGEM_MANUAL',
    );

    return 'Chamado encaminhado para triagem manual.';
  }

  /**
   * Cria uma análise neutra enquanto não existe classificação concluída.
   */
  private createEmptyAnalysis(): AiAnalysis {
    return {
      categoria: null,
      confianca: 0,
      justificativa: 'A classificação ainda não foi concluída.',
      resumo: 'Investigação em andamento.',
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
   * Atribui um chamado a um responsável humano.
   */
  async assign(
    id: string,
    data: AssignTicketDto,
  ): Promise<TicketAnalysisResult> {
    const chamado = await this.findById(id);

    chamado.ticket.status = this.stateMachine.transition(
      chamado.ticket.status,
      'ATRIBUIDO',
    );

    chamado.atribuicao = {
      realizada: true,
      responsavel: data.responsavel.trim(),
    };

    await this.ticketsRepository.update(chamado);

    return chamado;
  }

  /**
   * Registra a resposta de um atendente humano no histórico do chamado.
   */
  async addAgentResponse(
    id: string,
    data: AgentResponseDto,
  ): Promise<TicketAnalysisResult> {
    const chamado = await this.findById(id);

    const statusAtual = chamado.ticket.status;
    if (
      statusAtual !== 'ATRIBUIDO' &&
      statusAtual !== 'AGUARDANDO_CLIENTE'
    ) {
      throw new BadRequestException(
        'Este chamado não está em um estado que permita resposta do atendente.',
      );
    }

    if (
      !chamado.atribuicao.realizada ||
      typeof chamado.atribuicao.responsavel !== 'string' ||
      !chamado.atribuicao.responsavel.trim()
    ) {
      throw new BadRequestException(
        'O chamado precisa possuir um responsável atribuído válido para receber resposta do atendente.',
      );
    }

    const mensagemNormalizada = data.mensagem.trim();
    if (!mensagemNormalizada) {
      throw new BadRequestException(
        'A mensagem do atendente não pode estar vazia.',
      );
    }

    chamado.ticket.mensagens.push({
      id: randomUUID(),
      remetente: 'ATENDENTE',
      conteudo: mensagemNormalizada,
      dataHora: new Date().toISOString(),
    });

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
}
