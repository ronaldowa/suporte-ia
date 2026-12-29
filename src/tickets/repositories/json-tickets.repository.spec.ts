
import { InternalServerErrorException } from '@nestjs/common';
import {
  mkdtemp,
  readFile,
  rm,
  writeFile,
} from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import {
  afterEach,
  beforeEach,
  describe,
  expect,
  it,
} from 'vitest';

import type { TicketAnalysisResult } from '../interfaces/ticket.interface.js';
import { JsonTicketsRepository } from './json-tickets.repository.js';

describe('JsonTicketsRepository', () => {
  let repository: JsonTicketsRepository;
  let originalDirectory: string;
  let temporaryDirectory: string;

  const createTicket = (id: string): TicketAnalysisResult => ({
    ticket: {
      id,
      cliente: 'Cliente de teste',
      mensagem: 'Meu pedido ainda não chegou.',
      historico: [],
      mensagens: [
        {
          id: `message-${id}`,
          remetente: 'CLIENTE',
          conteudo: 'Meu pedido ainda não chegou.',
          dataHora: '2026-12-19T22:00:00.000Z',
        },
      ],
      status: 'AGUARDANDO_REVISAO_HUMANA',
    },
    analise: {
      categoria: 'ENTREGA',
      confianca: 0.95,
      justificativa: 'O cliente relata atraso na entrega.',
      resumo: 'Problema relacionado à entrega.',
    },
    investigacao: {
      status: 'CONCLUIDA',
      perguntasRealizadas: 0,
      limitePerguntas: 3,
      informacoesFaltantes: [],
      ultimaPergunta: null,
    },
    direcionamento: {
      setor: 'LOGISTICA',
      justificativa: 'Responsável por questões de entrega.',
    },
    revisaoHumana: {
      obrigatoria: true,
      status: 'PENDENTE',
      decisao: null,
      responsavel: null,
      dataDecisao: null,
      categoriaFinal: null,
      setorFinal: null,
    },
    atribuicao: {
      realizada: false,
      responsavel: null,
    },
  });

  beforeEach(async () => {
    originalDirectory = process.cwd();

    temporaryDirectory = await mkdtemp(
      join(tmpdir(), 'suporte-ia-test-'),
    );

    process.chdir(temporaryDirectory);

    repository = new JsonTicketsRepository();
  });

  afterEach(async () => {
    process.chdir(originalDirectory);

    await rm(temporaryDirectory, {
      recursive: true,
      force: true,
    });
  });

  it('deve criar o arquivo JSON automaticamente', async () => {
    const tickets = await repository.findAll();

    const content = await readFile(
      join(temporaryDirectory, 'data', 'tickets.json'),
      'utf-8',
    );

    expect(tickets).toEqual([]);
    expect(JSON.parse(content)).toEqual([]);
  });

  it('deve salvar um chamado', async () => {
    const ticket = createTicket('ticket-001');

    await repository.create(ticket);

    const result = await repository.findById('ticket-001');

    expect(result).toEqual(ticket);
  });

  it('deve recuperar um chamado pelo identificador', async () => {
    const ticket = createTicket('ticket-002');

    await repository.create(ticket);

    const result = await repository.findById('ticket-002');

    expect(result?.ticket.id).toBe('ticket-002');
  });

  it('deve retornar null quando o chamado não existir', async () => {
    const result = await repository.findById('inexistente');

    expect(result).toBeNull();
  });

  it('deve listar todos os chamados armazenados', async () => {
    const firstTicket = createTicket('ticket-003');
    const secondTicket = createTicket('ticket-004');

    await repository.create(firstTicket);
    await repository.create(secondTicket);

    const result = await repository.findAll();

    expect(result).toHaveLength(2);
    expect(result).toEqual([firstTicket, secondTicket]);
  });

  it('não deve permitir identificadores duplicados', async () => {
    const ticket = createTicket('ticket-005');

    await repository.create(ticket);

    await expect(
      repository.create(ticket),
    ).rejects.toThrow(InternalServerErrorException);

    const result = await repository.findAll();

    expect(result).toHaveLength(1);
  });

  it('deve atualizar e preservar histórico, mensagens e revisão humana após nova leitura', async () => {
    const originalTicket = createTicket('ticket-009');

    await repository.create(originalTicket);

    const updatedTicket: TicketAnalysisResult = {
      ...originalTicket,
      ticket: {
        ...originalTicket.ticket,
        historico: [
          'CLIENTE: Meu pedido ainda não chegou.',
          'IA: Qual é o número do pedido?',
          'CLIENTE: O pedido é 12345.',
        ],
        mensagens: [
          ...originalTicket.ticket.mensagens,
          {
            id: 'message-ia-009',
            remetente: 'IA',
            conteudo: 'Qual é o número do pedido?',
            dataHora: '2026-12-19T22:01:00.000Z',
          },
          {
            id: 'message-cliente-009',
            remetente: 'CLIENTE',
            conteudo: 'O pedido é 12345.',
            dataHora: '2026-12-19T22:02:00.000Z',
          },
        ],
        status: 'APROVADO',
      },
      revisaoHumana: {
        obrigatoria: true,
        status: 'APROVADA',
        decisao: 'APROVAR',
        responsavel: 'Atendente de teste',
        dataDecisao: '2026-12-19T22:03:00.000Z',
        categoriaFinal: 'ENTREGA',
        setorFinal: 'LOGISTICA',
      },
    };

    await repository.update(updatedTicket);

    // Simula uma nova instância da aplicação lendo os dados persistidos.
    const newRepository = new JsonTicketsRepository();

    const result = await newRepository.findById('ticket-009');

    expect(result).toEqual(updatedTicket);

    expect(result?.ticket.status).toBe('APROVADO');

    expect(result?.ticket.historico).toEqual([
      'CLIENTE: Meu pedido ainda não chegou.',
      'IA: Qual é o número do pedido?',
      'CLIENTE: O pedido é 12345.',
    ]);

    expect(result?.ticket.mensagens).toHaveLength(3);

    expect(result?.ticket.mensagens[1]).toMatchObject({
      remetente: 'IA',
      conteudo: 'Qual é o número do pedido?',
    });

    expect(result?.ticket.mensagens[2]).toMatchObject({
      remetente: 'CLIENTE',
      conteudo: 'O pedido é 12345.',
    });

    expect(result?.revisaoHumana).toEqual({
      obrigatoria: true,
      status: 'APROVADA',
      decisao: 'APROVAR',
      responsavel: 'Atendente de teste',
      dataDecisao: '2026-12-19T22:03:00.000Z',
      categoriaFinal: 'ENTREGA',
      setorFinal: 'LOGISTICA',
    });

    // A aprovação humana não deve realizar atribuição automática.
    expect(result?.atribuicao).toEqual({
      realizada: false,
      responsavel: null,
    });
  });

  it('não deve atualizar um chamado inexistente', async () => {
    const ticket = createTicket('ticket-inexistente');

    await expect(
      repository.update(ticket),
    ).rejects.toThrow(InternalServerErrorException);

    const result = await repository.findAll();

    expect(result).toEqual([]);
  });

  it('deve preservar os chamados em gravações simultâneas', async () => {
    const firstTicket = createTicket('ticket-006');
    const secondTicket = createTicket('ticket-007');
    const thirdTicket = createTicket('ticket-008');

    await Promise.all([
      repository.create(firstTicket),
      repository.create(secondTicket),
      repository.create(thirdTicket),
    ]);

    const result = await repository.findAll();

    expect(result).toHaveLength(3);
  });

  it('deve informar erro quando o JSON estiver corrompido', async () => {
    await repository.findAll();

    const filePath = join(
      temporaryDirectory,
      'data',
      'tickets.json',
    );

    await writeFile(filePath, '{ JSON inválido', 'utf-8');

    await expect(
      repository.findAll(),
    ).rejects.toThrow(InternalServerErrorException);
  });

  it('deve preservar caracteres acentuados e emojis em UTF-8', async () => {
    const ticket = createTicket('ticket-utf8');
    const mensagemAcentuada = 'Olá, solicitação, Logística, atualização, você';
    const caracteres = 'áãçéêíóôú';
    const emojis = '📦 🚚 ✅';

    ticket.ticket.mensagem = mensagemAcentuada;
    ticket.ticket.mensagens = [
      {
        id: 'msg-1',
        remetente: 'ATENDENTE',
        conteudo: mensagemAcentuada,
        dataHora: '2026-12-29T00:00:00.000Z',
      },
      {
        id: 'msg-2',
        remetente: 'ATENDENTE',
        conteudo: caracteres,
        dataHora: '2026-12-29T00:00:01.000Z',
      },
      {
        id: 'msg-3',
        remetente: 'ATENDENTE',
        conteudo: emojis,
        dataHora: '2026-12-29T00:00:02.000Z',
      },
    ];

    await repository.create(ticket);

    const newRepository = new JsonTicketsRepository();
    const result = await newRepository.findById('ticket-utf8');

    expect(result?.ticket.mensagem).toBe(mensagemAcentuada);
    expect(result?.ticket.mensagens[0].conteudo).toBe(mensagemAcentuada);
    expect(result?.ticket.mensagens[1].conteudo).toBe(caracteres);
    expect(result?.ticket.mensagens[2].conteudo).toBe(emojis);
  });
});
