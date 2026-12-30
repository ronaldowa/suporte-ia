# Protocolo de Avaliação da Qualidade da IA

**Projeto:** Suporte IA
**Versão:** 1.6
**Status:** Metodologia atualizada após auditoria do dataset v2.0.0 e do avaliador I05 (Missão 4.2.3)
**Dataset previsto:** 30 chamados fictícios

## 1. Objetivo

Estabelecer um método reproduzível para avaliar:

- A precisão da classificação produzida pela IA.
- A precisão dos encaminhamentos finais.
- A correção das decisões de investigação.
- A qualidade dos resumos.
- O tempo de processamento.
- A ocorrência de falhas técnicas.

A avaliação não altera automaticamente o comportamento do sistema.

Os resultados deverão permitir identificar erros de decisão, falhas técnicas, limitações operacionais e oportunidades de melhoria.

## 2. Escopo

A avaliação contempla cinco indicadores:

- I01 — Precisão da classificação.
- I02 — Precisão do encaminhamento final.
- I03 — Qualidade dos resumos.
- I04 — Tempo de processamento.
- I05 — Precisão da decisão de investigação.

Também será calculada uma taxa independente de falhas técnicas.

Serão utilizados inicialmente 30 chamados inteiramente fictícios, sem dados pessoais reais.

A avaliação deverá distinguir resultados obtidos com mocks daqueles obtidos com o modelo externo real.

I01 e I05 avaliam dimensões diferentes:

- I01 verifica se a categoria identificada está correta.
- I05 verifica se a decisão de investigação foi adequada às informações disponíveis.

Uma categoria correta não significa necessariamente que a investigação foi conduzida corretamente.

## 3. Composição do dataset

O dataset inicial terá cinco casos associados a cada categoria:

- ENTREGA
- PAGAMENTO
- TROCA_DEVOLUCAO
- CANCELAMENTO
- PRODUTO
- OUTROS

Os casos também deverão contemplar diferentes condições de investigação:

- Informações suficientes para conclusão.
- Informações insuficientes.
- Necessidade de pergunta complementar.
- Pergunta repetida.
- Limite de três perguntas atingido.
- Necessidade de triagem manual.
- Histórico com informações importantes.
- Informações contraditórias.
- Mais de uma intenção na mesma conversa.

A distribuição por categoria não obriga que todos os casos terminem em CONCLUIR. O comportamento esperado deverá ser definido individualmente.

A decisão de referência deverá ser estabelecida antes da execução da IA e deverá ser objetiva, fundamentada e reproduzível.

Referências condicionais ou ambíguas deverão ser revisadas antes de serem utilizadas no cálculo de I05.

## 4. Indicador I01 — Precisão da classificação

Mede a proporção de classificações corretas entre os casos cuja decisão de referência é CONCLUIR e que possuem categoria esperada.

**Fórmula:**

Precisão = classificações corretas / total de casos elegíveis para classificação × 100

O denominador deverá incluir todos os casos cuja referência exige uma classificação final, inclusive aqueles em que ocorreu falha técnica durante a execução.

Uma classificação será correta somente quando:

- A decisão obtida for CONCLUIR.
- A categoria retornada corresponder exatamente à categoria de referência.
- Não houver falha técnica identificada na execução.

Falhas técnicas e respostas inválidas não poderão ser contabilizadas como acertos.

Casos esperados como PERGUNTAR ou TRIAGEM_MANUAL legítima não serão contabilizados como classificações finais.

Casos classificados como OUTROS poderão participar normalmente do I01 quando a referência exigir CONCLUIR e apresentar categoria esperada.

Também serão registrados separadamente:

- Casos sem classificação.
- Categorias inválidas.
- Decisões inesperadas.
- Falhas técnicas.

A inclusão das falhas técnicas no denominador impede que a exclusão de execuções problemáticas aumente artificialmente a precisão.

## 5. Indicador I02 — Precisão do encaminhamento final

Mede a proporção de setores finais sugeridos corretamente em relação ao setor de referência.

**Fórmula:**

Precisão = encaminhamentos corretos / total de casos elegíveis para encaminhamento × 100

O denominador deverá incluir todos os casos cuja referência exige encaminhamento automático para um setor final, inclusive aqueles em que ocorreu falha técnica durante a execução.

O mapeamento de referência do sistema é:

| Categoria | Destino definido pela regra de negócio |
|---|---|
| ENTREGA | LOGISTICA |
| PAGAMENTO | FINANCEIRO |
| TROCA_DEVOLUCAO | POS_VENDA |
| CANCELAMENTO | ATENDIMENTO |
| PRODUTO | SUPORTE_PRODUTOS |
| OUTROS | TRIAGEM_MANUAL |

**Regra específica para TRIAGEM_MANUAL:**

TRIAGEM_MANUAL representa uma decisão de encaminhamento para análise humana, e não um setor final de atendimento.

