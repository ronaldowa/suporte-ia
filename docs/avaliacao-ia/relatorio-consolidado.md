# Relatório Consolidado de Avaliação da Qualidade da IA

**Projeto:** Suporte IA

**Versão do relatório:** 1.0.1 *(inclui errata metodológica de 29/12/2026 na seção 15; resultados originais de 27/12/2026 preservados integralmente)*

**Data da avaliação:** 27/12/2026

**Dataset:** 1.0.0 — 30 chamados fictícios

**Execução real:** `execucao-2026-12-27T22-34-03-735Z`

**Status:** Avaliação da primeira versão concluída *(com errata metodológica v1.0.1 — ver seção 15)*

---

## 1. Objetivo

Este relatório consolida os resultados da avaliação de qualidade da primeira versão do agente de IA do projeto Suporte IA.

A avaliação teve como objetivos mensurar:

- Precisão da classificação dos chamados.
- Precisão dos encaminhamentos finais.
- Qualidade dos resumos produzidos.
- Tempo de processamento.
- Adequação das decisões de investigação.

Os resultados foram obtidos utilizando 30 chamados fictícios e uma execução real do modelo externo.

A avaliação não alterou o comportamento da aplicação. As decisões finais de atendimento permanecem sujeitas à revisão humana.

## 2. Resumo executivo

A primeira versão apresentou resultados satisfatórios na classificação e no encaminhamento dos chamados, atingindo as metas iniciais estabelecidas para I01 e I02.

A avaliação humana dos resumos demonstrou boa qualidade média entre os conteúdos efetivamente gerados. Entretanto, foi identificada uma taxa relevante de ausência de resumos.

A auditoria das decisões de investigação identificou dificuldades do agente em distinguir uma categoria provável de uma investigação suficientemente fundamentada para conclusão.

| Indicador | Resultado | Meta | Avaliação |
|---|---:|---:|---|
| I01 — Classificação | 93,33% | ≥ 90% | Atingida |
| I02 — Encaminhamento | 92,31% | ≥ 90% | Atingida |
| I03 — Qualidade dos resumos | 7,77/8 | ≥ 6,5/8 | Atingida |
| Falha de geração de resumos | 26,67% | Monitoramento | Ponto de atenção |
| I04 — Tempo médio | 1.917,77 ms | Monitoramento | Linha de base registrada |
| I05 — Decisão de investigação | 76,67% | Não definida | Necessita melhoria |

**Conclusão executiva:** a primeira versão demonstrou capacidade de classificação e encaminhamento, mas ainda apresenta limitações na investigação de chamados e na geração consistente de resumos.

Os resultados não são suficientes, isoladamente, para declarar a solução homologada para produção.

## 3. Condições da avaliação

| Informação | Registro |
|---|---|
| Projeto | Suporte IA |
| Versão do dataset | 1.0.0 |
| Quantidade de casos | 30 |
| Execuções realizadas | 1 |
| Tipo de execução | Real, com modelo externo |
| Data e hora | 27/12/2026 22:34:03 UTC |
| Falhas técnicas identificadas | 0 |
| Decisões válidas registradas | 30 |

Os resultados representam uma execução específica. Por se tratar de um modelo probabilístico, novas execuções podem produzir respostas diferentes.

## 4. I01 — Precisão da classificação

**Resultado: 14 de 15 classificações corretas.**

\[
I01 = \frac{14}{15}\times100 = 93{,}33\%
\]

**Meta:** pelo menos 90%.

<badge color="success">Meta atingida</badge>

A classificação apresentou resultado acima da meta inicial.

Uma classificação foi considerada incorreta entre os casos elegíveis.

O resultado indica boa capacidade de identificação das categorias previstas no escopo, mas não comprova que a investigação esteja suficientemente completa.

Essa distinção é importante: identificar corretamente que um chamado pertence à categoria ENTREGA, por exemplo, não significa necessariamente que todas as informações necessárias para investigar o problema já tenham sido obtidas.

## 5. I02 — Precisão do encaminhamento final

**Resultado: 12 de 13 encaminhamentos corretos.**

\[
I02 = \frac{12}{13}\times100 = 92{,}31\%
\]

**Meta:** pelo menos 90%.

<badge color="success">Meta atingida</badge>

Foram registrados:

- 13 casos elegíveis para encaminhamento final.
- 12 encaminhamentos corretos.
- 1 encaminhamento incorreto.
- 17 casos excluídos do denominador por não exigirem encaminhamento automático para um setor final.

A exclusão dos casos sem setor final esperado respeita a regra de negócio documentada no protocolo.

