# Homologação Funcional Controlada — Integração Telegram (Suporte IA V2)

**Status:** **HOMOLOGAÇÃO FUNCIONAL CONTROLADA CONCLUÍDA COM RESSALVAS**
**Data:** 2026-12-29
**Escopo:** Ambiente local controlado, bot de testes e dados fictícios.

> [!IMPORTANT]
> Este documento **não** autoriza uso em produção, homologação externa ou acesso a pedidos/dados reais de clientes.

---

## 1. Arquitetura Implementada

```text
Telegram Bot API
  → TelegramPollingService (Long Polling condicional, AbortController, controle de offset)
  → TelegramApiClient (fetch nativo Node.js, timeout, sanitização de token)
  → TelegramService (/start, sessões privadas, idempotência via pendingReplies, sendAgentMessage)
  → TelegramSessionService (sessões, índice reverso ticketId -> sessão, deduplicação e fila serializada em memória)
  → TicketsService (serviços existentes da V1 + assign + addAgentResponse)
  → JsonTicketsRepository (data/tickets.json)

Painel / API HTTP (Atendente)
  → TelegramAgentResponsesController (POST /tickets/:id/agent-responses/telegram)
  → TicketsService.addAgentResponse() (persiste antes do envio)
  → TelegramService.sendAgentMessage() (envio pós-persistência com retorno telegramEntregue)
```

O Telegram atua exclusivamente como canal de comunicação. As regras de classificação, investigação, limite de três perguntas, encaminhamento, revisão humana, atribuição e registro de respostas humanas permanecem centralizadas nos serviços de domínio (`TicketsModule`, `AiModule`, `RoutingModule`), sem dependência circular entre `TicketsService` e `TelegramModule`.

---

## 2. Resultados dos Testes Funcionais Controlados

### Teste 1 — Primeiro contato (`/start`)
- Bot recebeu `/start`.
- Enviou mensagem de boas-vindas.
- Orientou o cliente a descrever o problema.
- Informou que não consulta pedidos ou dados reais da conta.
- **Resultado:** **APROVADO**.

### Teste 2 — Classificação de entrega
- **Cenário fictício:** Cliente comprou um notebook há 10 dias e não recebeu o produto nem atualizações.
- **Resultado observado:**
  - Categoria: `ENTREGA`
  - Setor: `LOGISTICA`
  - Confiança informada pela IA: `98%`
  - Perguntas realizadas: `1`
  - Investigação: `CONCLUIDA`
  - Revisão humana: `PENDENTE`
  - Chamado persistido em `data/tickets.json`.
- **Resultado:** **APROVADO**.

### Teste 3 — Informações insuficientes
- **Cenário fictício:** Cliente não consegue explicar claramente o problema da compra.
- **Resultado observado:**
  - IA realizou perguntas complementares mantendo o contexto.
  - Limite de 3 perguntas respeitado.
  - Categoria não definida (`null`).
  - Setor não definido (`null`).
  - Status do chamado: `TRIAGEM_MANUAL`
  - Investigação: `ENCAMINHADA_TRIAGEM_MANUAL`
  - Revisão humana: `PENDENTE`.
- **Resultado:** **APROVADO**.

---

## 3. Auditoria 2.6 — Duplicidade de Chamados

Durante o teste controlado, foram observados dois chamados com mensagens equivalentes e timestamps muito próximos para o mesmo usuário Telegram:

- `cdfc3089-0c59-428f-85b4-3b49d568d3aa`
- `963f5e6d-281e-4fe5-95e5-209c69cff382`

**Causa operacional identificada pela auditoria:** forte evidência de processamento duplicado por duas instâncias do backend NestJS executando simultaneamente com o mesmo token do Telegram e gravando no mesmo `data/tickets.json` (diferença de 7 ms na criação dos chamados, 524 ms na segunda mensagem e 250 ms na terceira). Não houve comprovação direta da identidade histórica de ambos os processos após o encerramento.

**Medida operacional adotada:**
- Encerramento da instância duplicada.
- Confirmação de apenas uma instância executável do backend.
- Naquele momento da homologação, a porta `3010` estava associada ao processo `PID 19748` (registro pontual, não permanente).

