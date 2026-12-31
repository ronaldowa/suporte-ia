
# Checklist Oficial de Conclusão do MVP — Suporte IA

**Projeto:** Suporte IA
**Repositório:** `ronaldowa/suporte-ia`
**Branch de referência:** `main`
**Commit de referência:** `dcb3c6d`
**Data da atualização:** 28/12/2026
**Status:** Desenvolvimento funcional, avaliação de qualidade e homologação funcional V1 concluídos. Aprovação para produção não concedida.

---

## 1. Objetivo

Este documento estabelece os critérios verificáveis para acompanhar a conclusão do MVP Suporte IA.

A avaliação considera o escopo funcional aprovado em `docs/escopo-mvp.md`, a arquitetura descrita em `docs/arquitetura.md`, os contratos documentados em `docs/contratos.md`, as evidências de implementação e testes, os resultados da avaliação de qualidade da IA e a homologação funcional da versão 1.

O percentual funcional representa a conclusão das funcionalidades previstas no escopo atual. Não representa homologação comercial, certificação de segurança, prontidão para produção ou garantia de precisão da inteligência artificial.

## 2. Checklist funcional

| ID | Funcionalidade | Evidência | Status |
|---|---|---|---|
| F01 | Receber chamados | Tickets Controller, DTO e testes E2E | [x] |
| F02 | Classificar mensagens utilizando IA | AI Module e InvestigationService | [x] |
| F03 | Resumir histórico do cliente | Contrato de análise e investigação | [x] |
| F04 | Validar classificação com regras Node.js | Schemas Zod e regras de decisão | [x] |
| F05 | Sugerir setor responsável | RoutingService e testes | [x] |
| F06 | Solicitar revisão humana quando necessário | HumanReviewService e máquina de estados | [x] |
| F07 | Permitir aprovação ou correção humana | TicketsService e testes de revisão | [x] |

**Resultado funcional: 7/7 entregas concluídas — 100%.**

Esse resultado considera exclusivamente as funcionalidades previstas no escopo atual. Não representa conclusão de funcionalidades futuras ou prontidão para produção.

## 3. Qualidade técnica

### 3.1. Testes automatizados da aplicação

| Verificação | Resultado | Status |
|---|---:|---|
| Testes unitários | 123 aprovados | [x] |
| Testes E2E | 10 aprovados | [x] |
| Total de testes apresentados | 133 aprovados | [x] |
| Falhas nas execuções apresentadas | 0 | [x] |

A execução E2E foi realizada separadamente utilizando `vitest.e2e.config.ts`.

Os registros de erro da InvestigationService observados durante os testes correspondem a cenários de falha simulada da IA. Os testes foram aprovados e confirmaram o encaminhamento para triagem manual.

### 3.2. Validações de código

| Verificação | Evidência | Status |
|---|---|---|
| TypeScript | `npx tsc --noEmit` | [x] |
| Build | `npm run build` | [x] |
| Lint | `npm run lint` — Oxlint sem avisos ou erros | [x] |
| Configuração de testes unitários | `vitest.config.ts` | [x] |
| Configuração de testes E2E | `vitest.e2e.config.ts` | [x] |

### 3.3. Cobertura de testes

Resultado da última execução registrada de `npx vitest run --coverage`:

| Métrica | Resultado |
|---|---:|
| Statements | 94,18% |
| Branches | 84,21% |
| Functions | 100% |
| Lines | 94,09% |

Observação: os DTOs `CreateTicketDto` e `CustomerResponseDto` apresentam 0% no relatório V8, apesar de possuírem testes funcionais com `class-validator`.

A auditoria identificou:

- CreateTicketDto: 8 testes.
- CustomerResponseDto: 4 testes.
- ReviewTicketDto: 11 testes.

**Total: 23 cenários de validação dos DTOs.**

A diferença de contabilização dos decorators não foi tratada como ausência de testes. Não foram criados testes artificiais para elevar a cobertura.

## 4. Avaliação da qualidade da IA

A avaliação foi realizada utilizando uma base de 30 chamados fictícios, com cinco casos para cada categoria:

- ENTREGA
- PAGAMENTO
- TROCA_DEVOLUCAO
- CANCELAMENTO
- PRODUTO
- OUTROS

A execução utilizou o modelo configurado para a avaliação e registrou os resultados em um arquivo de execução imutável.