O destino TRIAGEM_MANUAL representa uma necessidade de análise humana, não um setor final de atendimento.

O resultado de I02 depende também da classificação produzida pela IA. Portanto, os indicadores I01 e I02 são complementares, mas não independentes.

## 6. I03 — Qualidade dos resumos

A avaliação humana contemplou os 30 casos do dataset.

Foram identificados:

- 22 resumos presentes.
- 8 resumos ausentes.
- 171 pontos obtidos pelos resumos presentes.
- Pontuação máxima de 8 pontos por resumo.

A média deve considerar somente os resumos efetivamente gerados e avaliados, conforme a seção 7 do protocolo.

### 6.1 Qualidade dos resumos presentes

\[
I03 = \frac{171}{22} = 7{,}77/8
\]

\[
Aproveitamento = \frac{171}{176}\times100 = 97{,}16\%
\]

**Meta:** pelo menos 6,5 pontos de 8.

<badge color="success">Meta atingida</badge>

Os resumos presentes demonstraram boa qualidade segundo os quatro critérios humanos:

1. Fidelidade aos fatos.
2. Identificação do problema principal.
3. Preservação das informações importantes.
4. Ausência de informações inventadas.

### 6.2 Falha de geração de resumos

\[
Taxa = \frac{8}{30}\times100 = 26{,}67\%
\]

Foram identificados oito casos sem resumo gerado.

Esse resultado representa uma limitação relevante, mesmo com a boa qualidade média dos resumos presentes.

A média de qualidade não deve ocultar a ausência de conteúdo em parte dos casos avaliados.

### 6.3 Observação metodológica

O arquivo `avaliacao-resumos.json` registra os oito casos sem resumo por meio do marcador operacional `[RESUMO AUSENTE]`, acompanhado de pontuação total igual a zero.

Esse zero representa exclusivamente a ausência de geração do resumo. Não constitui uma avaliação humana fictícia nem uma nota atribuída à qualidade de um conteúdo inexistente.

Consequentemente, os oito casos permanecem contabilizados no total de 30 chamados para o cálculo da taxa de falha de geração, mas não integram o cálculo da média de qualidade, que considera somente os 22 resumos válidos efetivamente gerados e avaliados.

Essa distinção segue a metodologia definida na seção 7.2 do protocolo de avaliação.

## 7. I04 — Tempo de processamento

A execução registrou os seguintes tempos:

| Métrica | Resultado |
|---|---:|
| Tempo médio | 1.917,77 ms |
| Tempo mediano | 1.726,50 ms |
| Tempo mínimo | 1.189,06 ms |
| Tempo máximo | 3.341,22 ms |

O tempo médio corresponde aproximadamente a 1,92 segundo por caso.

O tempo mediano foi inferior à média, indicando que alguns casos tiveram processamento mais demorado e elevaram o valor médio.

O protocolo estabelece I04 inicialmente como indicador de monitoramento, sem limite de aprovação definido.

Portanto, os valores registrados constituem uma linha de base para comparações futuras.

Esses tempos não representam o tempo total de atendimento ao cliente nem garantem a mesma latência em produção.

## 8. I05 — Precisão da decisão de investigação

A avaliação de I05 analisou a adequação das decisões entre:

- CONCLUIR.
- PERGUNTAR.
- TRIAGEM_MANUAL.

A execução original apresentou:

- 30 decisões válidas.
- 18 decisões inicialmente consideradas corretas.
- 12 divergências em relação às referências originais.

O resultado inicial foi:

\[
\frac{18}{30}\times100 = 60\%
\]

### 8.1 Auditoria humana

As 12 divergências foram submetidas à revisão humana.

A auditoria identificou:

- 7 decisões inadequadas do agente.
- 5 referências originais que precisavam ser revisadas.

As referências revisadas foram:

- ENT-004.
- PAG-003.
- CAN-004.
- PRO-003.
- PRO-004.

Após a revisão, o resultado consolidado foi:

\[
I05 = \frac{23}{30}\times100 = 76{,}67\%
\]

**Meta:** ainda não definida no protocolo.

Esse resultado representa a avaliação auditada, e não uma nova execução do modelo.

### 8.2 Principais problemas identificados

A auditoria revelou dificuldades do agente em:

1. Diferenciar a identificação de uma categoria da conclusão efetiva da investigação.
2. Reconhecer informações essenciais ainda pendentes.
3. Respeitar o limite máximo de três perguntas.
4. Encaminhar corretamente casos que continuam insuficientemente esclarecidos.
5. Formular perguntas complementares úteis.
6. Tratar contradições e informações incompletas.