---

## 4. Evolução Implementada — Atendimento Operacional (Missões 3.2 a 3.6)

Após a homologação inicial do canal Telegram (Missões 2–2.7), foram implementadas e validadas por testes automatizados as seguintes capacidades operacionais:

### 4.1 Atribuição de chamados (Missão 3.2.2)
- Endpoint: `PATCH /tickets/:id/assign` com `AssignTicketDto` (`responsavel`).
- Reutiliza `TicketStateMachineService.transition(statusAtual, 'ATRIBUIDO')`.
- Estados permitidos: `APROVADO`, `CORRIGIDO`, `CLASSIFICADO_MANUALMENTE` e `AGUARDANDO_CLIENTE`.
- Estados pré-revisão humana, `CONCLUIDO` e reatribuição de `ATRIBUIDO` são rejeitados com `BadRequestException`; chamado inexistente retorna `NotFoundException`.
- Aplica `trim()` no responsável e preserva os demais dados e histórico; não adiciona `dataAtribuicao` à interface `TicketAssignment`.

### 4.2 Registro de respostas do atendente (Missão 3.3.2)
- Endpoint: `POST /tickets/:id/agent-responses` com `AgentResponseDto` (`mensagem`).
- Permitido apenas em `ATRIBUIDO` e `AGUARDANDO_CLIENTE`, exigindo `atribuicao.realizada === true` e `atribuicao.responsavel` não vazio após `trim()`.
- Demais estados são rejeitados com `BadRequestException`.
- Acrescenta `TicketMessage` com `id` (UUID), `remetente: 'ATENDENTE'`, `conteudo` normalizado com `trim()` e `dataHora` ISO, preservando histórico, status, revisão humana e atribuição.

### 4.3 Envio de resposta humana pelo Telegram (Missão 3.4.2)
- Endpoint: `POST /tickets/:id/agent-responses/telegram` em `TelegramAgentResponsesController` (mantendo `TicketsService` desacoplado do `TelegramModule`).
- **Persistência antes do envio:** executa `TicketsService.addAgentResponse()` e grava no JSON **antes** de acionar `TelegramService.sendAgentMessage()`.
- Localiza a conversa pelo índice reverso em memória `ticketSessions` (`ticketId -> TelegramSession`) em `TelegramSessionService`.
- Controla deduplicação na mesma instância via `sentAgentMessageIds` (`messageId`).
- Em caso de falha no Telegram, **não reverte** o histórico persistido e retorna `telegramEntregue: false` com `telegramMotivo` (`DUPLICADO`, `SESSAO_NAO_ENCONTRADA` ou `FALHA_ENVIO`). Logs registram apenas `ticketId` e `error.name`.

### 4.4 Codificação UTF-8 e teste de regressão (Missões 3.5 e 3.6)
- Na investigação do ticket `858e2933-9774-4d7c-9e4b-2f2001b514c0` (Missão 3.5), confirmou-se que o backend lê e grava em UTF-8; a corrupção de acentos (`U+FFFD`) ocorreu no cliente HTTP Windows PowerShell 5.1 ao enviar strings sem codificação explícita em bytes UTF-8 (`[System.Text.Encoding]::UTF8.GetBytes($json)` + `charset=utf-8`).
- Adicionado teste automatizado de regressão em `src/tickets/repositories/json-tickets.repository.spec.ts` (Missão 3.6) validando a preservação exata de `Olá, solicitação, Logística, atualização, você`, `áãçéêíóôú` e `📦 🚚 ✅`.

---

## 5. Limitações Conhecidas