Consequentemente:

- Casos com `setorEsperado` igual a `TRIAGEM_MANUAL` não serão considerados elegíveis para o I02.
- Esses casos continuarão fazendo parte do conjunto geral de avaliação.
- Quando a referência exigir CONCLUIR com categoria OUTROS, o caso continuará elegível para o I01.
- A decisão de classificação OUTROS deverá ser avaliada independentemente da decisão de encaminhamento para triagem humana.
- A quantidade de casos excluídos do denominador do I02 por terem TRIAGEM_MANUAL como destino esperado deverá ser informada no relatório.

A avaliação distinguirá três aspectos:

1. **Classificação da IA:** verifica se a categoria produzida corresponde à referência.
2. **Correção do mapeamento determinístico:** verifica se o RoutingService transforma cada categoria no setor definido pelas regras de negócio.
3. **Encaminhamento final:** verifica se o setor resultante da categoria produzida pela IA corresponde ao setor esperado, quando houver um setor final esperado.

A correção do mapeamento determinístico deverá ser validada pelos testes unitários do RoutingService.

A precisão do encaminhamento final será calculada considerando o resultado completo da classificação e do mapeamento.

Casos esperados como PERGUNTAR ou TRIAGEM_MANUAL legítima, sem setor final esperado, não exigem encaminhamento automático final e não entram no denominador de I02.

Falhas técnicas em casos elegíveis permanecem no denominador e não contam como acertos.

I01 e I02 não representam avaliações independentes da IA, pois o encaminhamento final depende da classificação.

## 6. Identificação e tratamento de falhas técnicas

A avaliação deverá distinguir decisões legítimas de contingências provocadas por falhas técnicas.

### 6.1 Decisões legítimas de triagem manual

São exemplos de decisões legítimas:

- Informações insuficientes para concluir a investigação.
- Limite de perguntas atingido.
- Pergunta repetida, quando a regra de negócio determina a interrupção da investigação automática.
- Outras condições de negócio que justifiquem encaminhamento para revisão humana.

Essas decisões não deverão ser classificadas automaticamente como falhas técnicas.

### 6.2 Falhas de execução e violações de contrato

A avaliação separa explicitamente duas categorias distintas, sem classificar genericamente toda saída estruturalmente inválida como falha técnica de execução:

1. **Falha de execução (`erroExecucao`):**
   Exceção, erro de comunicação/processamento do modelo externo ou fallback técnico de contingência que impeça obter uma decisão utilizável.
   - Exemplos: exceções lançadas durante a investigação, falha de comunicação com o modelo externo, erro de processamento que impeça retorno utilizável e retornos de contingência do `InvestigationService`, incluindo `'Não foi possível concluir a investigação automaticamente.'` e `'A IA não forneceu uma categoria válida para a conclusão.'`.
   - O avaliador deverá reconhecer tanto exceções lançadas quanto sinais explícitos de falha de execução retornados pelo serviço, mesmo quando a resposta recebida for `TRIAGEM_MANUAL`.
   - Caso o texto ou mecanismo de contingência seja alterado, a identificação deverá ser atualizada e testada.

2. **Violação de contrato estruturado (`erroContrato`):**
   Decisão obtida sem falha de execução, mas estruturalmente inválida frente a `InvestigationDecisionSchema`.
   - Exemplos: `CONCLUIR` com `categoria === null`, `CONCLUIR` sem `analise`, com `resumo` ausente/vazio ou com `pergunta`/`motivoTriagem`; `PERGUNTAR` sem `pergunta` ou com `analise`/`motivoTriagem`; `TRIAGEM_MANUAL` sem `motivoTriagem` ou com `analise`/`pergunta`.
   - Não deve ser classificada genericamente como falha de execução (`erroExecucao`), devendo ser registrada separadamente na **taxa de violação de contrato**.
   - Em I01, I02 e I05, qualquer `erroContrato` impede acerto e permanece nos denominadores quando o caso for elegível. Em I03, quando a decisão `CONCLUIR` foi obtida sem `erroExecucao` mas sem resumo válido, o caso é classificado especificamente como `AUSENTE_INDEVIDO` (ver §7.2).

Tanto `erroExecucao` quanto `erroContrato` nunca poderão ser contabilizados como acertos em I01, I02 ou I05 e permanecem obrigatoriamente nos denominadores sempre que o caso for elegível.

Não se deverá classificar toda resposta `TRIAGEM_MANUAL` como falha de execução.

Erros de configuração do dataset ou dos dados de referência deverão ser registrados separadamente, não confundidos com falhas do modelo.

### 6.3 Taxas de falha de execução e de violação de contrato

Para evitar que falhas operacionais/de execução sejam confundidas com violações estruturais de contrato, as duas taxas devem ser medidas e reportadas **separadamente** (com guarda de denominador zero: se o total de execuções for `0`, reportar **`não mensurado`**):

