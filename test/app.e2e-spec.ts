
import {
  INestApplication,
  ValidationPipe,
} from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import request from 'supertest';
import { App } from 'supertest/types.js';
import { AppModule } from './../src/app.module.js';
import { AiService } from './../src/ai/ai.service.js';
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

  const aiServiceMock = {
    analyze: vi.fn(),
  };

  beforeEach(async () => {
    vi.clearAllMocks();
    ticketsEmMemoria.length = 0;

    aiServiceMock.analyze.mockResolvedValue({
      categoria: 'ENTREGA',
      confianca: 0.96,
      justificativa: 'Problema relacionado à entrega.',
      resumo: 'Cliente relata atraso na entrega.',
    });

    const moduleFixture: TestingModule = await Test.createTestingModule({
      imports: [AppModule],
    })
      .overrideProvider(AiService)
      .useValue(aiServiceMock)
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
      'Chamado recebido. Investigação em andamento.',
    );

    expect(resposta.body.ticket.id).toBeTruthy();
    expect(resposta.body.ticket.cliente).toBe('João');
    expect(resposta.body.ticket.status).toBe('EM_ANALISE');

    expect(resposta.body.analise.categoria).toBe('ENTREGA');

    expect(resposta.body.investigacao).toMatchObject({
      status: 'EM_ANDAMENTO',
      perguntasRealizadas: 0,
      limitePerguntas: 3,
      informacoesFaltantes: [],
      ultimaPergunta: null,
    });

    expect(resposta.body.direcionamento).toBeNull();
    expect(resposta.body.revisaoHumana).toBeNull();

    expect(resposta.body.atribuicao).toEqual({
      realizada: false,
      responsavel: null,
    });

    expect(resposta.body.ticket.mensagens).toHaveLength(1);
    expect(resposta.body.ticket.mensagens[0]).toMatchObject({
      remetente: 'CLIENTE',
      conteudo: 'Meu pedido ainda não chegou.',
    });

    expect(ticketsRepositoryMock.create).toHaveBeenCalledTimes(1);
  });

  it('deve manter a investigação em andamento quando a IA falhar', async () => {
    aiServiceMock.analyze.mockRejectedValueOnce(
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
      'Chamado recebido. Investigação em andamento.',
    );

    expect(criacao.body.ticket.status).toBe('EM_ANALISE');
    expect(criacao.body.analise.categoria).toBeNull();

    expect(criacao.body.investigacao).toMatchObject({
      status: 'EM_ANDAMENTO',
      perguntasRealizadas: 0,
      limitePerguntas: 3,
    });

    expect(criacao.body.direcionamento).toBeNull();
    expect(criacao.body.revisaoHumana).toBeNull();

    expect(criacao.body.atribuicao).toEqual({
      realizada: false,
      responsavel: null,
    });

    const id = criacao.body.ticket.id as string;

    const consulta = await request(app.getHttpServer())
      .get(`/tickets/${id}`)
      .expect(200);

    expect(consulta.body.ticket.status).toBe('EM_ANALISE');
    expect(consulta.body.investigacao.status).toBe('EM_ANDAMENTO');
    expect(consulta.body.analise.categoria).toBeNull();
    expect(consulta.body.revisaoHumana).toBeNull();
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