1. Sessões Telegram, índice reverso `ticketId -> sessão`, updates processados (`update_id`), respostas pendentes (`pendingReplies`) e controle de deduplicação de respostas humanas (`sentAgentMessageIds`) mantidos apenas em memória.
2. Associação entre usuário Telegram, chamado e `chatId` perdida após reinicialização do servidor (impedindo envio proativo pelo Telegram para chamados anteriores ao reinício).
3. Ausência de coordenação/lock automático entre múltiplas instâncias.
4. Risco de duplicidade se duas instâncias utilizarem o mesmo token.
5. Ausência de autenticação real de clientes e atendentes.
6. Proibição de acesso a pedidos e dados reais nesta fase.
7. Ausência de endpoint de conclusão operacional (`CONCLUIDO`) e reabertura de chamados pelo Telegram.
8. Persistência atual dos chamados em arquivo JSON (`data/tickets.json`), sem banco de dados relacional.
9. Clientes HTTP no Windows PowerShell 5.1 precisam enviar corpos JSON explicitamente como bytes UTF-8 para evitar corrupção de acentos/emojis.

---

## 6. Procedimento Operacional para Testes Locais

- Manter **apenas uma instância** do NestJS com Long Polling habilitado.
- Manter `TELEGRAM_BOT_TOKEN` exclusivamente em variável de ambiente (nunca commitar `.env`).
- Habilitar explicitamente `TELEGRAM_POLLING_ENABLED=true`.
- Porta local utilizada na homologação: `3010`.
- Antes de iniciar novos testes, verificar processos Node ativos e a porta em uso (no PowerShell: `Get-Process node`).
- Nunca executar dois consumidores de Long Polling com o mesmo token.
- No PowerShell 5.1, ao enviar requisições com acentos ou emojis, usar `[System.Text.Encoding]::UTF8.GetBytes($json)` e `Content-Type: application/json; charset=utf-8`.

---

## 7. Checklist de Homologação

### Aprovados (homologação controlada local / testes automatizados)
- [x] Primeiro contato (`/start`).
- [x] Criação de chamado.
- [x] Classificação de entrega (`ENTREGA` / `LOGISTICA`).
- [x] Investigação complementar com contexto.
- [x] Limite de 3 perguntas.
- [x] Encaminhamento para `TRIAGEM_MANUAL`.
- [x] Persistência em JSON (`data/tickets.json`).
- [x] Revisão humana obrigatória (`PENDENTE`).
- [x] Sanitização de logs e proteção de token.
- [x] Controle operacional de instância única (procedimento definido).
- [x] Atribuição inicial de chamados (`PATCH /tickets/:id/assign`, Missão 3.2.2 — validado por testes automatizados).
- [x] Registro de respostas humanas (`POST /tickets/:id/agent-responses`, Missão 3.3.2 — validado por testes automatizados).
- [x] Envio humano pelo Telegram com persistência prévia e deduplicação em memória (`POST /tickets/:id/agent-responses/telegram`, Missão 3.4.2 — validado por testes automatizados).
- [x] Teste de regressão UTF-8 no `JsonTicketsRepository` (Missão 3.6).

### Pendentes
- [ ] Persistência do vínculo Telegram ↔ chamado (`chatId` / `telegramUserId`) e deduplicação entre reinicializações.
- [ ] Lock/coordenação automática para impedir múltiplas instâncias de polling.
- [ ] TTL/limite de tamanho para conjuntos em memória (`processedUpdateIds`, `sentAgentMessageIds`).
- [ ] Endpoint/fluxo de conclusão operacional (`CONCLUIDO`) pelo atendente e notificação pelo Telegram.
- [ ] Testes unitários dedicados para `TelegramAgentResponsesController`.

### Não implementados (mantidos fora do escopo desta fase)
- [ ] Autenticação e autorização real de clientes e atendentes.
- [ ] Acesso a pedidos e dados reais.
- [ ] Reatribuição de chamados já em `ATRIBUIDO`.
- [ ] Reabertura de chamados em `CONCLUIDO`.
- [ ] Banco de dados relacional e migrations.

---

## 8. Parecer Final

**HOMOLOGAÇÃO FUNCIONAL CONTROLADA CONCLUÍDA COM RESSALVAS.**

A integração Telegram e o atendimento operacional básico estão validados exclusivamente para ambiente local controlado com bot de testes e dados fictícios. **Não estão autorizados para produção ou uso com dados reais de clientes.**