### 4.1. Indicadores quantitativos

| ID | Indicador | Resultado | Meta ou referência | Situação |
|---|---|---:|---|---|
| I01 | Precisão da classificação | 14/15 — 93,33% | Meta ≥ 90% | [x] |
| I02 | Precisão do encaminhamento | 12/13 — 92,31% | Meta ≥ 90% | [x] |
| I03 | Qualidade dos resumos presentes | 171/176 — 97,16% | Avaliação humana, máximo 8 pontos | [x] |
| I04 | Tempo de triagem | Média de 1.917,77 ms | Medição registrada | [x] |

Os denominadores de I01 e I02 consideram apenas os casos válidos para cada indicador. Os casos não elegíveis para avaliação de encaminhamento foram excluídos conforme os critérios do protocolo.

### 4.2. Qualidade dos resumos — I03

A avaliação humana dos resumos apresentou:

| Métrica | Resultado |
|---|---:|
| Casos avaliados | 30 |
| Resumos presentes | 22 |
| Resumos ausentes | 8 |
| Pontuação obtida nos resumos presentes | 171/176 |
| Percentual de pontuação | 97,16% |
| Média por resumo presente | 7,77/8 |
| Taxa de falha na geração | 26,67% |

Os oito resumos ausentes foram mantidos como falhas de geração.

Eles não receberam pontuação fictícia e não foram incluídos no cálculo da média de qualidade dos resumos presentes.

Portanto, a pontuação de 97,16% não representa a taxa de sucesso de geração de resumos em todos os 30 chamados.

### 4.3. Tempo de triagem — I04

Resultados registrados na execução:

| Métrica | Resultado |
|---|---:|
| Tempo médio | 1.917,77 ms |
| Tempo mediano | 1.726,50 ms |
| Tempo mínimo | 1.189,06 ms |
| Tempo máximo | 3.341,22 ms |

Esses valores representam os tempos medidos na execução de avaliação. Não constituem garantia de desempenho em produção.

### 4.4. Auditoria humana das decisões — I05

Após a execução automatizada, foi realizada uma auditoria humana de 12 divergências entre resultados da IA e referências originais.

A auditoria identificou:

- 7 decisões da IA consideradas inadequadas.
- 5 referências originais consideradas inadequadas.
- 23 decisões adequadas em 30 casos após a revisão das referências.

**Resultado revisado: 23/30 — 76,67%.**

Esse resultado corresponde à avaliação após auditoria humana das divergências. Não representa uma nova execução da IA.

O indicador I05 complementa a avaliação de qualidade e deve ser interpretado separadamente dos indicadores de classificação e encaminhamento.

### 4.5. Falhas técnicas da execução

| Verificação | Resultado |
|---|---:|
| Casos avaliados | 30 |
| Decisões válidas | 30 |
| Falhas técnicas registradas | 0 |

A ausência de falhas técnicas na execução não significa ausência de erros de classificação, encaminhamento ou geração de resumos.

### 4.6. Testes automatizados do avaliador

A suíte específica de avaliação de qualidade foi executada com:

| Verificação | Resultado |
|---|---:|
| Arquivos de teste | 3 |
| Testes aprovados | 32 |
| Falhas | 0 |

Os testes verificam o comportamento do avaliador, dos validadores e da avaliação humana dos resumos.

## 5. Homologação funcional V1

A homologação funcional foi concluída em 28/12/2026, utilizando o console PowerShell para simular interações de clientes e decisões de atendentes.

Foram executados cinco cenários:

| Cenário | Comportamento avaliado | Resultado |
|---|---|---|
| Carlos | Problema de entrega, classificação e aprovação humana | Aprovado |
| Mariana | Cobrança duplicada e encaminhamento financeiro | Aprovado |
| Pedro | Investigação conversacional e classificação após esclarecimento | Aprovado |
| Fernanda | Investigação conversacional e classificação de troca/devolução | Aprovado |
| Roberto | Limite de perguntas e encaminhamento para triagem manual | Aprovado |

Os cenários validaram:

- Criação de chamados.
- Investigação inicial pela IA.
- Solicitação e registro de respostas do cliente.
- Continuidade da investigação.
- Classificação e sugestão de encaminhamento.
- Aprovação humana.
- Triagem manual quando não há informações suficientes.
- Persistência e consulta posterior dos resultados.

**Resultado: 5/5 cenários homologados.**

