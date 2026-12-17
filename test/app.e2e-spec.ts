
import {
  INestApplication,
  ValidationPipe,
} from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import request from 'supertest';
import { App } from 'supertest/types.js';
import { AppModule } from './../src/app.module.js';
import { AiService } from './../src/ai/ai.service.js';

describe('Aplicação (e2e)', () => {
  let app: INestApplication<App>;

  const aiServiceMock = {
    analyze: vi.fn().mockResolvedValue({
      categoria: 'ENTREGA',
      confianca: 0.96,
      justificativa: 'Problema relacionado à entrega.',
      resumo: 'Cliente relata atraso na entrega.',
    }),
  };

  beforeEach(async () => {
    vi.clearAllMocks();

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

  it('POST /tickets deve analisar e direcionar um chamado', async () => {
    const resposta = await request(app.getHttpServer())
      .post('/tickets')
      .send({
        cliente: 'João',
        mensagem: 'Meu pedido ainda não chegou.',
        historico: ['Cliente realizou uma compra.'],
      })
      .expect(201);

    expect(resposta.body.mensagem).toBe(
      'Chamado analisado com sucesso.',
    );

    expect(resposta.body.analise.categoria).toBe('ENTREGA');
    expect(resposta.body.direcionamento.setor).toBe('LOGISTICA');
    expect(resposta.body.revisaoHumana).toBe(false);
    expect(resposta.body.chamado.cliente).toBe('João');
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
