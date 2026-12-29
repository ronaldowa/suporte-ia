import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { TicketAnalysisResult } from '../tickets/interfaces/ticket.interface.js';
import type { TicketsService } from '../tickets/tickets.service.js';
import type { TelegramApiClient } from './telegram-api.client.js';
import type { TelegramUpdate } from './interfaces/telegram.interface.js';
import { TelegramSessionService } from './telegram-session.service.js';
import { TelegramService } from './telegram.service.js';

function makeTicketResult(
  id: string,
  status: TicketAnalysisResult['ticket']['status'],
  ultimaPergunta: string | null = null,
): TicketAnalysisResult & { mensagem: string } {
  return {
    ticket: {
      id,
      cliente: 'Alice (telegram:1)',
      mensagem: 'Meu pedido atrasou',
      historico: [],
      mensagens: [],
      status,
    },
    analise: {
      categoria: null,
      confianca: 0,
      justificativa: '',
      resumo: '',
    },
    investigacao: {
      status: status === 'AGUARDANDO_RESPOSTA_CLIENTE' ? 'EM_ANDAMENTO' : 'CONCLUIDA',
      perguntasRealizadas: status === 'AGUARDANDO_RESPOSTA_CLIENTE' ? 1 : 2,
      limitePerguntas: 3,
      informacoesFaltantes: [],
      ultimaPergunta,
    },
    direcionamento: null,
    revisaoHumana:
      status === 'AGUARDANDO_REVISAO_HUMANA' || status === 'TRIAGEM_MANUAL'
        ? {
            obrigatoria: true,
            status: 'PENDENTE',
            decisao: null,
            responsavel: null,
            dataDecisao: null,
            categoriaFinal: null,
            setorFinal: null,
          }
        : null,
    atribuicao: {
      realizada: false,
      responsavel: null,
    },
    mensagem: 'Status do chamado.',
  };
}

function makeUpdate(
  updateId: number,
  userId: number,
  text: string,
  chatType: 'private' | 'group' = 'private',
): TelegramUpdate {
  return {
    update_id: updateId,
    message: {
      message_id: updateId,
      date: 1700000000,
      chat: { id: userId + 1000, type: chatType },
      from: { id: userId, first_name: 'Alice' },
      text,
    },
  };
}