A homologação funcional não comprova cobertura de todas as situações possíveis de atendimento nem representa aprovação para produção.

O relatório completo está registrado em `docs/homologacao-funcional-v1.md`.

## 6. Recursos fora do escopo atual e oportunidades futuras

Os itens abaixo não são considerados pendências obrigatórias para a conclusão das sete funcionalidades originais do MVP:

- PostgreSQL e migrations de produção.
- Frontend administrativo.
- Autenticação e autorização.
- WebSocket e atualizações em tempo real.
- Integrações com WhatsApp e transportadoras.
- Base externa de conhecimento.
- Deploy e operação em produção.

Também foram identificadas oportunidades de evolução para uma futura versão 2:

| Prioridade | Evolução proposta |
|---|---|
| Alta | Implementar atribuição operacional de chamados a atendentes |
| Alta | Integrar a aplicação aos sistemas de pedidos do ecommerce |
| Média | Permitir complementação de informações pela equipe humana |
| Média | Implementar registro da resolução do atendimento |
| Média | Implementar acompanhamento do ciclo de vida do chamado |

A aprovação da revisão humana na V1 representa uma decisão sobre classificação e encaminhamento. Não significa que o chamado tenha sido atribuído operacionalmente ou que o problema do cliente tenha sido resolvido.

Essas evoluções deverão ser avaliadas e priorizadas em um novo ciclo de desenvolvimento, sem alterar retroativamente o escopo homologado da V1.

## 7. Critérios para encerramento do MVP

| Critério | Situação |
|---|---|
| Sete funcionalidades do escopo implementadas | [x] |
| Testes unitários aprovados | [x] |
| Testes E2E aprovados | [x] |
| TypeScript aprovado | [x] |
| Build aprovado | [x] |
| Lint aprovado | [x] |
| Avaliação dos indicadores de qualidade concluída | [x] |
| Auditoria humana das divergências concluída | [x] |
| Avaliação humana dos resumos concluída | [x] |
| Homologação funcional V1 concluída | [x] |
| Aprovação para produção | [ ] |

A conclusão funcional das sete entregas originais está registrada como 100%.

A avaliação de qualidade e a homologação funcional da V1 também foram concluídas.

A aprovação para produção permanece pendente e não está implicitamente concedida por este documento.

## 8. Referência técnica e histórico

**Commit de referência:** `dcb3c6d feat: complete AI quality evaluation milestone`.

**Documentação relacionada:**

- `docs/escopo-mvp.md`
- `docs/arquitetura.md`
- `docs/contratos.md`
- `docs/ciclo-conversacional-v2.md`
- `docs/etapa-3-contrato-http.md`
- `docs/avaliacao-ia/protocolo-avaliacao.md`
- `docs/avaliacao-ia/dataset-avaliacao.json`
- `docs/avaliacao-ia/relatorio-consolidado.md`
- `docs/avaliacao-ia/avaliacao-resumos.json`
- `docs/homologacao-funcional-v1.md`

**Resultado da execução de avaliação:**
`docs/avaliacao-ia/resultados/execucao-2026-12-27T22-34-03-735Z.json`.

**Observação sobre o estado do repositório:** o histórico de trabalho registra a preservação de um backup local não rastreado pelo Git: `test/app.e2e-spec.ts.pre-ai-model.bak`. Esse arquivo não faz parte dos registros versionados.

---

## 9. Conclusão

As sete funcionalidades previstas no escopo funcional do MVP Suporte IA estão implementadas.

As verificações técnicas registradas foram aprovadas, a avaliação de qualidade da IA foi concluída e a homologação funcional da versão 1 foi encerrada com cinco cenários simulados aprovados.

Os resultados quantitativos, as limitações observadas e as oportunidades de evolução estão documentados.

**Status final:** desenvolvimento funcional, avaliação de qualidade e homologação funcional V1 concluídos.

A aprovação para produção não foi concedida. As evoluções operacionais identificadas ficam registradas para planejamento de uma futura versão 2.

---

## 10. Atualização de acompanhamento — Missões 2 e 3 (29/12/2026)

> O histórico da V1 nas seções 1 a 9 foi preservado integralmente. Esta seção registra as evoluções implementadas posteriormente, sem conceder aprovação para produção.

