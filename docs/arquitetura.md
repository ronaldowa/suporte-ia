# Arquitetura Atual — Suporte IA

> Estado documentado após as Missões 2 (Telegram) e 3.2–3.6 (Atendimento Operacional). **Aprovação para produção não concedida.**

## 1. Padrão arquitetural

O projeto utiliza uma arquitetura de monólito modular com NestJS (ESM).

A aplicação é executada como um único serviço Node.js, organizado em módulos com responsabilidades independentes.

Não são utilizados microsserviços nesta fase.

## 2. Tecnologias

- Node.js (v24, com `fetch` nativo e `AbortController`)
- NestJS 12 (`@nestjs/common`, `@nestjs/core`, `@nestjs/config`, `@nestjs/observe`)
- TypeScript 6
- OpenAI API (via `@langchain/openai`)
- Zod 4 e `class-validator`
- Vitest 4 e Oxlint

## 3. Organização dos módulos

### AppModule

Registra e integra `ConfigModule` (global), `ObserveModule`, `TicketsModule`, `AiModule`, `RoutingModule` e `TelegramModule`.

### TicketsModule

Responsável pelo fluxo principal dos chamados, revisão humana, atribuição e histórico de mensagens.

Componentes:
- `TicketsController` (`POST /tickets`, `GET /tickets`, `GET /tickets/:id`, `POST /tickets/:id/responses`, `PATCH /tickets/:id/review`, `PATCH /tickets/:id/assign`, `POST /tickets/:id/agent-responses`)
- `TicketsService`
- `HumanReviewService`
- `TicketStateMachineService`
- `TicketsRepository` (abstração) e `JsonTicketsRepository` (implementação em `data/tickets.json`)
- DTOs: `CreateTicketDto`, `CustomerResponseDto`, `ReviewTicketDto`, `AssignTicketDto`, `AgentResponseDto`

Exporta `TicketsService`, `HumanReviewService`, `TicketStateMachineService` e `TicketsRepository`. Não possui dependência do `TelegramModule`.

### AiModule

Responsável pela integração com a OpenAI e decisão investigativa estruturada.

Componentes:
- `AiModule`
- `aiModelProvider` (`AI_MODEL`)
- `AiService`
- `InvestigationService` (limite máximo de 3 perguntas e detecção de perguntas repetidas)
- Schemas Zod (`ai-analysis.schema.ts`, `investigation-decision.schema.ts`)

A IA não decide o setor responsável, não controla aprovação humana e não executa ações em pedidos.

### RoutingModule

Responsável pelas regras determinísticas de encaminhamento.

Componentes:
- `RoutingModule`
- `RoutingService` (retorna `RoutingResult` com `{ setor, justificativa }`)

### TelegramModule

Atua exclusivamente como canal de comunicação com o cliente, sem duplicar regras de negócio. Importa `TicketsModule`.

Componentes:
- `TelegramApiClient` (Bot API via `fetch` nativo, timeout, `AbortController`, sanitização de token em logs e erros)
- `TelegramPollingService` (Long Polling condicional: exige `TELEGRAM_BOT_TOKEN` e `TELEGRAM_POLLING_ENABLED=true`, controle de `offset` somente após sucesso)
- `TelegramSessionService` (em memória: sessões por `telegramUserId`, índice reverso `ticketId -> sessão`, `processedUpdateIds`, `pendingReplies`, `sentAgentMessageIds` e fila serializada por usuário)
- `TelegramService` (`/start`, conversas privadas, criação/continuação de chamados, respeito à revisão humana e `sendAgentMessage`)
- `TelegramAgentResponsesController` (`POST /tickets/:id/agent-responses/telegram`)

## 4. Fluxos principais da aplicação

### Triagem e investigação (HTTP ou Telegram)
1. O cliente envia uma mensagem via `POST /tickets` ou chat privado do Telegram.
2. `TicketsService.create()` inicia o chamado e aciona `InvestigationService.decide()`.
3. Se faltar informação (até 3 perguntas), a IA solicita esclarecimento e o chamado vai para `AGUARDANDO_RESPOSTA_CLIENTE`.
4. Ao concluir com categoria válida, `RoutingService.suggest()` sugere o setor e o chamado aguarda revisão humana (`AGUARDANDO_REVISAO_HUMANA`). Sem informações suficientes ou em falha, vai para `TRIAGEM_MANUAL`.
5. Um responsável aprova, corrige ou classifica manualmente via `PATCH /tickets/:id/review`.

### Atendimento operacional e envio pelo Telegram
1. Após revisão humana, o chamado é atribuído via `PATCH /tickets/:id/assign` (transição validada por `TicketStateMachineService`).
2. O atendente registra respostas via `POST /tickets/:id/agent-responses` (remetente `ATENDENTE`, exigindo `ATRIBUIDO` ou `AGUARDANDO_CLIENTE` com atribuição válida).
3. Para enviar também ao cliente no Telegram, utiliza-se `POST /tickets/:id/agent-responses/telegram`: primeiro persiste no JSON via `TicketsService.addAgentResponse()` e depois tenta enviar via `TelegramService.sendAgentMessage()`. Falhas no Telegram não revertem o histórico persistido.

## 5. Regras de responsabilidade

- Controller: comunicação HTTP e validação de entrada via DTO.
- Service: lógica e coordenação da aplicação.
- StateMachine: validação centralizada das transições de estado.
- Repository: persistência desacoplada das regras de negócio.
- `InvestigationService` / `AiService`: integração e decisão estruturada da IA.
- `RoutingService`: regras determinísticas de encaminhamento.
- `TelegramModule`: adaptação de canal e envio/recebimento de mensagens.

## 6. Tratamento de falhas

- Falhas ou respostas inválidas da IA encaminham o chamado com segurança para `TRIAGEM_MANUAL`.
- No polling do Telegram, erros em `handleUpdate` impedem o avanço do `offset` e mantêm a atualização elegível para recuperação; `pendingReplies` evita criação duplicada quando apenas o envio falha.
- No envio de respostas humanas, falhas do Telegram preservam a mensagem no histórico JSON e retornam `telegramEntregue: false` com `telegramMotivo`.
- Logs sanitizam tokens e evitam expor conteúdo bruto de exceções ou mensagens do cliente.

## 7. Persistência e limitações atuais

- **Chamados:** persistidos em arquivo local JSON (`data/tickets.json`) por `JsonTicketsRepository`, com fila de escrita serializada (`writeQueue`) e gravação atômica (arquivo `.tmp` + `rename`) em UTF-8.
- **Não há banco de dados relacional** nesta fase.
- **Estado do Telegram em memória:** sessões, índice reverso `ticketId -> sessão`, `processedUpdateIds`, `pendingReplies` e `sentAgentMessageIds` são perdidos ao reiniciar o processo.
- **Instância única:** não há lock automático entre múltiplas instâncias; deve existir apenas um processo com `TELEGRAM_POLLING_ENABLED=true`.
- **Autenticação e pedidos reais:** não implementados; o acesso a pedidos/dados reais permanece proibido nesta fase.

## 8. Princípios arquiteturais

- Separação de responsabilidades.
- Baixo acoplamento entre módulos (sem dependência circular).
- Simplicidade.
- Validação das respostas externas.
- Controle das regras de negócio pelo Node.js.
- Revisão humana obrigatória.