- **Taxa de falha de execução (`erroExecucao`):**
  $$\text{Taxa de falha de execução (\%)} = \frac{\text{execuções com } \text{erroExecucao}}{\text{total de execuções realizadas}} \times 100$$

- **Taxa de violação de contrato (`erroContrato`):**
  $$\text{Taxa de violação de contrato (\%)} = \frac{\text{execuções com } \text{erroContrato}}{\text{total de execuções realizadas}} \times 100$$

- **Taxa consolidada de falha técnica *(opcional, apenas quando acompanhada das duas parcelas acima)*:**
  $$\text{Taxa consolidada de falha técnica (\%)} = \frac{\text{execuções com } \text{erroExecucao} \text{ ou } \text{erroContrato}}{\text{total de execuções realizadas}} \times 100$$

Nunca se deve apresentar a taxa de violação de contrato como se fosse taxa de falha de execução (nem o inverso). Todas as ocorrências deverão permanecer identificadas no conjunto avaliado, e nenhuma delas poderá ser contabilizada como decisão correta, classificação correta ou encaminhamento correto.

## 7. Indicador I03 — Qualidade dos resumos

Cada resumo será avaliado em quatro critérios independentes, com pontuação de 0 a 2.

| Critério | 0 pontos | 1 ponto | 2 pontos |
|---|---|---|---|
| Fidelidade aos fatos | Contém distorções relevantes | Contém pequenas imprecisões | Representa corretamente os fatos |
| Problema principal | Omite ou identifica incorretamente | Identifica parcialmente | Identifica corretamente |
| Informações importantes | Omite informações essenciais | Preserva parte delas | Preserva todas as informações essenciais |
| Ausência de invenções | Inventa fatos ou compromissos | Apresenta inferência não confirmada | Não inventa informações |

Pontuação máxima: 8 pontos por resumo.

A avaliação será baseada em critérios de referência e revisão humana. Não será exigida correspondência literal entre textos.

### 7.1 Procedimento de avaliação humana

Cada avaliação deverá registrar:

- Identificador do caso.
- Identificador da execução.
- Identificação do avaliador.
- Data da avaliação.
- Resumo avaliado.
- Pontuação de cada critério.
- Pontuação total.
- Observações, quando necessárias.

As notas humanas deverão ser preservadas por caso, critério e execução, permitindo rastrear a avaliação realizada.

### 7.2 Classificação de presença, pendência humana, ausência estrutural, falha de geração e falha técnica

Pelo contrato vigente em `InvestigationDecisionSchema` (`src/ai/schemas/investigation-decision.schema.ts`):

- `CONCLUIR` **exige** `analise` preenchida com `resumo` não vazio (`AiAnalysisSchema.resumo`).
- `PERGUNTAR` e `TRIAGEM_MANUAL` **proíbem** `analise` (`analise: null`), portanto não produzem resumo por definição de contrato.

Para eliminar ambiguidades entre validação estrutural e medição de resumos, a classificação de I03 utiliza `erroExecucao` (falha de execução sem decisão utilizável) como guarda primária — e **não** `erroContrato` genérico. Assim, uma mesma ocorrência pode receber classificações complementares em indicadores distintos, desde que explicitamente documentadas:

- Uma decisão `CONCLUIR` obtida **sem falha de execução** (`erroExecucao === undefined`), mas com resumo ausente, vazio ou inválido (inclusive `analise === null`), é classificada em **I03 como `AUSENTE_INDEVIDO`** (entrando na taxa de falha de geração) e, simultaneamente, como **saída estruturalmente inválida em I01, I02 e I05** (nunca contando como acerto e integrando a **taxa de violação de contrato** — sem ser confundida com falha de execução).
- Uma **falha de execução sem resultado utilizável** (`erroExecucao !== undefined` — exceções lançadas ou fallbacks técnicos que impeçam a obtenção de decisão válida) é classificada separadamente em **I03 como `NAO_AVALIADO_FALHA_TECNICA`** e contabilizada na **taxa de falha de execução**, sem ser confundida com ausência estrutural (`NAO_APLICAVEL_CONTRATO`), com falha de geração (`AUSENTE_INDEVIDO`) nem com violação de contrato em decisão obtida (`erroContrato`).

Casos com decisão obtida sem falha de execução são classificados em exatamente um dos **quatro estados mutuamente exclusivos** abaixo, e falhas de execução sem decisão utilizável são identificadas separadamente como `NAO_AVALIADO_FALHA_TECNICA` (garantindo partição exaustiva dos $N$ casos executados):

