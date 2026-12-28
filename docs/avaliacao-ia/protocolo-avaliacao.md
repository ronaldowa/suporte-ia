# Protocolo de Avaliação da Qualidade da IA

**Projeto:** Suporte IA
**Versão:** 1.4
**Status:** Metodologia revisada após a primeira execução real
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

### 6.2 Falhas técnicas

São exemplos:

- Exceção durante a execução da investigação.
- Falha de comunicação com o modelo externo.
- Erro de processamento do modelo.
- Resposta estruturada inválida produzida pelo modelo.
- Erro técnico identificado e convertido em uma decisão de contingência.

O avaliador deverá reconhecer tanto exceções lançadas quanto sinais explícitos de falha técnica retornados pelo serviço.

No comportamento atual do InvestigationService, o motivo:

`Não foi possível concluir a investigação automaticamente.`

identifica o retorno de contingência utilizado quando ocorre uma falha durante a investigação.

Esse sinal deverá ser tratado como falha técnica na avaliação, mesmo quando a resposta recebida for TRIAGEM_MANUAL.

Caso o texto ou mecanismo de contingência seja alterado, a identificação deverá ser atualizada e testada.

Não se deverá classificar toda resposta TRIAGEM_MANUAL como falha técnica.

Erros de configuração do dataset ou dos dados de referência deverão ser registrados separadamente, não confundidos com falhas do modelo.

### 6.3 Taxa de falha técnica

Indicador independente para medir a proporção de execuções que apresentaram falha técnica.

**Fórmula:**

Taxa de falha técnica = execuções com falha técnica / total de execuções realizadas × 100

Todas as falhas técnicas deverão permanecer identificadas no conjunto avaliado.

Nenhuma falha técnica poderá ser contabilizada como decisão correta, classificação correta ou encaminhamento correto.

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

### 7.2 Resumos ausentes ou inválidos

Resumos inexistentes, vazios ou inválidos serão registrados como falhas de geração.

Não serão excluídos silenciosamente e não receberão uma avaliação humana fictícia de zero pontos.

A qualidade média será calculada somente sobre resumos válidos efetivamente avaliados.

A taxa de falha de geração de resumos será apresentada separadamente:

Taxa de falha de geração = resumos ausentes ou inválidos / total de casos avaliados × 100

Para fins de rastreabilidade, resumos ausentes poderão ser representados no registro de avaliação pelo marcador `[RESUMO AUSENTE]`, com pontuação total igual a zero. Esse valor é exclusivamente um marcador operacional de ausência, não representa uma avaliação humana e não integra o cálculo da média de qualidade dos resumos válidos.

### 7.3 Cálculo da qualidade

A média de qualidade será calculada pela soma das pontuações dos resumos válidos avaliados dividida pela quantidade de resumos válidos avaliados.

A pontuação máxima será de 8 pontos.

A ausência de avaliações humanas deverá ser identificada como indicador ainda não mensurado, nunca como resultado satisfatório.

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

O denominador do I05 deverá contemplar todos os casos que possuam uma decisão de referência válida.

No dataset inicial, a meta é avaliar os 30 casos.

Falhas técnicas deverão permanecer no denominador e não poderão contar como decisões corretas.

Casos com referências inválidas, ambíguas ou condicionais deverão ser identificados e corrigidos antes do cálculo definitivo.

A quantidade de casos excluídos por problemas na referência deverá ser apresentada separadamente, com justificativa.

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

## 11. Critérios iniciais de aprovação

Os critérios abaixo são metas iniciais de referência para homologação, não garantias de desempenho em produção.

| Indicador | Meta inicial |
|---|---:|
| I01 — Precisão da classificação | ≥ 90% |
| I02 — Precisão do encaminhamento | ≥ 90% |
| I03 — Qualidade média dos resumos | ≥ 6,5 de 8 |
| I04 — Tempo de processamento | Monitoramento inicial, sem limite definido |
| I05 — Precisão da decisão de investigação | A definir após revisão das referências |

A meta de I05 não será estabelecida antes da revisão das decisões esperadas do dataset e da análise de sua adequação.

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

### 11.2 Resultados inconclusivos

Quando não houver observações suficientes para calcular um indicador, ele deverá ser apresentado como não mensurado.

Quando houver falhas de execução, ausência de avaliações humanas ou inconsistências no dataset, essas limitações deverão ser explicitadas.

Atingir uma meta isoladamente não será suficiente para declarar a avaliação completa.

Os resultados deverão ser analisados em conjunto, considerando qualidade, confiabilidade e limitações da amostra.

## 12. Limitações e responsabilidades

O dataset inicial contém apenas 30 casos fictícios. Portanto, os resultados representam uma avaliação controlada e limitada, não uma garantia de desempenho em todos os cenários reais de atendimento.

A avaliação não substitui revisão humana, homologação operacional ou monitoramento em produção.

O encaminhamento final e as decisões de atendimento permanecem sujeitos às regras da aplicação e à revisão humana prevista no produto.

Nenhum resultado desta avaliação deverá alterar automaticamente o comportamento do sistema.

## 13. Evolução do protocolo

A versão 1.4 mantém os indicadores I01 a I04 e acrescenta o I05, formalizando a avaliação independente da precisão da decisão de investigação.

A revisão foi motivada pela primeira execução real, que demonstrou a necessidade de distinguir a correção da categoria identificada da adequação da decisão entre CONCLUIR, PERGUNTAR e TRIAGEM_MANUAL.

As referências do dataset deverão ser revisadas antes do cálculo definitivo de I05.

Os resultados da primeira execução deverão ser preservados como registro histórico, sem sobrescrita ou alteração retroativa.

A implementação deverá respeitar integralmente os critérios definidos neste protocolo.