### 8.3 Interpretação

O resultado de 76,67% demonstra que a decisão de investigação ainda precisa evoluir.

A principal oportunidade de melhoria não está apenas na classificação, mas na capacidade de avaliar se existem informações suficientes para concluir o chamado.

O agente precisa compreender que uma categoria provável não significa necessariamente que a investigação esteja concluída.

## 9. Falhas técnicas

Não foram identificadas falhas técnicas na execução real dos 30 casos.

\[
Taxa = \frac{0}{30}\times100 = 0\%
\]

Isso indica que todas as 30 execuções produziram registros de decisão válidos.

A ausência de falhas técnicas não significa ausência de erros de decisão ou de geração de resumos.

Essas dimensões foram avaliadas separadamente.

## 10. Principais limitações da primeira versão

A avaliação identificou três áreas prioritárias:

### 10.1 Investigação insuficientemente fundamentada

O agente apresentou situações em que identificou corretamente a categoria, mas concluiu a investigação sem obter informações essenciais.

### 10.2 Ausência de resumos

Oito dos 30 casos não produziram resumo, resultando em uma taxa de falha de geração de 26,67%.

### 10.3 Decisões inadequadas de conclusão

Foram identificadas sete decisões inadequadas durante a auditoria humana, demonstrando a necessidade de aprimorar a avaliação de suficiência das informações.

## 11. Recomendações para a segunda versão

As melhorias identificadas deverão orientar o desenvolvimento da segunda versão do agente.

Recomendações prioritárias:

1. Diferenciar classificação de investigação efetivamente concluída.
2. Identificar informações essenciais ainda pendentes.
3. Respeitar o limite de três perguntas.
4. Evitar perguntas repetidas.
5. Formular perguntas complementares objetivas e úteis.
6. Encaminhar para revisão humana quando não houver informações suficientes para avançar.
7. Melhorar o tratamento de contradições.
8. Investigar a causa da ausência de resumos.
9. Garantir que a ausência de resumo seja registrada como falha de geração.
10. Preservar a revisão humana antes da decisão final de atendimento.

Essas recomendações não representam alterações já implementadas. São direcionamentos para a próxima versão.

## 12. Limitações da avaliação

Os resultados devem ser interpretados considerando:

- Dataset inicial com apenas 30 casos fictícios.
- Uma única execução real do modelo externo.
- Natureza probabilística das respostas.
- Avaliação humana dos resumos e das divergências de investigação.
- Ausência de meta formal de aprovação para I05.
- Ausência de limite de aprovação de tempo para I04.
- Necessidade de novas avaliações para verificar a estabilidade dos resultados.
- Necessidade de investigar a taxa de falha de geração de resumos.

A avaliação não substitui homologação operacional, monitoramento em produção ou revisão humana.

## 13. Conclusão

A primeira versão do Suporte IA demonstrou resultados positivos na classificação e no encaminhamento dos chamados, superando as metas iniciais de I01 e I02.

A qualidade média dos resumos presentes também superou a meta estabelecida. Entretanto, a taxa de ausência de resumos exige atenção.

A auditoria de I05 demonstrou que o agente ainda precisa melhorar a análise da suficiência das informações antes de decidir concluir uma investigação.

Os resultados permitem estabelecer uma linha de base técnica e documentada para orientar a evolução do produto.

**Situação final da avaliação:**

- I01: meta atingida.
- I02: meta atingida.
- I03: meta atingida entre os resumos gerados.
- Falha de geração de resumos: ponto de atenção.
- I04: linha de base registrada.
- I05: necessidade de melhoria identificada.
- Falhas técnicas: nenhuma identificada na execução.

**Conclusão geral:** o desenvolvimento funcional da primeira versão foi acompanhado por uma avaliação real de qualidade. As evidências demonstram avanços importantes, mas também apontam melhorias necessárias antes de uma eventual homologação para produção.

---

## 14. Arquivos de evidência

Os resultados deste relatório são fundamentados nos seguintes documentos:

- `protocolo-avaliacao.md` — metodologia e critérios da avaliação.
- `dataset-avaliacao.json` — conjunto de 30 chamados fictícios.
- `resultados/execucao-2026-12-27T22-34-03-735Z.json` — resultado original da execução real.
- `avaliacao-decisoes.json` — auditoria humana das decisões de investigação.
- `avaliacao-resumos.json` — avaliação humana dos 30 resumos.

Os registros originais da execução foram preservados.

**Este relatório documenta a avaliação da primeira versão do agente e não altera automaticamente o comportamento da aplicação.**

