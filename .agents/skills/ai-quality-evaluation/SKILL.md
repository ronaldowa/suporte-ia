---
name: ai-quality-evaluation
description: Avaliação sistemática da qualidade da IA do Suporte IA, incluindo classificação, roteamento, resumos, decisões de investigação, falhas técnicas, métricas e regressão (Protocolo v1.6).
---

# AI Quality Evaluation

> Sincronizada com `docs/avaliacao-ia/protocolo-avaliacao.md` **v1.6** (29/12/2026).

## 1. Objetivo

Estabelecer procedimentos para avaliar a qualidade, consistência e confiabilidade das decisões produzidas pela IA no projeto Suporte IA.

A avaliação deve gerar resultados verificáveis, rastreáveis e reproduzíveis, sem alterar automaticamente o comportamento da aplicação.

## 2. Escopo

Avaliar:

- Classificação dos chamados (**I01**).
- Encaminhamento final para o setor responsável (**I02**).
- Qualidade e presença dos resumos (**I03**).
- Tempo de processamento (**I04**).
- Precisão da decisão de investigação entre `CONCLUIR`, `PERGUNTAR` e `TRIAGEM_MANUAL` (**I05**).
- Taxa independente de falhas técnicas.
- Regressões após alterações no sistema.

Categorias do projeto:

- `ENTREGA`
- `PAGAMENTO`
- `TROCA_DEVOLUCAO`
- `CANCELAMENTO`
- `PRODUTO`
- `OUTROS`

Setores:

- `LOGISTICA`
- `FINANCEIRO`
- `POS_VENDA`
- `ATENDIMENTO`
- `SUPORTE_PRODUTOS`
- `TRIAGEM_MANUAL`

`TRIAGEM_MANUAL` representa encaminhamento para análise humana, **não** um setor final de atendimento.

## 3. Procedimento de avaliação

Antes de executar:

1. Identifique a versão do código avaliado (commit hash curto).
2. Consulte o protocolo de avaliação vigente (`docs/avaliacao-ia/protocolo-avaliacao.md`, v1.6).
3. Consulte o dataset de referência e sua versão (`docs/avaliacao-ia/dataset-avaliacao.json`).
4. Verifique se há referências condicionais ou ambíguas pendentes antes de calcular I05.
5. Confirme se a avaliação é controlada (`MOCK`), real (`REAL`) ou humana (`HUMANA`).
6. Identifique alterações que possam afetar os resultados.

Não altere o dataset de referência sem autorização; alterações de referência exigem versionamento major preservando a versão anterior congelada (ex.: `dataset-avaliacao.v1.0.0.json`).

## 4. Indicadores

Utilize os indicadores definidos no Protocolo v1.6:

- **I01** — Precisão da classificação (meta inicial: ≥ 90%).
- **I02** — Precisão do encaminhamento final (meta inicial: ≥ 90%).
- **I03** — Qualidade dos resumos `PRESENTE` (meta inicial: ≥ 6,5/8) + taxa de falha de geração (`AUSENTE_INDEVIDO`).
- **I04** — Tempo de processamento em ms (monitoramento inicial, sem limite definido).
- **I05** — Precisão da decisão de investigação (meta a definir após a primeira execução válida sobre o dataset v2.0.0).
- **Taxa de falha de execução** — indicador independente (`execuções com erroExecucao / total de execuções × 100`).
- **Taxa de violação de contrato** — indicador independente (`execuções com erroContrato / total de execuções × 100`). *(Se exibida de forma consolidada como taxa de falha técnica, deve sempre acompanhar as duas taxas separadas, sem confundir uma com a outra.)*

**Guarda de denominador zero:** quando o denominador de qualquer indicador ($|E_{I01}|$, $|E_{I02}|$, $|V|$, $|E_{\text{res}}|$, $|E_{I05}|$ ou total de execuções) for zero, o resultado deve ser reportado como **`não mensurado`** — nunca como `0`, `0%`, `NaN` ou `100%` artificial.

Não invente resultados ou limites de aprovação. Diferencie resultados medidos (`REAL`), simulados (`MOCK`), automatizados e avaliações humanas (`HUMANA`).

## 5. Avaliação de classificação (I01)

