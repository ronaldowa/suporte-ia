# Protocolo de Avaliação da Qualidade da IA

**Projeto:** Suporte IA  
**Versão:** 1.1  
**Status:** Protocolo inicial revisado  
**Dataset previsto:** 30 chamados fictícios

## 1. Objetivo

Estabelecer um método reproduzível para avaliar a qualidade das decisões produzidas pelo componente de IA, a precisão das sugestões de encaminhamento, a qualidade dos resumos e o tempo de triagem.

A avaliação não altera automaticamente o comportamento do sistema.

## 2. Escopo

A avaliação contempla quatro indicadores:

- I01 — Precisão da classificação.
- I02 — Precisão do encaminhamento final.
- I03 — Qualidade dos resumos.
- I04 — Tempo de processamento.

Serão utilizados inicialmente 30 chamados inteiramente fictícios, sem dados pessoais reais.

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

Fórmula:

**Precisão = classificações corretas / casos com classificação esperada × 100**

Uma classificação será correta somente quando a categoria retornada corresponder exatamente à categoria de referência.

Casos esperados como PERGUNTAR ou TRIAGEM_MANUAL não serão contabilizados como classificações finais.

Também serão registrados separadamente:

- Casos sem classificação.
- Categorias inválidas.
- Falhas de execução.
- Decisões inesperadas.

Falhas de execução permanecerão no conjunto avaliado e não poderão ser contabilizadas como acertos.

## 5. Indicador I02 — Precisão do encaminhamento final

Mede a proporção de setores finais sugeridos corretamente em relação ao setor de referência.

Fórmula:

**Precisão = setores finais corretos / casos com encaminhamento esperado × 100**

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

Casos sem categoria final ou sem setor esperado não serão tratados como encaminhamentos automáticos corretos.

I01 e I02 não representam avaliações independentes da IA, pois o encaminhamento final depende da classificação.

## 6. Indicador I03 — Qualidade dos resumos

Cada resumo será avaliado em quatro critérios independentes, com pontuação de 0 a 2.

| Critério | 0 pontos | 1 ponto | 2 pontos |
|---|---|---|---|
| Fidelidade aos fatos | Contém distorções relevantes | Contém pequenas imprecisões | Representa corretamente os fatos |
| Problema principal | Omite ou identifica incorretamente | Identifica parcialmente | Identifica corretamente |
| Informações importantes | Omite informações essenciais | Preserva parte delas | Preserva todas as informações essenciais |
| Ausência de invenções | Inventa fatos ou compromissos | Apresenta inferência não confirmada | Não inventa informações |

Pontuação máxima: 8 pontos por resumo.

A avaliação será baseada em critérios de referência e revisão humana. Não será exigida correspondência literal entre textos.

Resumos inexistentes ou inválidos serão registrados como falhas, não excluídos silenciosamente.

As notas humanas deverão ser preservadas por caso, critério e execução, permitindo rastrear a avaliação realizada.

## 7. Indicador I04 — Tempo de processamento

O tempo será medido em milissegundos.

Serão distinguidas, quando tecnicamente disponíveis:

- Tempo de processamento da investigação.
- Tempo total de processamento do chamado.
- Tempo de resposta do modelo externo, em avaliações reais.

As medições deverão identificar a origem da execução:

- Teste controlado com mocks.
- Avaliação real com modelo externo.

Os resultados controlados não representarão a latência real da OpenAI.

Quando houver quantidade suficiente de observações, o relatório poderá apresentar média, mediana, mínimo e máximo.

Falhas de execução deverão ser identificadas separadamente, sem ocultar o tempo observado.

## 8. Avaliação controlada e avaliação real

### 8.1 Avaliação controlada

Utiliza respostas simuladas para verificar o funcionamento do avaliador, as fórmulas, a classificação dos resultados e a geração de relatórios.