| Missão | Entrega | Estado | Evidência principal |
|---|---|---|---|
| 2 – 2.7 | Integração Telegram (Long Polling condicional, `/start`, investigação, revisão humana obrigatória, sanitização de logs e idempotência em memória) | [x] Homologada localmente com ressalvas | `src/telegram/`, `docs/homologacao-telegram-v2.md` |
| 3.2.2 | Atribuição inicial de chamados (`PATCH /tickets/:id/assign`) | [x] Implementada e testada | `AssignTicketDto`, `TicketsService.assign()` |
| 3.3.2 | Registro de respostas humanas (`POST /tickets/:id/agent-responses`) | [x] Implementada e testada | `AgentResponseDto`, `TicketsService.addAgentResponse()` |
| 3.4.2 | Envio de resposta humana pelo Telegram com persistência prévia e deduplicação em memória (`POST /tickets/:id/agent-responses/telegram`) | [x] Implementada e testada | `TelegramAgentResponsesController`, `TelegramService.sendAgentMessage()`, índice reverso em `TelegramSessionService` |
| 3.5 – 3.6 | Auditoria UTF-8 (causa identificada no cliente PowerShell 5.1) e teste automatizado de regressão com acentos e emojis | [x] Concluída | `src/tickets/repositories/json-tickets.repository.spec.ts` |

### Validações mais recentes registradas

- Testes unitários: **222 aprovados** em `npm test` (23 arquivos na Missão 3.4.2) + novo teste de regressão UTF-8 aprovado em `json-tickets.repository.spec.ts` (11/11 na Missão 3.6).
- Lint (`npm run lint`): **0 warnings e 0 errors** (56 arquivos).
- Build (`npm run build`): **aprovado**.

### Limitações e pendências obrigatórias antes de produção

- [ ] Autenticação e autorização real de clientes e atendentes.
- [ ] Banco de dados relacional e migrations (persistência atual em `data/tickets.json`).
- [ ] Persistência de sessões Telegram, índice reverso `ticketId -> sessão` e chaves de deduplicação (atualmente em memória, perdidos no reinício).
- [ ] Lock/coordenação automática de instância única para o Long Polling.
- [ ] Integração com pedidos e dados reais (proibida até a implementação de autenticação).
- [ ] Conclusão operacional (`CONCLUIDO`) e reabertura de chamados.
- [ ] Aprovação formal para produção (**NÃO CONCEDIDA**).

---

## 11. Controle de acompanhamento — Missões da Avaliação de Qualidade da IA (Missões 4.x)

> Controle operacional regido pela Skill `project-execution-planning`. O histórico das seções 1 a 10 permanece preservado integralmente. **Aprovação para produção não concedida.**

### 11.1 Mapa de estados das Missões 4.x

| Missão | Descrição | Estado Oficial | Observação / Governança |
|---|---|---|---|
| **4.1** | Auditoria da avaliação de qualidade da IA | `CONCLUIDA` | Relatório entregue e sequência autorizada pelo usuário |
| **4.2.1** | Alinhamento metodológico | `CONCLUIDA` | 5 decisões metodológicas aprovadas pelo usuário |
| **4.2.2.1** | Atualização documental (Protocolo v1.5, Errata v1.0.1, Skill) | `CONCLUIDA` | Auditoria final aprovada pelo usuário |
| **4.2.3** | Auditoria do Dataset v2.0.0 e do Avaliador I05 | `CONCLUIDA` | Pareceres de `software-architect` e `suporte-ia-engineer`; decisões de `ENT-004`, `PRO-001` e `TRIAGEM_MANUAL` pré-limite aprovadas |
| **4.2.4** | Atualização metodológica para Protocolo v1.6 e Skill | `CONCLUIDA` | Consolidada e refinada pela MISSÃO 4.2.4.1 |
| **4.2.4.1** | Correção da classificação I03, separação de taxas e confirmação final de `NAO_APLICAVEL_CONTRATO` | `CONCLUIDA` | **Aprovação formal concedida pelo usuário em 30/12/2026** (`AGUARDANDO_APROVACAO_FINAL` → `CONCLUIDA`) |
| **4.2.5** *(Etapa 2)* | Congelamento v1.0.0 e criação do Dataset v2.0.0 | `CONCLUIDA` | **Aprovação formal concedida pelo usuário em 30/12/2026** (`AGUARDANDO_APROVACAO_FINAL` → `CONCLUIDA`) |
| **4.2.6** *(Etapa 3)* | Contratos (`types.ts`) e validador pré-execução de dataset | `CONCLUIDA` | **Aprovação formal concedida pelo usuário em 30/12/2026** (`AGUARDANDO_APROVACAO_FINAL` → `CONCLUIDA`; parecer `software-architect`: `APROVADA`) |
| **4.2.7** *(Etapa 4)* | Correção do Avaliador I05, `erroExecucao`/`erroContrato` e testes | `CONCLUIDA` | **Aprovação formal concedida pelo usuário em 31/12/2026** (`AGUARDANDO_APROVACAO_FINAL` → `CONCLUIDA`; parecer `software-architect`: `APROVADA`) |
| **4.2.8** *(Etapa 5)* | Adequação de I03 (4+1 estados) e rastreabilidade §10.3 no `runner.ts` | `PLANEJADA` | Dependência `4.2.7 CONCLUIDA` satisfeita; aguarda aprovação do planejamento e autorização explícita de execução |
| **4.2.9** *(Etapa 6)* | Execução real v2.0.0 (OpenAI), avaliação humana e meta formal de I05 | `PLANEJADA` | Depende de 4.2.5–4.2.8 `CONCLUIDA` + autorização explícita de chamadas à OpenAI |