| Estado de I03 (`statusResumo`) | Condição lógica exata | Entra na média I03 ($V$)? | Entra na taxa de falha de geração ($E_{\text{res}}$)? |
|---|---|---|---|
| `PRESENTE` | `erroExecucao === undefined` ∧ `decisaoObtida === 'CONCLUIR'` ∧ resumo válido ∧ avaliação humana concluída | **Sim** | **Sim** (denominador) |
| `PENDENTE_AVALIACAO_HUMANA` | `erroExecucao === undefined` ∧ `decisaoObtida === 'CONCLUIR'` ∧ resumo válido ∧ avaliação humana ainda não concluída | **Não** (aguarda avaliação humana) | **Sim** (denominador) |
| `NAO_APLICAVEL_CONTRATO` | `erroExecucao === undefined` ∧ `decisaoObtida ∈ {PERGUNTAR, TRIAGEM_MANUAL}` (ausência estrutural esperada pelo schema) | **Não** | **Não** (reportado separadamente) |
| `AUSENTE_INDEVIDO` | `erroExecucao === undefined` ∧ `decisaoObtida === 'CONCLUIR'` ∧ resumo ausente, vazio ou inválido | **Não** (sem nota fictícia `0`) | **Sim** (numerador e denominador) |
| `NAO_AVALIADO_FALHA_TECNICA` *(separado)* | `erroExecucao !== undefined` (falha de execução sem resultado utilizável: exceção ou fallback técnico que impeça decisão válida) | **Não** (sem nota fictícia `0`) | **Não** (reportado separadamente e na taxa de falha de execução) |

**Matriz de classificação cruzada por indicador (exemplos ilustrativos):**

| Ocorrência observada | I01 / I02 / I05 (se elegível) | Taxa de falha de execução | Taxa de violação de contrato | I03 (`statusResumo`) |
|---|---|---|---|---|
| Exceção de rede / timeout ou fallback técnico sem decisão utilizável (`erroExecucao !== undefined`) | Permanece no denominador; **não acerta** (`0`) | **Conta** | Não conta | `NAO_AVALIADO_FALHA_TECNICA` |
| `CONCLUIR` obtido sem falha de execução, mas `resumo` ausente, vazio ou `analise === null` | Permanece no denominador; **não acerta** (`0`) | Não conta | **Conta** (`erroContrato`) | `AUSENTE_INDEVIDO` *(entra no numerador e denominador de $E_{\text{res}}$)* |
| `CONCLUIR` obtido sem falha de execução, com `resumo` válido, mas `categoria === null` | Permanece no denominador; **não acerta** (`0`) | Não conta | **Conta** (`erroContrato`) | `PRESENTE` ou `PENDENTE_AVALIACAO_HUMANA` *(entra no denominador de $E_{\text{res}}$)* |
| `PERGUNTAR` ou `TRIAGEM_MANUAL` legítimo obtido sem falha de execução | Avaliado normalmente conforme referência | Não conta | Não conta | `NAO_APLICAVEL_CONTRATO` |
| `CONCLUIR` válido com `resumo` preenchido e avaliado por humano | Avaliado normalmente conforme referência | Não conta | Não conta | `PRESENTE` |

**Fórmulas explícitas de I03 e guardas de denominador zero:**

- **Qualidade média dos resumos (`I03`):**
  $$\text{I03} = \frac{\sum_{c \in V} \text{pontuacaoTotal}(c)}{|V|} \quad (\text{escala de } 0 \text{ a } 8)$$
  $$\text{Aproveitamento (\%)} = \frac{\sum_{c \in V} \text{pontuacaoTotal}(c)}{|V| \times 8} \times 100$$
  onde $V$ é o conjunto de casos classificados como `PRESENTE`. Casos `PENDENTE_AVALIACAO_HUMANA` permanecem fora da média até a conclusão da avaliação humana.
  **Guarda de denominador zero:** se $|V| = 0$, tanto `I03` quanto `Aproveitamento` devem ser reportados como **`não mensurado`** (nunca `0`, `NaN` ou `100%` artificial).

- **Taxa de falha de geração de resumos:**
  $$\text{Taxa de falha de geração (\%)} = \frac{|\text{AUSENTE\_INDEVIDO}|}{|E_{\text{res}}|} \times 100$$
  onde $E_{\text{res}} = \{c : \text{erroExecucao}(c) = \varnothing \land \text{decisaoObtida}(c) = \text{CONCLUIR}\}$, equivalendo exatamente a $|\text{PRESENTE}| + |\text{PENDENTE\_AVALIACAO\_HUMANA}| + |\text{AUSENTE\_INDEVIDO}|$.
  Essa definição assegura que resumos ausentes/vazios em decisões `CONCLUIR` obtidas sem falha de execução sejam sempre contabilizados em `AUSENTE_INDEVIDO`, mesmo quando sinalizados como `erroContrato` em I01/I02/I05.
  **Guarda de denominador zero:** se $|E_{\text{res}}| = 0$, a taxa de falha de geração deve ser reportada como **`não mensurado`** (nunca `0%` ou `100%` artificial).

