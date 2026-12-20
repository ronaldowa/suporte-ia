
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

  it('POST /tickets deve analisar e direcionar um chamado aguardando revisão humana', async () => {
    const resposta = await request(app.getHttpServer())
      .post('/tickets')
      .send({
        cliente: 'João',
        mensagem: 'Meu pedido ainda não chegou.',
        historico: ['Cliente realizou uma compra.'],
      })
      .expect(201);

    expect(resposta.body.mensagem).toBe(
      'Chamado analisado com sucesso. Aguardando revisão humana.',
    );

    expect(resposta.body.ticket.id).toBeTruthy();
    expect(resposta.body.ticket.cliente).toBe('João');
    expect(resposta.body.ticket.status).toBe(
      'AGUARDANDO_REVISAO_HUMANA',
    );

    expect(resposta.body.analise.categoria).toBe('ENTREGA');
    expect(resposta.body.direcionamento.setor).toBe('LOGISTICA');

    expect(resposta.body.revisaoHumana).toEqual({
      obrigatoria: true,
      status: 'PENDENTE',
      decisao: null,
      responsavel: null,
      dataDecisao: null,
      categoriaFinal: null,
      setorFinal: null,
    });

    expect(resposta.body.atribuicao).toEqual({
      realizada: false,
      responsavel: null,
    });
  });

  it('deve encaminhar para triagem manual quando a IA falhar e permitir classificação humana', async () => {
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

    expect(criacao.body.ticket.status).toBe('TRIAGEM_MANUAL');
    expect(criacao.body.analise.categoria).toBeNull();
    expect(criacao.body.direcionamento).toBeNull();
    expect(criacao.body.revisaoHumana.status).toBe('PENDENTE');
    expect(criacao.body.atribuicao.realizada).toBe(false);

    const id = criacao.body.ticket.id as string;

    const classificacao = await request(app.getHttpServer())
      .patch(`/tickets/${id}/review`)
      .send({
        decisao: 'CLASSIFICAR_MANUALMENTE',
        responsavel: 'Administrador',
        categoria: 'PRODUTO',
        setor: 'SUPORTE_PRODUTOS',
      })
      .expect(200);

    expect(classificacao.body.ticket.status).toBe(
      'CLASSIFICADO_MANUALMENTE',
    );
    expect(classificacao.body.revisaoHumana).toMatchObject({
      obrigatoria: true,
      status: 'CLASSIFICADA_MANUALMENTE',
      decisao: 'CLASSIFICAR_MANUALMENTE',
      responsavel: 'Administrador',
      categoriaFinal: 'PRODUTO',
      setorFinal: 'SUPORTE_PRODUTOS',
    });
    expect(classificacao.body.revisaoHumana.dataDecisao).toBeTruthy();
    expect(classificacao.body.direcionamento).toMatchObject({
      setor: 'SUPORTE_PRODUTOS',
    });
    expect(classificacao.body.atribuicao).toEqual({
      realizada: false,
      responsavel: null,
    });

    const consulta = await request(app.getHttpServer())
      .get(`/tickets/${id}`)
      .expect(200);

    expect(consulta.body.ticket.status).toBe(
      'CLASSIFICADO_MANUALMENTE',
    );
    expect(consulta.body.revisaoHumana.decisao).toBe(
      'CLASSIFICAR_MANUALMENTE',
    );
    expect(consulta.body.direcionamento.setor).toBe(
      'SUPORTE_PRODUTOS',
    );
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