- **Conjunto válido:** `CATEGORIAS_VALIDAS = {'ENTREGA', 'PAGAMENTO', 'TROCA_DEVOLUCAO', 'CANCELAMENTO', 'PRODUTO', 'OUTROS'}`.
- **Elegibilidade ($E_{I01}$):** somente casos com `decisaoEsperada === 'CONCLUIR'` e `categoriaEsperada ∈ CATEGORIAS_VALIDAS` (inclui `OUTROS` quando a referência exigir `CONCLUIR`). Valores ausentes ou fora de `CATEGORIAS_VALIDAS` quando `decisaoEsperada === 'CONCLUIR'` devem ser identificados como **erros de dados**, nunca tratados como referências elegíveis.
- **Acerto:** `erroExecucao === undefined`, `erroContrato === undefined` (saída estruturalmente válida), `decisaoObtida === 'CONCLUIR'` e `categoriaObtida === categoriaEsperada`.
- **Falhas de execução e violações de contrato:** exceções, fallbacks técnicos e violações de contrato (ex.: `CONCLUIR` com `categoria === null` ou sem resumo válido) permanecem obrigatoriamente no denominador $E_{I01}$ e nunca contam como acerto.
- **Fórmula:** `I01 (%) = (classificações corretas / |E_I01|) × 100` (se $|E_{I01}| = 0$, reportar `não mensurado`).
- Casos esperados como `PERGUNTAR` ou `TRIAGEM_MANUAL` legítima não integram o denominador de I01.

## 6. Avaliação de roteamento (I02)

- **Conjunto válido:** `SETORES_FINAIS_VALIDOS = {'LOGISTICA', 'FINANCEIRO', 'POS_VENDA', 'ATENDIMENTO', 'SUPORTE_PRODUTOS'}` *(exclui `TRIAGEM_MANUAL` e `null`)*.
- **Elegibilidade ($E_{I02}$):** somente casos com `setorEsperado ∈ SETORES_FINAIS_VALIDOS`.
- **Exclusões obrigatórias e erros de dados:** casos com `setorEsperado === 'TRIAGEM_MANUAL'` (incluindo `OUTROS`) ou `setorEsperado === null` (`PERGUNTAR` / `TRIAGEM_MANUAL`) não entram no denominador; informe sempre a quantidade excluída. Valores fora dos setores conhecidos (`SETORES_FINAIS_VALIDOS ∪ {'TRIAGEM_MANUAL', null}`) devem ser identificados como **erros de dados**, nunca tratados como referências elegíveis.
- **Acerto:** `erroExecucao === undefined`, `erroContrato === undefined` (saída estruturalmente válida), `decisaoObtida === 'CONCLUIR'` e `setorObtido === setorEsperado`.
- **Falhas de execução e violações de contrato:** permanecem obrigatoriamente no denominador $E_{I02}$ e nunca contam como acerto.
- **Fórmula:** `I02 (%) = (encaminhamentos corretos / |E_I02|) × 100` (se $|E_{I02}| = 0$, reportar `não mensurado`).
- Não confunda classificação da IA com mapeamento determinístico de `RoutingService`.

## 7. Avaliação de resumos (I03)

Respeite o contrato vigente em `InvestigationDecisionSchema`: `CONCLUIR` exige `analise.resumo` não vazio; `PERGUNTAR` e `TRIAGEM_MANUAL` proíbem `analise` (`analise: null`).

Para não mascarar resumos ausentes por causa da validação estrutural, I03 usa **`erroExecucao`** (falha de execução sem resultado utilizável: exceção ou fallback técnico) como guarda primária — distinta de **`erroContrato`** (saída estruturalmente inválida obtida sem falha de execução). Uma mesma ocorrência pode ter classificações complementares por indicador:

- `CONCLUIR` obtido **sem falha de execução** (`erroExecucao === undefined`), mas com resumo ausente, vazio ou inválido (inclusive `analise === null`): em **I03 é `AUSENTE_INDEVIDO`** (entra na taxa de falha de geração); em **I01, I02 e I05 é saída inválida** (nunca conta como acerto e integra a **taxa de violação de contrato**, sem ser apresentada como falha de execução).
- Falha de execução sem decisão utilizável (`erroExecucao !== undefined`): em **I03 é `NAO_AVALIADO_FALHA_TECNICA`** (não confundida com ausência estrutural nem com falha de geração); integra a **taxa de falha de execução** e permanece nos denominadores de **I01, I02 e I05** quando elegível sem contar como acerto.

Classifique casos com decisão obtida sem falha de execução em exatamente um dos **quatro estados mutuamente exclusivos**, e identifique separadamente falhas de execução sem decisão utilizável:

- **`PRESENTE`:** `erroExecucao === undefined`, `decisaoObtida === 'CONCLUIR'`, resumo válido e **avaliação humana concluída**.
- **`PENDENTE_AVALIACAO_HUMANA`:** `erroExecucao === undefined`, `decisaoObtida === 'CONCLUIR'`, resumo válido, mas **ainda sem avaliação humana** (fora da média I03 até avaliação concluída; integra o denominador de $E_{\text{res}}$).
- **`NAO_APLICAVEL_CONTRATO`:** `erroExecucao === undefined` e `decisaoObtida ∈ {PERGUNTAR, TRIAGEM_MANUAL}` (ausência estrutural esperada; não é falha de geração, não recebe nota `0` e não entra na média nem em $E_{\text{res}}$).
- **`AUSENTE_INDEVIDO`:** `erroExecucao === undefined`, `decisaoObtida === 'CONCLUIR'` e resumo ausente, vazio ou inválido (falha real de geração; não recebe nota humana fictícia `0` na média; entra no numerador e denominador de $E_{\text{res}}$).
- **`NAO_AVALIADO_FALHA_TECNICA` *(separado)*:** `erroExecucao !== undefined` (falha de execução sem resultado utilizável — exceção ou fallback técnico que impeça decisão válida; reportado separadamente sem ser confundido com ausência estrutural ou falha de geração, e sem nota fictícia `0`).

Utilize a rubrica oficial (0 a 8 pontos por resumo, 4 critérios de 0 a 2):

- Fidelidade aos fatos.
- Identificação do problema principal.
- Preservação de informações importantes.
- Ausência de alucinações / invenções.

**Fórmulas e guardas de denominador zero:**

- `I03 (média) = Σ pontuação dos resumos PRESENTE / |V|` *(onde $|V| = |\text{PRESENTE}|$; se $|V| = 0$, reportar **`não mensurado`**).*
- `Aproveitamento (%) = (Σ pontuação / (|V| × 8)) × 100` *(se $|V| = 0$, reportar **`não mensurado`**).*
- `Taxa de falha de geração (%) = |AUSENTE_INDEVIDO| / |E_res| × 100` *(onde $E_{\text{res}} = \{c : \text{erroExecucao}(c) = \varnothing \land \text{decisaoObtida}(c) = \text{CONCLUIR}\}$, ou seja, `PRESENTE + PENDENTE_AVALIACAO_HUMANA + AUSENTE_INDEVIDO`; se $|E_{\text{res}}| = 0$, reportar **`não mensurado`**).*
- Informe separadamente as contagens de `PENDENTE_AVALIACAO_HUMANA`, `NAO_APLICAVEL_CONTRATO` e `NAO_AVALIADO_FALHA_TECNICA`.

A avaliação humana deve permanecer identificada como `HUMANA`. Não substitua avaliações humanas por notas automáticas sem aprovação explícita.

## 8. Avaliação de decisão de investigação (I05), falhas de execução e violações de contrato

- **Conjunto válido:** `DECISOES_VALIDAS = {'CONCLUIR', 'PERGUNTAR', 'TRIAGEM_MANUAL'}`.
- **Elegibilidade ($E_{I05}$):** todos os casos do dataset com `decisaoEsperada ∈ DECISOES_VALIDAS`. Valores ausentes ou fora de `DECISOES_VALIDAS` devem ser identificados como **erros de dados**, nunca tratados como referências elegíveis.
- **Acerto:** `erroExecucao === undefined`, `erroContrato === undefined` (saída estruturalmente válida) e `decisaoObtida === decisaoEsperada`.
- **Integridade do contrato e falhas de execução:** tanto **falhas de execução** (`erroExecucao`: exceções lançadas e fallbacks técnicos como `'Não foi possível concluir a investigação automaticamente.'` e `'A IA não forneceu uma categoria válida para a conclusão.'`) quanto **violações de contrato estruturado** (`erroContrato`: `CONCLUIR` com `categoria === null`, `analise === null` ou `resumo` vazio, `PERGUNTAR` sem `pergunta` ou com `analise`, `TRIAGEM_MANUAL` sem `motivoTriagem` ou com `analise`/`pergunta`) **nunca podem contar como acertos em I01, I02 ou I05** e **permanecem obrigatoriamente nos denominadores de I01, I02 e I05 sempre que o caso for elegível**. As duas taxas devem ser reportadas **separadamente**, sem apresentar violação de contrato como falha de execução (nem o inverso). Em I03, `CONCLUIR` obtido sem `erroExecucao` mas sem resumo válido continua classificado como `AUSENTE_INDEVIDO` (ver §7).
- **Fórmula de I05:** `I05 (%) = (decisões corretas / |E_I05|) × 100` (se $|E_{I05}| = 0$, reportar `não mensurado`).
- **Taxa de falha de execução:** `taxaFalhaExecucao (%) = (execuções com erroExecucao / total de execuções) × 100` (se total = 0, reportar `não mensurado`).
- **Taxa de violação de contrato:** `taxaViolacaoContrato (%) = (execuções com erroContrato / total de execuções) × 100` (se total = 0, reportar `não mensurado`).
- **Taxa consolidada de falha técnica *(opcional, apenas junto às duas parcelas separadas)*:** `taxaFalhaTecnica (%) = (execuções com erroExecucao ou erroContrato / total de execuções) × 100` (se total = 0, reportar `não mensurado`).
- Separe explicitamente `I05_automatizado` (contra o dataset congelado) de `I05_auditado_humano` (revisão `POST_HOC`).