- **Contagens reportadas separadamente:**
  - `PENDENTE_AVALIACAO_HUMANA` (resumos válidos ainda aguardando revisão humana).
  - `NAO_APLICAVEL_CONTRATO` (ausência estrutural esperada pelo schema).
  - `NAO_AVALIADO_FALHA_TECNICA` (falhas técnicas sem decisão válida obtida, não confundidas com ausência estrutural nem com falha de geração).

Os casos `AUSENTE_INDEVIDO` e `NAO_AVALIADO_FALHA_TECNICA` não serão excluídos silenciosamente e não receberão avaliação humana fictícia de zero pontos na média de qualidade.

Nos registros históricos da v1.0.0 (`avaliacao-resumos.json`), preservados de forma imutável, o marcador operacional `[RESUMO AUSENTE]` com `pontuacaoTotal: 0` foi utilizado antes desta distinção contratual; esse zero não constitui nota humana nem integra a média de qualidade dos resumos válidos.

### 7.3 Cálculo da qualidade

A média de qualidade é calculada exclusivamente sobre o conjunto $V$ (`PRESENTE`), com pontuação máxima de 8 pontos por resumo. Casos `PENDENTE_AVALIACAO_HUMANA` não entram na média enquanto não avaliados.

A ausência de avaliações humanas concluídas ($|V| = 0$) deverá ser identificada como **`não mensurado`**, nunca como `0`, `100%` artificial ou resultado satisfatório.

Quando a IA produzir um resumo em uma decisão `CONCLUIR` considerada inadequada em I05, o resumo poderá permanecer avaliado quanto à qualidade redacional, registrando-se esse contexto no relatório.

## 8. Indicador I04 — Tempo de processamento

O tempo será medido em milissegundos.

A medição da investigação deverá começar imediatamente antes da execução da função investigadora e terminar quando a execução retornar ou falhar.

Serão distinguidas, quando tecnicamente disponíveis:

- Tempo de processamento da investigação.
- Tempo total de processamento do chamado.
- Tempo de resposta do modelo externo, em avaliações reais.

As medições deverão identificar a origem da execução:

- Teste controlado com mocks.
- Avaliação real com modelo externo.

Os resultados controlados não representarão a latência real da OpenAI.

As métricas de tempo deverão incluir execuções com falhas técnicas, preservando o tempo observado.

O relatório deverá apresentar:

- Tempo médio.
- Tempo mediano.
- Tempo mínimo.
- Tempo máximo.

O tempo da investigação não deverá ser confundido com o tempo total de atendimento ao cliente.

Inicialmente, I04 será utilizado para monitoramento e estabelecimento de uma linha de base. Não haverá limite de aprovação de tempo antes da obtenção de resultados reais suficientes.

## 9. Indicador I05 — Precisão da decisão de investigação

Mede a proporção de decisões de investigação que correspondem à decisão de referência previamente definida para cada caso.

O indicador avalia se a IA escolheu corretamente entre:

- CONCLUIR.
- PERGUNTAR.
- TRIAGEM_MANUAL.

A decisão deverá ser avaliada considerando o contexto completo disponível para a investigação, incluindo:

- Mensagem atual do cliente.
- Histórico da conversa.
- Informações já obtidas.
- Perguntas anteriormente realizadas.
- Quantidade de perguntas realizadas.
- Limite máximo de três perguntas.
- Regras de negócio aplicáveis.

**Fórmula:**

Precisão da decisão de investigação = decisões corretas / total de casos elegíveis para avaliação de decisão × 100

### 9.1 Critérios para CONCLUIR

A decisão CONCLUIR será considerada correta quando:

- As informações disponíveis forem suficientes para concluir a investigação dentro do escopo do sistema.
- A categoria puder ser definida de maneira fundamentada.
- Não houver informação essencial pendente que impeça a conclusão.
- A decisão respeitar as regras de negócio.

Identificar uma categoria provável não será suficiente, isoladamente, para justificar CONCLUIR.

A avaliação deverá considerar se a investigação está suficientemente fundamentada para seguir ao fluxo de revisão humana.

### 9.2 Critérios para PERGUNTAR

A decisão PERGUNTAR será considerada correta quando:

- Existir informação essencial pendente.
- A informação puder ser obtida por meio de uma pergunta objetiva ao cliente.
- A pergunta contribuir efetivamente para a investigação.
- A pergunta não repetir uma pergunta anterior.
- O limite máximo de três perguntas ainda não tiver sido atingido.

Uma pergunta desnecessária, repetida ou incompatível com as regras do sistema será considerada uma decisão incorreta.

### 9.3 Critérios para TRIAGEM_MANUAL

A decisão TRIAGEM_MANUAL será considerada correta quando:

- Não for possível avançar com segurança.
- Existirem contradições que não possam ser resolvidas adequadamente por uma pergunta complementar.
- O limite de perguntas tiver sido atingido e as informações continuarem insuficientes.
- Uma regra de negócio determinar a necessidade de revisão humana.
- Existir outra condição documentada que justifique a interrupção da investigação automática.