### 11.2 Registro formal de conclusão — MISSÃO 4.2.4.1

- **Missão:** `4.2.4.1` — Correção da classificação I03 e verificação final das ressalvas (Protocolo v1.6 e Skill `ai-quality-evaluation`).
- **Decisão formal do usuário:** `APROVADA` em **30/12/2026**.
- **Transição de estado:** `AGUARDANDO_APROVACAO_FINAL` → `CONCLUIDA`.
- **Escopo concluído (preservado sem alterações nesta etapa):**
  - Distinção formal entre falha de execução (`erroExecucao`) e violação de contrato estruturado em decisão obtida (`erroContrato`), eliminando a ambiguidade entre `AUSENTE_INDEVIDO` e `NAO_AVALIADO_FALHA_TECNICA`.
  - Separação conceitual entre `taxaFalhaExecucao` (`erroExecucao`) e `taxaViolacaoContrato` (`erroContrato`), mantendo a taxa consolidada apenas como dado complementar acompanhado das duas parcelas.
  - Preservação dos 4 estados mutuamente exclusivos de I03 (`PRESENTE`, `PENDENTE_AVALIACAO_HUMANA`, `NAO_APLICAVEL_CONTRATO`, `AUSENTE_INDEVIDO`) + identificação separada `NAO_AVALIADO_FALHA_TECNICA`, com guardas explícitas de denominador zero (`não mensurado`).
  - Confirmação explícita de que `PERGUNTAR` sem pergunta e `TRIAGEM_MANUAL` sem motivo de triagem obtidos sem `erroExecucao` são `NAO_APLICAVEL_CONTRATO` exclusivamente para I03, registrados simultaneamente como `erroContrato` e nunca contabilizados como acerto em I05.
- **Critérios de aceite verificados e evidências da auditoria final:**
  - Revisão cruzada dos dois arquivos (`docs/avaliacao-ia/protocolo-avaliacao.md` e `.agents/skills/ai-quality-evaluation/SKILL.md`): `software-architect` (**APROVADO**) e `suporte-ia-engineer` (**APROVADO**).
  - Verificação de codificação UTF-8 sem BOM e sem `U+FFFD`: `protocolo-avaliacao.md` (`37.242` bytes, `BOM=False`, `29/12/2026 23:17`) e `SKILL.md` (`14.188` bytes, `BOM=False`, `29/12/2026 23:17`).
  - Escopo respeitado: nenhuma alteração em código, testes, dataset (`dataset-avaliacao.json`) ou registros históricos de 27/12/2026 (`execucao-2026-12-27T22-34-03-735Z.json`, `avaliacao-resumos.json`, `avaliacao-decisoes.json`).
  - Governança: nenhuma chamada externa à OpenAI ou Telegram, nenhuma leitura de `.env` e nenhuma operação Git executada.
- **Restrição de continuidade:** esta aprovação encerra formalmente a **MISSÃO 4.2.4.1** e **não** autoriza implementação técnica. A **MISSÃO 4.2.5 (Etapa 2)** permanece **`BLOQUEADA`** até autorização explícita e separada do usuário.