## 9. Desempenho (I04)

Registre em milissegundos, incluindo execuções com falha técnica:

- Tempo mínimo, máximo, médio e mediano.
- Origem da execução (`REAL` vs `MOCK`) e ambiente.

Não compare resultados obtidos em ambientes diferentes sem registrar essa limitação.

## 10. Regressão

Após mudanças relevantes:

1. Execute os testes automatizados.
2. Execute a avaliação de referência (somente com autorização quando envolver API externa).
3. Compare os resultados sobre a **mesma versão** do dataset.
4. Identifique melhorias, regressões e divergências.

Não considere uma melhoria isolada como evidência de melhoria geral da IA.

## 11. Segurança, rastreabilidade e integridade

- Utilize dados fictícios ou devidamente autorizados; não exponha dados pessoais, `.env`, credenciais ou chaves de API.
- Não execute chamadas reais à API sem autorização explícita.
- Não altere automaticamente o comportamento da IA com base nos resultados.
- Preserve integralmente execuções e registros humanos anteriores (imutáveis).
- Não manipule métricas para melhorar artificialmente a avaliação.
- Exija em novas execuções os metadados mínimos do Protocolo v1.6 (§10.3): `execucaoId`, `tipoExecucao`, `modelo`, `versaoCodigo`, `versaoProtocolo`, `versaoDataset`, `datasetSha256`, `executadoEm`, `ambiente`, `totalFalhasExecucao`, `taxaFalhaExecucao`, `totalViolacoesContrato`, `taxaViolacaoContrato` (e, quando exibido o consolidado, `totalFalhasTecnicas` e `taxaFalhaTecnica`) — e em avaliações humanas: `avaliador` nominal, `dataAvaliacao` ISO-8601 com hora/fuso, `statusResumo` (`PRESENTE`, `PENDENTE_AVALIACAO_HUMANA`, `NAO_APLICAVEL_CONTRATO`, `AUSENTE_INDEVIDO`, `NAO_AVALIADO_FALHA_TECNICA`) e `observacoes` nos descontos ou em `AUSENTE_INDEVIDO`.

## 12. Entregáveis

Uma avaliação deve apresentar:

1. Versão do código (`versaoCodigo`), protocolo (`versaoProtocolo`) e dataset (`versaoDataset`).
2. Origem (`REAL`, `MOCK` ou `HUMANA`) e metodologia.
3. Resultados por indicador (I01, I02, I03, I04, I05, taxa de falha de execução e taxa de violação de contrato), sempre com valores absolutos e percentuais.
4. Erros e padrões identificados.
5. Comparação com avaliações anteriores, quando comparáveis.
6. Limitações e recomendações.

Se algum dado não estiver disponível, informe explicitamente.

## 13. Regras de execução e economia de tokens

- Respeite o escopo aprovado; não modifique arquivos nem execute commit/push sem autorização.
- Leia somente os arquivos necessários; seja objetivo e apresente métricas em formato compacto.
- Evite relatórios redundantes ou avaliações duplicadas, preservando detalhes essenciais para auditoria.
- Nunca sacrifique precisão para economizar tokens.

**Princípio:** toda conclusão deve ser sustentada por evidências mensuráveis ou avaliação humana documentada.
