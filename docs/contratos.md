# Contratos entre módulos e HTTP — Suporte IA

> Atualizado com os contratos implementados nas Missões 2 e 3.2–3.6. **Aprovação para produção não concedida.**

## 1. Objetivo

Definir os formatos de comunicação entre os módulos `Tickets`, `AI`, `Routing` e `Telegram`, bem como os contratos HTTP expostos pela aplicação.

## 2. Entrada para investigação da IA (`InvestigationService`)

`TicketsService` aciona `InvestigationService.decide(mensagem, historico, perguntasRealizadas, perguntasAnteriores)`:

- `mensagem`: mensagem atual do cliente (separada do histórico anterior).
- `historico`: lista cronológica de mensagens anteriores (vazia se não houver).
- `perguntasRealizadas`: inteiro entre `0` e `3`.
- `perguntasAnteriores`: perguntas já enviadas pela IA (usado para bloquear repetição).

## 3. Resposta estruturada da investigação (`InvestigationDecision`)

Validada com Zod (`InvestigationDecisionSchema`):

```json
{
  "decisao": "CONCLUIR",
  "analise": {
    "categoria": "ENTREGA",
    "confianca": 0.96,
    "justificativa": "O cliente relata atraso na entrega.",
    "resumo": "Cliente relata atraso no pedido."
  },
  "pergunta": null,
  "informacoesFaltantes": [],
  "motivoTriagem": null
}
```

Valores de `decisao`:
- `CONCLUIR`: exige `analise` com `categoria` válida (não nula).
- `PERGUNTAR`: exige `pergunta` não repetida e respeita o limite máximo de 3 perguntas.
- `TRIAGEM_MANUAL`: exige `motivoTriagem` e encaminha o chamado para análise humana.

A IA não decide o setor responsável, não aprova revisões e não executa ações em pedidos.

## 4. Encaminhamento (`RoutingService`)

`RoutingService.suggest(categoria)` recebe uma `TicketCategory` validada e retorna `RoutingResult`:

```json
{
  "setor": "LOGISTICA",
  "justificativa": "O chamado está relacionado à entrega."
}
```

| Categoria | Setor |
|---|---|
| ENTREGA | LOGISTICA |
| PAGAMENTO | FINANCEIRO |
| TROCA_DEVOLUCAO | POS_VENDA |
| CANCELAMENTO | ATENDIMENTO |
| PRODUTO | SUPORTE_PRODUTOS |
| OUTROS | TRIAGEM_MANUAL |

## 5. Revisão humana obrigatória (`HumanReview`)

- Todo chamado concluído pela investigação (`AGUARDANDO_REVISAO_HUMANA`) ou encaminhado (`TRIAGEM_MANUAL`) recebe `revisaoHumana` com `obrigatoria: true` e `status: 'PENDENTE'`.
- Decisões permitidas em `PATCH /tickets/:id/review`: `APROVAR`, `CORRIGIR` e `CLASSIFICAR_MANUALMENTE`.
- Falhas da IA ou respostas inválidas encaminham automaticamente para `TRIAGEM_MANUAL`.
- A revisão humana não atribui o chamado automaticamente.

## 6. Atribuição de chamado (`TicketAssignment`)

```json
{
  "realizada": true,
  "responsavel": "Atendente João"
}
```

- Contrato atual **não** inclui `dataAtribuicao`.
- Transição controlada exclusivamente por `TicketStateMachineService.transition(statusAtual, 'ATRIBUIDO')`.
- Estados aceitos: `APROVADO`, `CORRIGIDO`, `CLASSIFICADO_MANUALMENTE` e `AGUARDANDO_CLIENTE`.
- Estados pré-revisão, `CONCLUIDO` e reatribuição (`ATRIBUIDO -> ATRIBUIDO`) retornam `400 Bad Request`.

## 7. Mensagens do chamado (`TicketMessage`)

```json
{
  "id": "uuid",
  "remetente": "ATENDENTE",
  "conteudo": "Estamos verificando sua entrega.",
  "dataHora": "2026-12-29T00:00:00.000Z"
}
```

- Remetentes permitidos (`TicketMessageSender`): `'CLIENTE' | 'IA' | 'ATENDENTE'`.
- Persistência em UTF-8 via `JsonTicketsRepository` (`data/tickets.json`), com preservação de acentos e emojis validada por teste de regressão.

## 8. Endpoints HTTP

| Método | Rota | DTO / Corpo | Comportamento |
|---|---|---|---|
| `POST` | `/tickets` | `CreateTicketDto` (`cliente`, `mensagem`, `historico?`) | Cria chamado e inicia investigação pela IA. |
| `GET` | `/tickets` | — | Lista todos os chamados persistidos. |
| `GET` | `/tickets/:id` | — | Consulta um chamado por ID (`404` se inexistente). |
| `POST` | `/tickets/:id/responses` | `CustomerResponseDto` (`resposta`) | Registra resposta do cliente e continua investigação. |
| `PATCH` | `/tickets/:id/review` | `ReviewTicketDto` (`decisao`, `responsavel`, `categoria?`, `setor?`) | Registra revisão humana obrigatória. |
| `PATCH` | `/tickets/:id/assign` | `AssignTicketDto` (`responsavel`) | Atribui chamado aprovado/revisado a um responsável (`trim()`). |
| `POST` | `/tickets/:id/agent-responses` | `AgentResponseDto` (`mensagem`) | Registra resposta `ATENDENTE` (exige `ATRIBUIDO` ou `AGUARDANDO_CLIENTE` com atribuição válida; não altera status). |
| `POST` | `/tickets/:id/agent-responses/telegram` | `AgentResponseDto` (`mensagem`) | Persiste a resposta antes via `TicketsService.addAgentResponse()` e tenta enviar ao Telegram via `TelegramService.sendAgentMessage()`. Retorna `telegramEntregue` e, quando `false`, `telegramMotivo` (`DUPLICADO`, `SESSAO_NAO_ENCONTRADA` ou `FALHA_ENVIO`). |

## 9. Contrato do canal Telegram (`TelegramModule`)

- Recebe apenas conversas privadas (`chat.type === 'private'`).
- `/start` envia boas-vindas sem criar chamado.
- Polling só inicia se `TELEGRAM_BOT_TOKEN` estiver definido e `TELEGRAM_POLLING_ENABLED === 'true'`.
- Estado em memória (`TelegramSessionService`): sessões por `telegramUserId`, índice reverso `ticketId -> sessão`, `processedUpdateIds`, `pendingReplies` e `sentAgentMessageIds` — perdido ao reiniciar o servidor.

## 10. Responsabilidade final e limitações

- A IA interpreta e sugere; o Node.js valida e aplica regras; o atendente humano decide e responde.
- Limitações atuais: sem autenticação real, sem banco de dados relacional, sem coordenação multi-instância e sem acesso a pedidos ou dados reais de clientes.