### 11.3 Registro de execução e validação — MISSÃO 4.2.5 (Etapas 4.2.5.1 a 4.2.5.6)

- **Missão:** `4.2.5` — Congelamento da baseline `v1.0.0` e construção do Dataset de Avaliação `v2.0.0`.
- **Estado atual:** `CONCLUIDA` *(aprovação formal concedida pelo usuário em **30/12/2026**; transição `AGUARDANDO_APROVACAO_FINAL` → `CONCLUIDA`)*.
- **Subetapas executadas e evidências registradas (30/12/2026):**
  - **4.2.5.1 (Preparação e proteção da baseline):** fotografia inicial do Git (`M src/main.ts`, `?? test/app.e2e-spec.ts.pre-ai-model.bak`, staging vazio), hash SHA-256 inicial do dataset `v1.0.0` e manifesto explícito de `93` arquivos monitorados (`TOTAL_ERROS = 0`).
  - **4.2.5.2 (Auditoria metodológica):** análise independente (`software-architect`) dos 7 casos pendentes (`PAG-003`, `CAN-004`, `PRO-003`, `PRO-004`, `TRD-004`, `PRO-005`, `TRD-003`) à luz do Protocolo v1.6.
  - **4.2.5.3 (Congelamento da baseline `v1.0.0`):** cópia bit-a-bit `docs/avaliacao-ia/dataset-avaliacao.v1.0.0.json` com três hashes idênticos (`original_inicial === original_posterior === copia_v1_0_0`).
  - **4.2.5.4 (Construção do Dataset `v2.0.0`):** atualização de `docs/avaliacao-ia/dataset-avaliacao.json` para `"versao": "2.0.0"` (`30` casos, `5`/categoria, `criteriosResumo: []` em não-`CONCLUIR`, `rubricaResumo.regraFalha` alinhada ao Protocolo v1.6) e criação de `docs/avaliacao-ia/CHANGELOG-dataset.md`.
  - **4.2.5.5 (Auditoria independente do Dataset `v2.0.0`):** parecer **`APROVADA_COM_RESSALVAS`** (`software-architect`), identificando apenas duas ressalvas de gravidade BAIXA (`R1` em `PRO-001` e `R2` em `rubricaResumo.regraFalha`).
  - **4.2.5.5-A (Correção das ressalvas R1 e R2):** remoção da expressão artificial `"modelo ficticio"` em `PRO-001` (preservando `"X200 Bluetooth"` e `CONCLUIR`) e explicitação da guarda `'não mensurado'` também para a taxa de falha de geração em `rubricaResumo.regraFalha`; `CHANGELOG-dataset.md` atualizado preservando o hash pré-correção `66D3D96A6A16661A2DD05E054693CCBF8931A447ECC67F3960387B1B8626FCC8`.
  - **4.2.5.5-B (Auditoria complementar R1 e R2):** parecer **`APROVADA`** (`software-architect`), sem divergências ou ressalvas remanescentes.
  - **4.2.5.6 (Validação técnica final):** parecer **`APROVADA`**, com integridade SHA-256 confirmada (`3/3 MATCH=True`), validação estrutural completa e suíte `npx vitest run scripts/avaliacao-ia/` aprovada (**`3` arquivos, `32/32` testes aprovados, `0` falhos**).
- **Decisões metodológicas aplicadas (`v2.0.0`):**
  - Da **4.2.3:** `ENT-004 → PERGUNTAR`; `PRO-001` com modelo explícito `"X200 Bluetooth"` mantendo `CONCLUIR / PRODUTO / SUPORTE_PRODUTOS`; preservação de contradição irresolvível antes do limite de 3 perguntas (`CAN-004`).
  - Da **4.2.5.2:** `PAG-003 → PERGUNTAR`; `CAN-004 → TRIAGEM_MANUAL` (Alt. A1, contradição persistente explícita); `PRO-003 → PERGUNTAR` (Alt. A, modelo do teclado); `PRO-004 → PERGUNTAR` (Alt. A, sem condicionalidade); `TRD-004 → PERGUNTAR` (Alt. A, sem condicionalidade); `PRO-005` e `TRD-003` mantendo `CONCLUIR` com justificativas reforçadas.