Uma decisão de triagem manual motivada por falha técnica deverá ser identificada como falha técnica, e não como acerto de investigação.

### 9.4 Denominador e tratamento das falhas

**Fórmula inequívoca de I05:**

$$\text{I05 (\%)} = \frac{|\{c \in E_{I05} : \text{erroExecucao}(c) = \varnothing \land \text{erroContrato}(c) = \varnothing \land \text{decisaoObtida}(c) = \text{decisaoEsperada}(c)\}|}{|E_{I05}|} \times 100$$

onde $E_{I05}$ é o conjunto de todos os casos do dataset que possuem `decisaoEsperada` válida (`CONCLUIR`, `PERGUNTAR` ou `TRIAGEM_MANUAL`).

No dataset inicial, a meta é avaliar os 30 casos ($|E_{I05}| = 30$).

- Falhas técnicas — incluindo **falhas de execução** (`erroExecucao`: exceções lançadas e fallbacks de contingência técnica) e **violações de contrato estruturado** (`erroContrato`: como `CONCLUIR` com `categoria === null`, `analise === null` ou `resumo` vazio, `PERGUNTAR` sem `pergunta` ou com `analise`, e `TRIAGEM_MANUAL` sem `motivoTriagem` ou com `analise`/`pergunta`) — **permanecem obrigatoriamente nos denominadores de I01, I02 e I05 sempre que o caso for elegível** e **nunca contam como acertos**.
- Saídas estruturalmente inválidas nunca podem ser contabilizadas como acertos em I01, I02 ou I05, mesmo quando o campo `decisaoObtida` coincidir com `decisaoEsperada`. Para I03, porém, uma decisão `CONCLUIR` obtida sem `erroExecucao` e sem resumo válido continua classificada como `AUSENTE_INDEVIDO` (conforme §7.2).
- **Guarda de denominador zero:** se $|E_{I05}| = 0$ (ou $|E_{I01}| = 0$, $|E_{I02}| = 0$, ou total de execuções igual a zero), o respectivo indicador deve ser reportado como **`não mensurado`**, nunca como `0%` ou `100%` artificial.
- Avaliadores automatizados não devem remover falhas técnicas do denominador de I05.
- Devem ser reportados separadamente `I05_automatizado` (medido contra o dataset versionado congelado) e `I05_auditado_humano` (quando houver revisão humana posterior de divergências).
- Casos com referências inválidas, ambíguas ou condicionais deverão ser identificados e corrigidos antes do cálculo definitivo; a quantidade de casos excluídos por problemas na referência deverá ser apresentada separadamente, com justificativa.

### 9.5 Revisão das decisões de referência

As decisões esperadas deverão ser revisadas considerando a finalidade da investigação, e não apenas a possibilidade de identificar uma categoria.

Exemplos:

- Se a categoria PAGAMENTO estiver evidente, mas faltar informação essencial para compreender o problema, a decisão de referência poderá ser PERGUNTAR.
- Se a categoria estiver evidente e não houver informação essencial pendente para a investigação prevista, CONCLUIR poderá ser adequado.
- Se a informação continuar insuficiente após o limite de perguntas, TRIAGEM_MANUAL poderá ser adequado.

Uma referência não poderá depender exclusivamente de uma hipótese sobre o comportamento que a IA eventualmente apresentará.

Por exemplo, uma descrição como "TRIAGEM_MANUAL se a IA repetir a pergunta anterior" deverá ser reformulada para especificar previamente a condição esperada e a regra objetiva que será avaliada.

A revisão deverá ser documentada antes de recalcular os resultados.

### 9.6 Relação entre I01 e I05

I01 e I05 são indicadores complementares.

| Situação | I01 — Classificação | I05 — Decisão de investigação |
|---|---|---|
| Categoria correta, mas deveria perguntar | Pode estar correto | Incorreto |
| Categoria correta e investigação suficiente | Correto | Correto, se a referência for CONCLUIR |
| Categoria incorreta e decisão de perguntar adequada | Não é classificação final válida | Pode estar correto |
| Falha técnica | Não conta como acerto | Não conta como acerto |

O I01 não será substituído pelo I05.

A precisão da classificação continuará sendo medida independentemente da qualidade da investigação.

## 10. Avaliação controlada e avaliação real

### 10.1 Avaliação controlada

Utiliza respostas simuladas para verificar:

- Funcionamento do avaliador.
- Aplicação das fórmulas.
- Classificação dos resultados.
- Registro de falhas.
- Separação entre decisões legítimas e falhas técnicas.
- Cálculo das métricas de tempo.
- Geração de relatórios.

Os resultados obtidos com mocks deverão ser identificados como controlados.

Não deverão ser apresentados como evidência de desempenho real do modelo externo.

### 10.2 Avaliação real