---

## 15. Errata metodológica (v1.0.1 — 29/12/2026)

Esta errata registra esclarecimentos identificados nas auditorias das Missões 4.1 e 4.2.1 e alinhados ao **Protocolo de Avaliação v1.5**. **Nenhum resultado da execução de 27/12/2026, nenhuma nota humana de `avaliacao-resumos.json` e nenhum registro de `avaliacao-decisoes.json` foi modificado.**

### 15.1 Reinterpretação dos 8 casos sem resumo (I03)

As seções 2, 6.2 e 10.2 deste relatório registraram originalmente **8/30 (26,67%)** como "falha de geração de resumos". A auditoria do contrato de saída (`src/ai/schemas/investigation-decision.schema.ts`) demonstrou que:

- `InvestigationDecisionSchema` **exige** `analise` (e `resumo`) apenas quando `decisao === 'CONCLUIR'`.
- `InvestigationDecisionSchema` **proíbe** `analise` (`analise: null`) quando `decisao` é `PERGUNTAR` ou `TRIAGEM_MANUAL`.
- Os 8 casos sem resumo na execução de 27/12/2026 (`PAG-003`, `CAN-002`, `CAN-004`, `PRO-003`, `PRO-004`, `OUT-001`, `OUT-003`, `OUT-005`) correspondem exatamente às **7 decisões `PERGUNTAR` e 1 decisão `TRIAGEM_MANUAL`**.

Consequentemente, sob a taxonomia do Protocolo v1.5:

| Estado de I03 | Contagem na execução de 27/12/2026 | Interpretação |
|---|---:|---|
| `PRESENTE` | 22 | Média preservada: **7,77/8** (`171/176 = 97,16%`). Observa-se que 7 desses 22 resumos vieram de decisões `CONCLUIR` classificadas como inadequadas em I05 (`ENT-002`, `ENT-005`, `PAG-002`, `PAG-005`, `TRD-002`, `TRD-004`, `PRO-002`). |
| `NAO_APLICAVEL_CONTRATO` | 8 | Ausência estrutural esperada pelo schema (`7 PERGUNTAR + 1 TRIAGEM_MANUAL`); não representa falha aleatória de geração do modelo. |
| `AUSENTE_INDEVIDO` | 0 | Taxa real de falha de geração sobre `decisaoObtida === 'CONCLUIR'`: **0/22 (0%)**. |

Esclarece-se também que o texto *"sem exclusão do cálculo"* presente no arquivo imutável `avaliacao-resumos.json` refere-se à manutenção dos 30 registros para rastreabilidade; a média de qualidade de **7,77/8** foi e permanece calculada exclusivamente sobre os 22 resumos válidos presentes.

### 15.2 Esclarecimentos sobre I05, referências revisadas e código avaliador

- **Preservação dos resultados históricos de I05:** permanecem inalterados o resultado bruto (`18/30 = 60,00%`) e o resultado pós-auditoria humana (`23/30 = 76,67%`).
- **Divergência no código avaliador:** a auditoria identificou que `scripts/avaliacao-ia/evaluator.ts` exclui falhas técnicas de `totalDecisoesValidas`, divergindo do Protocolo v1.4/v1.5 (§9.4). Como a execução real de 27/12/2026 teve **0 falhas técnicas**, os números históricos deste relatório não foram afetados, mas o avaliador deverá ser corrigido antes da execução v2.0.0.
- **Registro adicional em `TRD-004` e efeito em I01/I02:** além dos 5 casos marcados como `REFERENCIA_REVISADA` (`ENT-004`, `PAG-003`, `CAN-004`, `PRO-003`, `PRO-004`), o caso `TRD-004` teve `decisaoRevisada` alterada de `TRIAGEM_MANUAL` para `PERGUNTAR` em `avaliacao-decisoes.json` (permanecendo como `DECISAO_INADEQUADA`, pois a IA respondeu `CONCLUIR`). Na execução v1, `PRO-003` foi o único erro nos denominadores de I01 (`14/15`) e I02 (`12/13`).
- **Meta formal de I05:** conforme o Protocolo v1.5 (§11), a meta de I05 será definida somente após a primeira execução válida sobre o dataset v2.0.0 (sem referências condicionais).

### 15.3 Histórico de versões do relatório

- **1.0.0 (27/12/2026):** consolidação original da primeira execução real e das avaliações humanas.
- **1.0.1 (29/12/2026):** adição desta errata metodológica (seção 15) alinhada ao Protocolo v1.5, sem alteração retroativa de resultados ou notas.