- **Distribuição e denominadores elegíveis confirmados (`v2.0.0`, Protocolo v1.6):**
  - `14 CONCLUIR`, `12 PERGUNTAR`, `4 TRIAGEM_MANUAL` (`30` casos, `5`/categoria, `30` IDs únicos).
  - **`I01 = 14`**, **`I02 = 12`** (`18` excluídos: `2 TRIAGEM_MANUAL` + `16 null`), **`I05 = 30`**.
- **Hashes SHA-256 finais verificados:**
  - `docs/avaliacao-ia/dataset-avaliacao.v1.0.0.json`: `380938FC5CAC88F4B266FC695061A4BE4E4FB9F65ECD9059724273D69B94A58C`
  - `docs/avaliacao-ia/dataset-avaliacao.json` (`v2.0.0`): `5DF71B4C75D2791335D4AEE61AC45A92EF91DCEE7EB42D5FD9CF7F8A25BA0385`
  - `docs/avaliacao-ia/CHANGELOG-dataset.md`: `FBAA35E22AF5A7B4CE58DF12C9ED1B267441089B32F2439D92F78F85E2A91C26`
- **Nota de rastreabilidade do baseline `v1.0.0` (auditoria complementar em 31/12/2026):**
  - `380938FC5CAC88F4B266FC695061A4BE4E4FB9F65ECD9059724273D69B94A58C`: arquivo original em working copy Windows, CRLF, `32.317` bytes.
  - `775BE00EC0378A08AC247A03A79231B00F00179F966076BC5EA4FE217E28AA10`: blob de origem no commit `92bde91`, LF.
  - `BE71F9717945BF288FC94533137E771C21AFBCEB2175F3274DE5E896520B8A28`: baseline `v1.0.0` efetivamente congelado no commit `0856b68`, LF.
  - `C078493EDB2935549575428559722714AF58B0B7F3D1642A63DA6E210DE429C7`: arquivo atual em disco.
  - **Conclusão:** as comparações realizadas identificaram igualdade semântica integral dos quatro JSONs. As diferenças de hash decorrem exclusivamente de representação de fim de linha e da remoção de uma quebra de linha em branco final. O hash `380938FC...` representa a versão original em disco, não os bytes exatos do baseline congelado em `0856b68`.
- **Ressalva explícita de escopo:** a base de avaliação (`Dataset v2.0.0`) foi construída e validada tecnicamente, mas **a qualidade do modelo de IA ainda não foi mensurada** com esta versão do dataset (nenhuma chamada real à OpenAI foi executada).
- **Pendências futuras registradas:**
  - Alinhamento de `scripts/avaliacao-ia/evaluator.ts` ao Protocolo v1.6 (correção do denominador de I05 para incluir `erroExecucao`, validação estrutural de contrato `erroContrato`, separação `taxaFalhaExecucao`/`taxaViolacaoContrato` e testes correspondentes) — previsto para as missões posteriores (`4.2.6–4.2.8`).
  - Execução real controlada com a OpenAI sobre a `v2.0.0`, avaliação humana dos resumos e definição da meta formal de I05 (`4.2.9`, mediante autorização explícita).
  - Aprovação para produção (**NÃO CONCEDIDA**).

### 11.4 Registro formal de conclusão — MISSÃO 4.2.6 (Etapa 3)

- **Missão:** `4.2.6` — Contratos (`types.ts`), constantes compartilhadas de fallback e validador pré-execução de dataset.
- **Decisão formal do usuário:** `APROVADA` em **30/12/2026** (`AGUARDANDO_APROVACAO_FINAL` → `CONCLUIDA`).
- **Escopo entregue (5 arquivos):**
  - `src/ai/constants/investigation-fallback.constants.ts` (criado — 5 literais exatos de `motivoTriagem`; `TECHNICAL_FALLBACK_REASONS` contendo exclusivamente os 2 fallbacks técnicos).
  - `src/ai/investigation.service.ts` (modificado — substituição dos 5 literais pelas constantes, sem alteração de lógica).
  - `scripts/avaliacao-ia/types.ts` (modificado — adições retrocompatíveis: `I03SummaryStatus`, `MeasuredMetric`, `ExecutionMetadata` §10.3 e campos opcionais de erro/taxas).
  - `scripts/avaliacao-ia/dataset-validator.ts` (criado — validação pura de enums, unicidade de `id` sem duplicar `eligibility`, mapeamento determinístico `categoriaEsperada ↔ setorEsperado`, consistência condicional I01/I02/I05/`PERGUNTAR`/`CONCLUIR`/`TRIAGEM_MANUAL` e separação `ERRO_DE_DADOS`).
  - `scripts/avaliacao-ia/dataset-validator.spec.ts` (criado — `11` testes, incluindo aprovação real do `dataset-avaliacao.json` v2.0.0: `14/12/18/30`).