describe('TelegramService', () => {
  let apiClient: { sendMessage: ReturnType<typeof vi.fn> };
  let sessionService: TelegramSessionService;
  let ticketsService: {
    create: ReturnType<typeof vi.fn>;
    findById: ReturnType<typeof vi.fn>;
    respondToInvestigation: ReturnType<typeof vi.fn>;
  };
  let service: TelegramService;

  beforeEach(() => {
    apiClient = {
      sendMessage: vi.fn().mockResolvedValue({}),
    };
    sessionService = new TelegramSessionService();
    ticketsService = {
      create: vi.fn(),
      findById: vi.fn(),
      respondToInvestigation: vi.fn(),
    };
    service = new TelegramService(
      apiClient as unknown as TelegramApiClient,
      sessionService,
      ticketsService as unknown as TicketsService,
    );
  });

  it('deve responder ao /start sem criar chamado', async () => {
    await service.handleUpdate(makeUpdate(1, 10, '/start'));

    expect(ticketsService.create).not.toHaveBeenCalled();
    expect(apiClient.sendMessage).toHaveBeenCalledWith({
      chat_id: 1010,
      text: expect.stringContaining('Suporte IA'),
    });
  });

  it('deve ignorar conversas que não sejam privadas', async () => {
    await service.handleUpdate(makeUpdate(2, 10, 'oi', 'group'));

    expect(ticketsService.create).not.toHaveBeenCalled();
    expect(apiClient.sendMessage).not.toHaveBeenCalled();
  });

  it('deve criar chamado na primeira mensagem e enviar pergunta da IA', async () => {
    ticketsService.create.mockResolvedValueOnce(
      makeTicketResult('t-1', 'AGUARDANDO_RESPOSTA_CLIENTE', 'Qual o número do pedido?'),
    );

    await service.handleUpdate(makeUpdate(3, 10, 'Meu pedido atrasou'));

    expect(ticketsService.create).toHaveBeenCalledWith({
      cliente: 'Alice (telegram:10)',
      mensagem: 'Meu pedido atrasou',
    });
    expect(sessionService.getActiveTicketId(10)).toBe('t-1');
    expect(apiClient.sendMessage).toHaveBeenCalledWith({
      chat_id: 1010,
      text: 'Qual o número do pedido?',
    });
  });

  it('deve continuar investigação quando chamado estiver aguardando resposta', async () => {
    sessionService.setActiveTicket(10, 1010, 't-1');
    ticketsService.findById.mockResolvedValueOnce(
      makeTicketResult('t-1', 'AGUARDANDO_RESPOSTA_CLIENTE', 'Qual o número do pedido?'),
    );
    ticketsService.respondToInvestigation.mockResolvedValueOnce(
      makeTicketResult('t-1', 'AGUARDANDO_REVISAO_HUMANA'),
    );

    await service.handleUpdate(makeUpdate(4, 10, 'Pedido #123'));

    expect(ticketsService.respondToInvestigation).toHaveBeenCalledWith('t-1', {
      resposta: 'Pedido #123',
    });
    expect(apiClient.sendMessage).toHaveBeenCalledWith({
      chat_id: 1010,
      text: expect.stringContaining('aguardando revisão humana'),
    });
  });

  it('deve informar revisão humana obrigatória sem expor recomendação como decisão final', async () => {
    sessionService.setActiveTicket(10, 1010, 't-1');
    ticketsService.findById.mockResolvedValueOnce(
      makeTicketResult('t-1', 'AGUARDANDO_REVISAO_HUMANA'),
    );

    await service.handleUpdate(makeUpdate(5, 10, 'Alguma novidade?'));

    expect(ticketsService.create).not.toHaveBeenCalled();
    expect(ticketsService.respondToInvestigation).not.toHaveBeenCalled();
    expect(apiClient.sendMessage).toHaveBeenCalledWith({
      chat_id: 1010,
      text: expect.stringContaining('aguardando revisão humana'),
    });
  });

  it('deve criar novo chamado quando o chamado anterior estiver encerrado', async () => {
    sessionService.setActiveTicket(10, 1010, 't-old');
    ticketsService.findById.mockResolvedValueOnce(makeTicketResult('t-old', 'CONCLUIDO'));
    ticketsService.create.mockResolvedValueOnce(
      makeTicketResult('t-new', 'AGUARDANDO_RESPOSTA_CLIENTE', 'Pode detalhar?'),
    );

    await service.handleUpdate(makeUpdate(6, 10, 'Tenho outro problema'));

    expect(ticketsService.create).toHaveBeenCalledTimes(1);
    expect(sessionService.getActiveTicketId(10)).toBe('t-new');
  });

  it('deve ignorar update_id duplicado', async () => {
    ticketsService.create.mockResolvedValueOnce(
      makeTicketResult('t-1', 'AGUARDANDO_RESPOSTA_CLIENTE', 'Qual o número?'),
    );

    const update = makeUpdate(7, 10, 'Ajuda');
    await service.handleUpdate(update);
    await service.handleUpdate(update);

    expect(ticketsService.create).toHaveBeenCalledTimes(1);
  });

  it('deve isolar sessões entre dois usuários distintos', async () => {
    ticketsService.create
      .mockResolvedValueOnce(makeTicketResult('t-user1', 'AGUARDANDO_RESPOSTA_CLIENTE', 'Pergunta 1'))
      .mockResolvedValueOnce(makeTicketResult('t-user2', 'AGUARDANDO_RESPOSTA_CLIENTE', 'Pergunta 2'));

    await service.handleUpdate(makeUpdate(8, 10, 'Problema A'));
    await service.handleUpdate(makeUpdate(9, 20, 'Problema B'));

    expect(sessionService.getActiveTicketId(10)).toBe('t-user1');
    expect(sessionService.getActiveTicketId(20)).toBe('t-user2');
  });

  it('não deve marcar update como processado quando ticketsService.create falhar', async () => {
    ticketsService.create.mockRejectedValueOnce(new Error('erro de criação'));

    await expect(service.handleUpdate(makeUpdate(10, 10, 'Ajuda'))).rejects.toThrow(
      'erro de criação',
    );
    expect(sessionService.isUpdateProcessed(10)).toBe(false);
  });

  it('não deve criar chamado duplicado ao reprocessar update após falha em sendMessage', async () => {
    ticketsService.create.mockResolvedValueOnce(
      makeTicketResult('t-idem', 'AGUARDANDO_RESPOSTA_CLIENTE', 'Qual o número do pedido?'),
    );
    apiClient.sendMessage
      .mockRejectedValueOnce(new Error('timeout de rede'))
      .mockResolvedValueOnce({});

    const update = makeUpdate(11, 10, 'Meu pedido atrasou');

    await expect(service.handleUpdate(update)).rejects.toThrow('timeout de rede');
    expect(sessionService.isUpdateProcessed(11)).toBe(false);
    expect(sessionService.getActiveTicketId(10)).toBe('t-idem');

    await service.handleUpdate(update);

    expect(ticketsService.create).toHaveBeenCalledTimes(1);
    expect(apiClient.sendMessage).toHaveBeenCalledTimes(2);
    expect(sessionService.isUpdateProcessed(11)).toBe(true);
  });

  it('não deve marcar update como processado quando respondToInvestigation falhar', async () => {
    sessionService.setActiveTicket(10, 1010, 't-1');
    ticketsService.findById.mockResolvedValueOnce(
      makeTicketResult('t-1', 'AGUARDANDO_RESPOSTA_CLIENTE', 'Qual o número?'),
    );
    ticketsService.respondToInvestigation.mockRejectedValueOnce(
      new Error('falha na investigação'),
    );

    await expect(service.handleUpdate(makeUpdate(12, 10, '123'))).rejects.toThrow(
      'falha na investigação',
    );
    expect(sessionService.isUpdateProcessed(12)).toBe(false);
  });

  it('deve reenviar resposta de /start sem duplicar processamento após falha de envio', async () => {
    apiClient.sendMessage
      .mockRejectedValueOnce(new Error('falha envio'))
      .mockResolvedValueOnce({});

    const update = makeUpdate(13, 10, '/start');
    await expect(service.handleUpdate(update)).rejects.toThrow('falha envio');
    expect(sessionService.isUpdateProcessed(13)).toBe(false);

    await service.handleUpdate(update);
    expect(ticketsService.create).not.toHaveBeenCalled();
    expect(apiClient.sendMessage).toHaveBeenCalledTimes(2);
    expect(sessionService.isUpdateProcessed(13)).toBe(true);
  });

  it('deve reenviar resposta de revisão humana sem consultar ticketsService novamente', async () => {
    sessionService.setActiveTicket(10, 1010, 't-rev');
    ticketsService.findById.mockResolvedValueOnce(
      makeTicketResult('t-rev', 'AGUARDANDO_REVISAO_HUMANA'),
    );
    apiClient.sendMessage
      .mockRejectedValueOnce(new Error('falha envio'))
      .mockResolvedValueOnce({});

    const update = makeUpdate(14, 10, 'Alguma novidade?');
    await expect(service.handleUpdate(update)).rejects.toThrow('falha envio');

    await service.handleUpdate(update);
    expect(ticketsService.findById).toHaveBeenCalledTimes(1);
    expect(apiClient.sendMessage).toHaveBeenCalledTimes(2);
    expect(sessionService.isUpdateProcessed(14)).toBe(true);
  });

  it('deve reenviar resposta de triagem manual sem consultar ticketsService novamente', async () => {
    sessionService.setActiveTicket(10, 1010, 't-tri');
    ticketsService.findById.mockResolvedValueOnce(
      makeTicketResult('t-tri', 'TRIAGEM_MANUAL'),
    );
    apiClient.sendMessage
      .mockRejectedValueOnce(new Error('falha envio'))
      .mockResolvedValueOnce({});

    const update = makeUpdate(15, 10, 'Alguma novidade?');
    await expect(service.handleUpdate(update)).rejects.toThrow('falha envio');

    await service.handleUpdate(update);
    expect(ticketsService.findById).toHaveBeenCalledTimes(1);
    expect(apiClient.sendMessage).toHaveBeenCalledTimes(2);
    expect(sessionService.isUpdateProcessed(15)).toBe(true);
  });

  describe('sendAgentMessage', () => {
    it('deve enviar resposta humana quando sessão existir e impedir duplicidade', async () => {
      sessionService.setActiveTicket(10, 1010, 't-agent');

      const first = await service.sendAgentMessage('t-agent', 'msg-1', 'Olá cliente');
      const second = await service.sendAgentMessage('t-agent', 'msg-1', 'Olá cliente');

      expect(first).toEqual({ telegramEntregue: true });
      expect(second).toEqual({ telegramEntregue: false, motivo: 'DUPLICADO' });
      expect(apiClient.sendMessage).toHaveBeenCalledTimes(1);
      expect(apiClient.sendMessage).toHaveBeenCalledWith({
        chat_id: 1010,
        text: 'Olá cliente',
      });
    });

    it('deve retornar SESSAO_NAO_ENCONTRADA quando ticket não tiver vínculo Telegram', async () => {
      const result = await service.sendAgentMessage('sem-sessao', 'msg-2', 'Olá');

      expect(result).toEqual({
        telegramEntregue: false,
        motivo: 'SESSAO_NAO_ENCONTRADA',
      });
      expect(apiClient.sendMessage).not.toHaveBeenCalled();
    });

    it('deve retornar FALHA_ENVIO sem lançar exceção quando Telegram falhar', async () => {
      sessionService.setActiveTicket(10, 1010, 't-fail');
      apiClient.sendMessage.mockRejectedValueOnce(new Error('TELEGRAM_BOT_TOKEN não está configurado.'));

      const result = await service.sendAgentMessage('t-fail', 'msg-3', 'Olá');

      expect(result).toEqual({
        telegramEntregue: false,
        motivo: 'FALHA_ENVIO',
      });
    });
  });
});
