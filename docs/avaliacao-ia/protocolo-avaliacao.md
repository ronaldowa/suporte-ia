# Protocolo de Avaliação da Qualidade da IA

**Projeto:** Suporte IA
**Versão:** 1.2
**Status:** Metodologia formalizada para implementação
**Dataset previsto:** 30 chamados fictícios

## 1. Objetivo

Estabelecer um método reproduzível para avaliar a qualidade das decisões produzidas pelo componente de IA, a precisão das sugestões de encaminhamento, a qualidade dos resumos e o tempo de triagem.

A avaliação não altera automaticamente o comportamento do sistema.

Os resultados deverão permitir identificar erros de decisão, falhas técnicas, limitações operacionais e oportunidades de melhoria.

## 2. Escopo

A avaliação contempla quatro indicadores:

- I01 — Precisão da classificação.
- I02 — Precisão do encaminhamento final.
- I03 — Qualidade dos resumos.
- I04 — Tempo de processamento.

Também será calculada uma taxa independente de falhas técnicas.

Serão utilizados inicialmente 30 chamados inteiramente fictícios, sem dados pessoais reais.

A avaliação deverá distinguir resultados obtidos com mocks daqueles obtidos com o modelo externo real.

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

O denominador deverá incluir todos os casos cuja referência exige encaminhamento automático final, inclusive aqueles em que ocorreu falha técnica.

O mapeamento de referência será:

| Categoria | Setor esperado |
|---|---|
| ENTREGA | LOGISTICA |
| PAGAMENTO | FINANCEIRO |
| TROCA_DEVOLUCAO | POS_VENDA |
| CANCELAMENTO | ATENDIMENTO |
| PRODUTO | SUPORTE_PRODUTOS |
| OUTROS | TRIAGEM_MANUAL |

A avaliação distinguirá três aspectos:

1. **Classificação da IA:** verifica se a categoria produzida corresponde à referência.
2. **Correção do mapeamento determinístico:** verifica se o RoutingService transforma cada categoria no setor definido pelas regras de negócio.
3. **Encaminhamento final:** verifica se o setor resultante da categoria produzida pela IA corresponde ao setor esperado.

A correção do mapeamento determinístico deverá ser validada pelos testes unitários do RoutingService.

A precisão do encaminhamento final será calculada considerando o resultado completo da classificação e do mapeamento.

Casos esperados como PERGUNTAR ou TRIAGEM_MANUAL legítima não exigem encaminhamento automático final e não entram no denominador de I02.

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

## 9. Avaliação controlada e avaliação real

### 9.1 Avaliação controlada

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

### 9.2 Avaliação real

Utiliza o modelo externo configurado para a aplicação, respeitando as regras de execução e autorização do projeto.

A avaliação real deverá:

1. Executar os casos fictícios do dataset.
2. Registrar os resultados individuais.
3. Identificar falhas técnicas e decisões legítimas.
4. Calcular I01, I02 e a taxa de falha técnica.
5. Preservar os resumos produzidos para avaliação humana.
6. Registrar os tempos de processamento.
7. Identificar a versão do modelo e a configuração utilizada, quando disponíveis.
8. Preservar informações suficientes para rastrear e reproduzir a execução.

Os resultados reais deverão ser apresentados separadamente dos resultados controlados.

Uma nova execução poderá produzir resultados diferentes, mesmo com o mesmo dataset, devido à natureza probabilística do modelo e a possíveis alterações do serviço externo.

## 10. Critérios iniciais de aprovação

Os critérios abaixo são metas iniciais de referência para homologação, não garantias de desempenho em produção.

| Indicador | Meta inicial |
|---|---:|
| I01 — Precisão da classificação | ≥ 90% |
| I02 — Precisão do encaminhamento | ≥ 90% |
| I03 — Qualidade média dos resumos | ≥ 6,5 de 8 |
| Taxa de falha técnica | ≤ 5% |
| I04 — Tempo de processamento | Monitoramento inicial, sem limite definido |

### 10.1 Condições complementares

Para considerar a avaliação completa:

- Todos os 30 casos deverão possuir registro de execução ou falha.
- Nenhuma falha técnica poderá ser contabilizada como acerto.
- Decisões legítimas de triagem manual deverão ser diferenciadas de falhas técnicas.
- Os denominadores de I01 e I02 deverão considerar todos os casos elegíveis, inclusive falhas técnicas.
- Mocks e avaliações reais deverão ser identificados e apresentados separadamente.
- As avaliações humanas dos resumos deverão ser rastreáveis.
- Os resultados deverão apresentar as quantidades absolutas junto aos percentuais.
- Os casos sem resultado válido deverão permanecer identificados.
- A execução deverá ser reproduzível dentro das limitações do modelo externo.

### 10.2 Resultados inconclusivos

Quando não houver observações suficientes para calcular um indicador, ele deverá ser apresentado como não mensurado.

Quando houver falhas de execução, ausência de avaliações humanas ou inconsistências no dataset, essas limitações deverão ser explicitadas.

Atingir uma meta isoladamente não será suficiente para declarar a avaliação completa.

Os resultados deverão ser analisados em conjunto, considerando qualidade, confiabilidade e limitações da amostra.

## 11. Limitações e responsabilidades

O dataset inicial contém apenas 30 casos fictícios. Portanto, os resultados representam uma avaliação controlada e limitada, não uma garantia de desempenho em todos os cenários reais de atendimento.

A avaliação não substitui revisão humana, homologação operacional ou monitoramento em produção.

O encaminhamento final e as decisões de atendimento permanecem sujeitos às regras da aplicação e à revisão humana prevista no produto.

Nenhum resultado desta avaliação deverá alterar automaticamente o comportamento do sistema.

## 12. Evolução do protocolo

A metodologia poderá ser revisada após a primeira execução real, desde que alterações nas fórmulas, critérios ou metas sejam documentadas e versionadas.

A versão 1.2 formaliza as regras necessárias para implementar o executor isolado da avaliação.

A implementação deverá respeitar integralmente os critérios definidos neste protocolo.