Utiliza o modelo externo configurado para a aplicação, respeitando as regras de execução e autorização do projeto.

A avaliação real deverá:

1. Executar os casos fictícios do dataset.
2. Registrar os resultados individuais.
3. Identificar falhas técnicas e decisões legítimas.
4. Calcular I01, I02, I05 e a taxa de falha técnica.
5. Preservar os resumos produzidos para avaliação humana.
6. Registrar os tempos de processamento.
7. Identificar a versão do modelo e a configuração utilizada, quando disponíveis.
8. Preservar informações suficientes para rastrear e reproduzir a execução.

Os resultados reais deverão ser apresentados separadamente dos resultados controlados.

Uma nova execução poderá produzir resultados diferentes, mesmo com o mesmo dataset, devido à natureza probabilística do modelo e a possíveis alterações do serviço externo.

### 10.3 Metadados mínimos de rastreabilidade

Para garantir reprodutibilidade e auditabilidade, cada artefato produzido em novas execuções deverá registrar, sem expor credenciais ou segredos:

1. **Arquivo de execução (`docs/avaliacao-ia/resultados/execucao-*.json`):**
   - `execucaoId` (identificador único da execução).
   - `projeto`.
   - `tipoExecucao` (`REAL` ou `MOCK`).
   - `modelo` (nome do modelo configurado, sem chaves de API).
   - `versaoCodigo` (commit hash curto do repositório avaliado).
   - `versaoProtocolo` (ex.: `1.6`).
   - `versaoDataset` e `datasetSha256` (versão e hash SHA-256 do arquivo de dataset utilizado).
   - `executadoEm` (timestamp ISO-8601 UTC).
   - `ambiente` (versão do Node.js).
   - `totalFalhasExecucao` e `taxaFalhaExecucao` (`erroExecucao`).
   - `totalViolacoesContrato` e `taxaViolacaoContrato` (`erroContrato`).
   - `totalFalhasTecnicas` e `taxaFalhaTecnica` *(consolidado, sempre acompanhado das duas métricas separadas acima)*.

2. **Avaliação humana de resumos (`avaliacao-resumos*.json`):**
   - `versaoProtocolo`, `versaoDataset` e `execucaoId`.
   - `avaliador` (identificador nominal único do responsável, evitando rótulos genéricos).
   - `dataAvaliacao` (ISO-8601 completo com hora e fuso horário).
   - `statusResumo` explícito por caso (`PRESENTE`, `PENDENTE_AVALIACAO_HUMANA`, `NAO_APLICAVEL_CONTRATO`, `AUSENTE_INDEVIDO` ou `NAO_AVALIADO_FALHA_TECNICA`).
   - `observacoes` obrigatórias sempre que `pontuacaoTotal < 8` ou `statusResumo === 'AUSENTE_INDEVIDO'`.

3. **Auditoria humana de decisões (`avaliacao-decisoes*.json`):**
   - `avaliador`, `dataAvaliacao` (ISO-8601), `versaoProtocolo`, `versaoDataset` e `execucaoOriginal`.
   - `origemRevisao` (`PRE_EXECUCAO` ou `POST_HOC`).

4. **Política de versionamento do dataset:**
   - Alterações em `decisaoEsperada`, `categoriaEsperada` ou `setorEsperado` alteram denominadores e exigem incremento de versão major (ex.: `1.0.0` → `2.0.0`), preservando uma cópia congelada e imutável da versão anterior (`dataset-avaliacao.v1.0.0.json`).

## 11. Critérios iniciais de aprovação

Os critérios abaixo são metas iniciais de referência para homologação, não garantias de desempenho em produção.

| Indicador | Meta inicial |
|---|---:|
| I01 — Precisão da classificação | ≥ 90% |
| I02 — Precisão do encaminhamento | ≥ 90% |
| I03 — Qualidade média dos resumos (`PRESENTE`) | ≥ 6,5 de 8 |
| I04 — Tempo de processamento | Monitoramento inicial, sem limite definido |
| I05 — Precisão da decisão de investigação | A definir após a primeira execução válida sobre o dataset v2.0.0 |

A meta de I05 será definida formalmente somente após a consolidação do dataset v2.0.0 (sem referências condicionais) e a conclusão da primeira execução válida sobre essa versão.

### 11.1 Condições complementares

Para considerar a avaliação completa:

- Todos os 30 casos deverão possuir registro de execução ou falha.
- Nenhuma falha técnica poderá ser contabilizada como acerto.
- Decisões legítimas de triagem manual deverão ser diferenciadas de falhas técnicas.
- Os denominadores de I01 e I02 deverão considerar todos os casos elegíveis, inclusive falhas técnicas.
- O denominador de I05 deverá considerar todos os casos com decisão de referência válida, inclusive falhas técnicas.
- Casos com TRIAGEM_MANUAL como destino esperado não deverão integrar o denominador de I02.
- A quantidade de casos excluídos do I02 por não possuírem setor final esperado deverá ser informada.
- Referências ambíguas ou condicionais deverão ser identificadas e revisadas antes do cálculo definitivo de I05.
- Mocks e avaliações reais deverão ser identificados e apresentados separadamente.
- As avaliações humanas dos resumos deverão ser rastreáveis.
- Os resultados deverão apresentar as quantidades absolutas junto aos percentuais.
- Os casos sem resultado válido deverão permanecer identificados.
- A execução deverá ser reproduzível dentro das limitações do modelo externo.

