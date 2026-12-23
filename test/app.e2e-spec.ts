
import {
  INestApplication,
  ValidationPipe,
} from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import request from 'supertest';
import { App } from 'supertest/types.js';

import { AppModule } from './../src/app.module.js';
import { AI_MODEL } from './../src/ai/ai.provider.js';
import { TicketsRepository } from './../src/tickets/repositories/tickets.repository.js';

import type { TicketAnalysisResult } from './../src/tickets/interfaces/ticket.interface.js';

describe('Aplicação (e2e)', () => {
  let app: INestApplication<App>;

  const ticketsEmMemoria: TicketAnalysisResult[] = [];

  const ticketsRepositoryMock = {
    create: vi.fn(async (ticket: TicketAnalysisResult) => {
      ticketsEmMemoria.push(structuredClone(ticket));
    }),

    update: vi.fn(async (ticket: TicketAnalysisResult) => {
      const index = ticketsEmMemoria.findIndex(
        (item) => item.ticket.id === ticket.ticket.id,
      );

      if (index === -1) {
        throw new Error('Chamado não encontrado no repositório de teste.');
      }

      ticketsEmMemoria[index] = structuredClone(ticket);
    }),

    findById: vi.fn(async (id: string) => {
      const ticket = ticketsEmMemoria.find(
        (item) => item.ticket.id === id,
      );

      return ticket ? structuredClone(ticket) : null;
    }),

    findAll: vi.fn(async () => structuredClone(ticketsEmMemoria)),
  };

  const invokeMock = vi.fn();

  const aiModelMock = {
    withStructuredOutput: vi.fn(() => ({
      invoke: invokeMock,
    })),
  };

  beforeEach(async () => {
    vi.clearAllMocks();
    ticketsEmMemoria.length = 0;

    invokeMock.mockResolvedValue({
      decisao: 'PERGUNTAR',
      analise: null,
      pergunta: 'Qual é a data prevista para a entrega?',
      informacoesFaltantes: ['Data prevista para entrega'],
      motivoTriagem: null,
    });

    const moduleFixture: TestingModule = await Test.createTestingModule({
      imports: [AppModule],
    })
      .overrideProvider(AI_MODEL)
      .useValue(aiModelMock)
      .overrideProvider(TicketsRepository)
      .useValue(ticketsRepositoryMock)
      .compile();

    app = moduleFixture.createNestApplication();

    app.useGlobalPipes(
      new ValidationPipe({
        whitelist: true,
        forbidNonWhitelisted: true,
        transform: true,
      }),
    );

    await app.init();
  });

  it('GET / deve retornar Hello World', () => {
    return request(app.getHttpServer())
      .get('/')
      .expect(200)
      .expect('Hello World!');
  });

  it('POST /tickets deve iniciar a investigação sem gerar direcionamento ou revisão humana', async () => {
    const resposta = await request(app.getHttpServer())
      .post('/tickets')
      .send({
        cliente: 'João',
        mensagem: 'Meu pedido ainda não chegou.',
        historico: ['Cliente realizou uma compra.'],
      })
      .expect(201);

    expect(resposta.body.mensagem).toBe(
      'O chamado precisa de informações complementares. Aguardando resposta do cliente.',
    );

    expect(resposta.body.ticket.id).toBeTruthy();
    expect(resposta.body.ticket.cliente).toBe('João');
    expect(resposta.body.ticket.status).toBe(
      'AGUARDANDO_RESPOSTA_CLIENTE',
    );

    expect(resposta.body.analise.categoria).toBeNull();

    expect(resposta.body.investigacao).toMatchObject({
      status: 'EM_ANDAMENTO',
      perguntasRealizadas: 1,
      limitePerguntas: 3,
      informacoesFaltantes: ['Data prevista para entrega'],
      ultimaPergunta: 'Qual é a data prevista para a entrega?',
    });

    expect(resposta.body.direcionamento).toBeNull();
    expect(resposta.body.revisaoHumana).toBeNull();

    expect(resposta.body.atribuicao).toEqual({
      realizada: false,
      responsavel: null,
    });

    expect(resposta.body.ticket.mensagens).toHaveLength(2);

    expect(resposta.body.ticket.mensagens[0]).toMatchObject({
      remetente: 'CLIENTE',
      conteudo: 'Meu pedido ainda não chegou.',
    });

    expect(resposta.body.ticket.mensagens[1]).toMatchObject({
      remetente: 'IA',
      conteudo: 'Qual é a data prevista para a entrega?',
    });

    expect(ticketsRepositoryMock.create).toHaveBeenCalledTimes(1);
    expect(invokeMock).toHaveBeenCalledTimes(1);
  });

  it('deve encaminhar para triagem manual quando a IA falhar', async () => {
    invokeMock.mockRejectedValueOnce(
      new Error('Falha simulada na análise da IA.'),
    );

    const criacao = await request(app.getHttpServer())
      .post('/tickets')
      .send({
        cliente: 'Carlos',
        mensagem: 'Meu produto chegou com defeito.',
      })
      .expect(201);

    expect(criacao.body.mensagem).toBe(
      'Chamado encaminhado para triagem manual.',
    );

    expect(criacao.body.ticket.status).toBe('TRIAGEM_MANUAL');
    expect(criacao.body.analise.categoria).toBeNull();

    expect(criacao.body.investigacao).toMatchObject({
      status: 'ENCAMINHADA_TRIAGEM_MANUAL',
      perguntasRealizadas: 0,
      limitePerguntas: 3,
    });

    expect(criacao.body.direcionamento).toBeNull();

    expect(criacao.body.revisaoHumana).toMatchObject({
      obrigatoria: true,
      status: 'PENDENTE',
      decisao: null,
    });

    expect(criacao.body.atribuicao).toEqual({
      realizada: false,
      responsavel: null,
    });

    const id = criacao.body.ticket.id as string;

    const consulta = await request(app.getHttpServer())
      .get(`/tickets/${id}`)
      .expect(200);

    expect(consulta.body.ticket.status).toBe('TRIAGEM_MANUAL');
    expect(consulta.body.investigacao.status).toBe(
      'ENCAMINHADA_TRIAGEM_MANUAL',
    );
    expect(consulta.body.analise.categoria).toBeNull();

    expect(consulta.body.revisaoHumana).toMatchObject({
      status: 'PENDENTE',
    });

    expect(ticketsRepositoryMock.create).toHaveBeenCalledTimes(1);
    expect(ticketsRepositoryMock.findById).toHaveBeenCalledWith(id);
  });

  it('deve retornar 404 ao consultar um chamado inexistente', () => {
    return request(app.getHttpServer())
      .get('/tickets/nao-existe')
      .expect(404);
  });

  it('deve retornar 404 ao tentar revisar um chamado inexistente', () => {
    return request(app.getHttpServer())
      .patch('/tickets/nao-existe/review')
      .send({
        decisao: 'APROVAR',
        responsavel: 'Atendente',
      })
      .expect(404);
  });

  it('deve retornar 400 ao tentar revisar um chamado com investigação em andamento', async () => {
    const criacao = await request(app.getHttpServer())
      .post('/tickets')
      .send({
        cliente: 'Maria',
        mensagem: 'Meu pedido está atrasado.',
      })
      .expect(201);

    const id = criacao.body.ticket.id as string;

    expect(criacao.body.investigacao.status).toBe('EM_ANDAMENTO');

    return request(app.getHttpServer())
      .patch(`/tickets/${id}/review`)
      .send({
        decisao: 'APROVAR',
        responsavel: 'Atendente',
      })
      .expect(400);
  });

  it('deve rejeitar cliente vazio', () => {
    return request(app.getHttpServer())
      .post('/tickets')
      .send({
        cliente: '',
        mensagem: 'Meu pedido está atrasado.',
      })
      .expect(400);
  });

  it('deve rejeitar mensagem vazia', () => {
    return request(app.getHttpServer())
      .post('/tickets')
      .send({
        cliente: 'Maria',
        mensagem: '',
      })
      .expect(400);
  });

  it('deve rejeitar mensagem contendo apenas espaços', () => {
    return request(app.getHttpServer())
      .post('/tickets')
      .send({
        cliente: 'Maria',
        mensagem: '     ',
      })
      .expect(400);
  });

  it('deve rejeitar propriedades não permitidas', () => {
    return request(app.getHttpServer())
      .post('/tickets')
      .send({
        cliente: 'Maria',
        mensagem: 'Meu pedido está atrasado.',
        administrador: true,
      })
      .expect(400);
  });

  afterEach(async () => {
    await app.close();
  });
});