- **Validações executadas:**
  - `npx vitest run src/ai/`: **4 arquivos, 31/31 testes aprovados**.
  - `npx vitest run scripts/avaliacao-ia/`: **4 arquivos, 43/43 testes aprovados** (após Opção A).
  - `npx tsc --noEmit`: **0 erros**.
  - `npm run lint` (`oxlint --type-aware src/ test/`): **0 warnings e 0 erros** (57 arquivos).
- **Auditoria independente (`software-architect`, READ-ONLY):** parecer inicial `APROVADA_COM_RESSALVAS` (2 achados `[MÉDIO]` e itens `[BAIXO]`), seguido de correção pontual autorizada (**Opção A**) e rechecagem final com parecer **`APROVADA`**.
- **Ressalva menor não bloqueante preservada:** manter futuramente um teste dedicado para `DECISAO_ESPERADA_INVALIDA` em `scripts/avaliacao-ia/dataset-validator.spec.ts`.
- **Restrição de continuidade:** esta aprovação **não** inicia a **MISSÃO 4.2.7**, que permanece `PLANEJADA` aguardando aprovação do planejamento e autorização explícita de execução.

### 11.5 Registro formal de conclusão — MISSÃO 4.2.7 (Etapa 4)

- **Missão:** `4.2.7` — Correção do Avaliador `I05`, separação `erroExecucao`/`erroContrato` e testes.
- **Decisão formal do usuário:** `APROVADA` em **31/12/2026** (`AGUARDANDO_APROVACAO_FINAL` → `CONCLUIDA`).
- **Escopo entregue (3 arquivos):**
  - `scripts/avaliacao-ia/types.ts` (`totalDecisoesElegiveis?: number` retrocompatível em `EvaluationResult`).
  - `scripts/avaliacao-ia/evaluator.ts` (reúso de `TECHNICAL_FALLBACK_REASONS`, `InvestigationDecisionSchema` e conjuntos de `dataset-validator.ts`; classificação mutuamente exclusiva `erroExecucao` vs. `erroContrato`; exceções em `investigate()` gerando observação rastreável vinculada ao `caso.id` e mantida nos denominadores elegíveis; campo legado `erro` não lido internamente; guardas `'não mensurado'` para denominador zero).
  - `scripts/avaliacao-ia/evaluator.spec.ts` (`19` testes cobrindo os 4 legados atualizados, fallbacks técnicos, guardrails legítimos, `CONCLUIR` sem categoria, violações estruturais, lote misto sem dupla contagem, dataset vazio e enums inválidos).
- **Validações executadas:**
  - `npx vitest run scripts/avaliacao-ia/`: **4 arquivos, 49/49 testes aprovados**.
  - `npx vitest run src/ai/`: **4 arquivos, 31/31 testes aprovados**.
  - `npx tsc --noEmit`: **0 erros**.
  - `npm run lint` (`oxlint --type-aware src/ test/`): **0 warnings e 0 erros** (57 arquivos).
- **Auditoria independente (`software-architect`, READ-ONLY):** parecer final **`APROVADA`** (0 `[CRÍTICO]`, 0 `[ALTO]`, 0 `[MÉDIO]`, 2 notas `[BAIXO]` não bloqueantes).
- **Notas `[BAIXO]` não bloqueantes preservadas (melhorias futuras, sem correção nesta missão):**
  1. Retorno `null`/`undefined` ou `decisao` fora de `DECISOES_VALIDAS` em mocks customizados (`evaluator.ts:L109-L144`) — avaliar tratamento defensivo na MISSÃO 4.2.8 para não confundir com `NAO_APLICAVEL_CONTRATO` em `I03`.
  2. Asserções explícitas `classificacoesCorretas === 0` e `encaminhamentosCorretos === 0` no teste das 6 violações estruturais (`C-RESUMO`, `evaluator.spec.ts:L698-L707`).
- **Restrição de continuidade:** esta aprovação **não** inicia a **MISSÃO 4.2.8**, que permanece `PLANEJADA` aguardando nova autorização do proprietário.