### 11.2 Resultados inconclusivos e guardas de denominador zero

Quando o denominador de qualquer indicador ($|E_{I01}|$, $|E_{I02}|$, $|V|$, $|E_{\text{res}}|$, $|E_{I05}|$ ou total de execuções) for igual a zero, ou não houver observações suficientes para cálculo, o indicador deverá ser apresentado como **`não mensurado`**, nunca como `0`, `0%`, `NaN` ou `100%` artificial.

Quando houver falhas de execução, ausência de avaliações humanas ou inconsistências no dataset, essas limitações deverão ser explicitadas.

Atingir uma meta isoladamente não será suficiente para declarar a avaliação completa.

Os resultados deverão ser analisados em conjunto, considerando qualidade, confiabilidade e limitações da amostra.

## 12. Limitações e responsabilidades

O dataset inicial contém apenas 30 casos fictícios. Portanto, os resultados representam uma avaliação controlada e limitada, não uma garantia de desempenho em todos os cenários reais de atendimento.

A avaliação não substitui revisão humana, homologação operacional ou monitoramento em produção.

O encaminhamento final e as decisões de atendimento permanecem sujeitos às regras da aplicação e à revisão humana prevista no produto.

Nenhum resultado desta avaliação deverá alterar automaticamente o comportamento do sistema.

## 13. Evolução do protocolo

### Versão 1.4
A versão 1.4 manteve os indicadores I01 a I04 e acrescentou o I05, formalizando a avaliação independente da precisão da decisão de investigação após a primeira execução real. Os resultados da primeira execução permanecem preservados como registro histórico imutável.

### Versão 1.5
A versão 1.5 consolidou o alinhamento metodológico definido nas Missões 4.1 e 4.2.1:

- Manteve integralmente o contrato vigente em `InvestigationDecisionSchema` (`CONCLUIR` exige resumo; `PERGUNTAR` e `TRIAGEM_MANUAL` proíbem análise/resumo).
- Formalizou a distinção entre presença, ausência estrutural e falha de geração de resumos.
- Explicitou a fórmula inequívoca de I05 mantendo obrigatoriamente falhas técnicas no denominador.
- Definiu o conjunto mínimo de metadados de rastreabilidade para execuções, avaliações humanas e versionamento imutável do dataset.
- Registrou que a meta formal de I05 será estabelecida após a primeira execução válida sobre o dataset v2.0.0.

### Versão 1.6
A versão 1.6 incorpora os achados da auditoria da Missão 4.2.3, sem alterar código, dataset ou registros históricos:

- Formaliza para I03 os quatro estados mutuamente exclusivos de decisão obtida (`PRESENTE`, `PENDENTE_AVALIACAO_HUMANA`, `NAO_APLICAVEL_CONTRATO` e `AUSENTE_INDEVIDO`) e a identificação separada de falhas técnicas sem decisão obtida (`NAO_AVALIADO_FALHA_TECNICA`).
- Garante que `PENDENTE_AVALIACAO_HUMANA` permaneça fora da média I03 até a conclusão da avaliação humana, integrando o denominador de decisões `CONCLUIR` obtidas ($E_{\text{res}}$).
- Explicita guardas de denominador zero em todos os indicadores (`não mensurado`, nunca `0` ou `100%` artificial).
- Espelha em §6.2 e §9.4 as regras de integridade de contrato: `CONCLUIR` com `categoria === null` e demais saídas estruturalmente inválidas são falhas técnicas, nunca contam como acertos e permanecem nos denominadores de I01, I02 e I05 quando o caso é elegível.
- Refinamento da Missão 4.2.4.1: elimina a ambiguidade entre `AUSENTE_INDEVIDO` e `NAO_AVALIADO_FALHA_TECNICA` distinguindo `erroExecucao` (falha de execução sem decisão utilizável → `NAO_AVALIADO_FALHA_TECNICA` em I03) de `erroContrato` em decisão `CONCLUIR` obtida sem resumo válido (`AUSENTE_INDEVIDO` em I03 e inválida/não acerto em I01, I02 e I05), separa conceitualmente a taxa de falha de execução (`taxaFalhaExecucao`) da taxa de violação de contrato (`taxaViolacaoContrato`) e preserva o cômputo real da taxa de falha de geração.

A implementação deverá respeitar integralmente os critérios definidos neste protocolo.
