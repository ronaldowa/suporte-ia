<div align="center">

# Suporte IA

**Backend inteligente de triagem, investigação conversacional e atendimento operacional para e-commerce.**

Construído com NestJS 12, TypeScript, OpenAI (structured output), Zod e canal Telegram — com **revisão humana obrigatória** em todas as decisões.

![Node.js](https://img.shields.io/badge/Node.js-24%2B-339933?logo=node.js&logoColor=white)
![NestJS](https://img.shields.io/badge/NestJS-12-E0234E?logo=nestjs&logoColor=white)
![TypeScript](https://img.shields.io/badge/TypeScript-6-3178C6?logo=typescript&logoColor=white)
![Vitest](https://img.shields.io/badge/Tests-Vitest-6E9F18?logo=vitest&logoColor=white)
![Status](https://img.shields.io/badge/Status-Homologa%C3%A7%C3%A3o%20Local-F59E0B)

[Arquitetura](#-arquitetura) • [Funcionalidades](#-funcionalidades) • [Quick Start](#-quick-start) • [API](#-api-http) • [Qualidade da IA](#-avaliação-de-qualidade-da-ia) • [Roadmap](#-roadmap-e-limitações) • [Documentação](#-documentação)

</div>

---

> **Aviso de escopo:** Este repositório está validado em **ambiente local controlado com dados fictícios**. **Não está autorizado para produção**, homologação externa com clientes reais ou consulta a pedidos/dados pessoais antes da implementação de autenticação, banco de dados relacional e lock multi-instância.

---

## Por que este projeto existe?

Equipes de suporte de e-commerce perdem tempo lendo mensagens incompletas, tentando entender o problema e roteando chamados manualmente.

O **Suporte IA** resolve a etapa de triagem com **guardrails de engenharia**:
- A **IA** conduz uma investigação curta e estruturada (máximo de **3 perguntas**, sem repetição).
- O **Node.js** valida cada saída com **Zod**, aplica regras determinísticas de setor e controla transições via **máquina de estados**.
- O **atendente humano** sempre aprova, corrige ou classifica manualmente antes de qualquer atribuição ou resposta.

---

## Funcionalidades

- **Triagem e investigação conversacional (`AiModule`):** classificação nas categorias `ENTREGA`, `PAGAMENTO`, `TROCA_DEVOLUCAO`, `CANCELAMENTO`, `PRODUTO` e `OUTROS`, com fallback automático para `TRIAGEM_MANUAL` em caso de falha, ambiguidade ou resposta inválida.
- **Roteamento determinístico (`RoutingModule`):** mapeia categorias validadas para `LOGISTICA`, `FINANCEIRO`, `POS_VENDA`, `ATENDIMENTO`, `SUPORTE_PRODUTOS` ou `TRIAGEM_MANUAL`.
- **Revisão humana obrigatória (`TicketsModule`):** decisões `APROVAR`, `CORRIGIR` e `CLASSIFICAR_MANUALMENTE` com bloqueio de decisões duplicadas.
- **Máquina de estados explícita (`TicketStateMachineService`):** centraliza e valida todas as transições de ciclo de vida do chamado.
- **Atribuição e respostas humanas:** atribuição inicial de responsável (`PATCH /tickets/:id/assign`) e registro de mensagens com remetente `ATENDENTE` (`POST /tickets/:id/agent-responses`).
- **Canal Telegram (`TelegramModule`):**
  - Long Polling condicional com `fetch` nativo do Node.js 24, `AbortController` e timeout.
  - Comando `/start`, isolamento de conversas privadas e fila serializada por `telegramUserId`.
  - Recuperação segura de `offset` (não avança em caso de falha) e idempotência em memória (`pendingReplies` e `sentAgentMessageIds`).
  - Envio de resposta humana **somente após persistência no JSON** (`POST /tickets/:id/agent-responses/telegram`), retornando `telegramEntregue` sem reverter o histórico em caso de falha de rede.
  - Sanitização de logs e mascaramento de tokens em erros HTTP e de rede.
- **Persistência atômica em UTF-8:** `JsonTicketsRepository` com fila de escrita serializada (`writeQueue`) e troca atômica (`.tmp` + `rename`) em `data/tickets.json`, preservando acentos e emojis.

---

## Arquitetura

Monólito modular em **NestJS 12 (ESM)** com baixo acoplamento e sem dependência circular entre domínio e canal:

```mermaid
flowchart LR
  TG[Telegram Bot API] --> POLL[TelegramPollingService]
  POLL --> CLIENT[TelegramApiClient]
  CLIENT --> TGS[TelegramService]
  TGS --> SESS[TelegramSessionService]
  TGS --> TS[TicketsService]

  HTTP[Cliente / Painel HTTP] --> TC[TicketsController]
  HTTP --> TGC[TelegramAgentResponsesController]
  TC --> TS
  TGC --> TS
  TGC --> TGS

  TS --> INV[InvestigationService]
  INV --> OAI[OpenAI via LangChain]
  TS --> RT[RoutingService]
  TS --> HR[HumanReviewService]
  TS --> SM[TicketStateMachineService]
  TS --> REPO[(JsonTicketsRepository<br/>data/tickets.json)]
```

### Estrutura do repositório

```text
src/
├── ai/                # AiService, InvestigationService, provider OpenAI e schemas Zod
├── routing/           # RoutingService e regras determinísticas de setor
├── telegram/          # Cliente Bot API, Long Polling, sessões, deduplicação e controller de envio
├── tickets/
│   ├── dto/           # Validação com class-validator
│   ├── interfaces/    # Contratos de domínio
│   ├── repositories/  # Abstração TicketsRepository e JsonTicketsRepository
│   ├── review/        # HumanReviewService
│   └── workflow/      # TicketStateMachineService
├── app.module.ts
└── main.ts
scripts/avaliacao-ia/  # Framework de avaliação de qualidade da IA (dataset de 30 casos)
docs/                  # Arquitetura, contratos, homologação V1/V2 e relatórios de avaliação
test/                  # Testes E2E (Vitest + Supertest)
```

---

## Quick Start

### Pré-requisitos

- **Node.js** `>= 24`
- **npm**
- Chave de API da OpenAI (para execução com IA real; testes unitários usam mocks e não consomem créditos)

### Instalação

```bash
git clone https://github.com/ronaldowa/suporte-ia.git
cd suporte-ia
npm install
```

### Variáveis de ambiente

Crie um arquivo `.env` na raiz do projeto (nunca commite credenciais):

```env
# Servidor HTTP (opcional; padrão definido em src/main.ts)
PORT=3000

# OpenAI (obrigatórias para rodar o backend real)
OPENAI_API_KEY=sua_chave_aqui
OPENAI_MODEL=gpt-4o-mini

# Telegram (opcionais; o Long Polling só inicia se ambos estiverem configurados)
TELEGRAM_BOT_TOKEN=seu_token_do_botfather
TELEGRAM_POLLING_ENABLED=false
# TELEGRAM_API_BASE_URL=https://api.telegram.org

# NestJS Observe (opcional)
# OBSERVE_APP_KEY=
# OBSERVE_APP_SECRET=
```

> **Atenção operacional:** execute **apenas uma instância** do backend com `TELEGRAM_POLLING_ENABLED=true` para o mesmo token. Dois consumidores simultâneos de Long Polling podem processar o mesmo update e duplicar chamados.

### Execução

```bash
# desenvolvimento (watch)
npm run start:dev

# build e execução
npm run build
npm run start:prod
```

---

## API HTTP

| Método | Rota | Descrição |
|---|---|---|
| `POST` | `/tickets` | Cria um chamado e inicia a investigação pela IA |
| `GET` | `/tickets` | Lista todos os chamados persistidos |
| `GET` | `/tickets/:id` | Consulta um chamado por ID (`404` se não existir) |
| `POST` | `/tickets/:id/responses` | Registra resposta do cliente e continua investigação |
| `PATCH` | `/tickets/:id/review` | Registra revisão humana (`APROVAR`, `CORRIGIR`, `CLASSIFICAR_MANUALMENTE`) |
| `PATCH` | `/tickets/:id/assign` | Atribui chamado revisado a um responsável (`ATRIBUIDO`) |
| `POST` | `/tickets/:id/agent-responses` | Registra resposta com remetente `ATENDENTE` (exige atribuição válida) |
| `POST` | `/tickets/:id/agent-responses/telegram` | Persiste a resposta do atendente e envia ao Telegram (`telegramEntregue`) |

<details>
<summary><b>Exemplo rápido (fluxo operacional)</b></summary>

```bash
# 1. Criar chamado
curl -X POST http://localhost:3000/tickets \
  -H "Content-Type: application/json" \
  -d '{"cliente":"João","mensagem":"Meu pedido atrasou há 5 dias."}'

# 2. Aprovar revisão humana
curl -X PATCH http://localhost:3000/tickets/<ID>/review \
  -H "Content-Type: application/json" \
  -d '{"decisao":"APROVAR","responsavel":"Maria"}'

# 3. Atribuir chamado
curl -X PATCH http://localhost:3000/tickets/<ID>/assign \
  -H "Content-Type: application/json" \
  -d '{"responsavel":"Atendente João"}'

# 4. Responder e enviar pelo Telegram
curl -X POST http://localhost:3000/tickets/<ID>/agent-responses/telegram \
  -H "Content-Type: application/json" \
  -d '{"mensagem":"Estamos verificando sua entrega. 📦"}'
```

> **Windows PowerShell 5.1:** ao enviar acentos ou emojis via `Invoke-RestMethod`, codifique explicitamente o JSON em bytes UTF-8 (`[System.Text.Encoding]::UTF8.GetBytes($json)`) com `-ContentType "application/json; charset=utf-8"` para evitar corrupção pelo cliente.

</details>

---

## Testes e Qualidade

Os testes rodam com **Vitest** e mocks (sem rede externa e sem chamadas à OpenAI):

```bash
npm test              # testes unitários
npm run test:cov      # cobertura V8
npm run test:e2e      # testes end-to-end
npm run lint          # Oxlint (--type-aware)
npm run build         # build de produção NestJS
```

---

## Avaliação de Qualidade da IA

O projeto inclui um framework próprio de avaliação em `scripts/avaliacao-ia/` com dataset de 30 chamados fictícios (5 por categoria). Resultados consolidados em [`docs/checklist-conclusao-mvp.md`](docs/checklist-conclusao-mvp.md):

| Indicador | Resultado | Observação |
|---|---:|---|
| **I01** — Precisão da classificação | **93,33%** (14/15) | Meta ≥ 90% nos casos válidos |
| **I02** — Precisão do encaminhamento | **92,31%** (12/13) | Meta ≥ 90% nos casos válidos |
| **I03** — Qualidade dos resumos presentes | **97,16%** (171/176) | 22/30 resumos gerados (8 ausentes registrados como falha de geração) |
| **I04** — Tempo médio de triagem | **1.917,77 ms** | Mediana: 1.726,50 ms (mín. 1.189 ms / máx. 3.341 ms) |
| **I05** — Auditoria humana das decisões | **76,67%** (23/30) | Após revisão manual de 12 divergências |

---

## Roadmap e Limitações

**Limitações atuais (conhecidas):**
- Sessões Telegram, índice reverso `ticketId -> sessão`, `update_id` processados, `pendingReplies` e `sentAgentMessageIds` vivem **em memória** (perdidos ao reiniciar o servidor e sem TTL).
- Ausência de lock automático multi-instância para o Long Polling.
- Persistência em arquivo local JSON (`data/tickets.json`), sem banco relacional.
- Sem autenticação/autorização real de clientes ou atendentes.

**Próximos passos antes de produção:**
- [ ] Persistência relacional (PostgreSQL) e migrations.
- [ ] Persistência de sessões Telegram e deduplicação entre reinicializações.
- [ ] Lock/coordenação automática para garantir instância única de polling.
- [ ] Endpoint de conclusão operacional (`CONCLUIDO`) e fluxo de reabertura.
- [ ] Autenticação e autorização (última etapa antes de integrar pedidos reais).
- [ ] Testes unitários dedicados para `TelegramAgentResponsesController`.

---

## Documentação

- [Arquitetura atual](docs/arquitetura.md)
- [Contratos entre módulos e HTTP](docs/contratos.md)
- [Homologação funcional V1](docs/homologacao-funcional-v1.md)
- [Homologação Telegram V2 e atendimento operacional](docs/homologacao-telegram-v2.md)
- [Checklist de conclusão do MVP](docs/checklist-conclusao-mvp.md)
- [Escopo do MVP](docs/escopo-mvp.md)
- [Ciclo conversacional V2](docs/ciclo-conversacional-v2.md)

---

## Licença

Projeto privado / não licenciado (`UNLICENSED` em `package.json`).
