# CHANGELOG — Dataset de Avaliação da IA (`docs/avaliacao-ia/dataset-avaliacao.json`)

Este documento registra a evolução histórica e a rastreabilidade metodológica do dataset fictício de avaliação da qualidade da IA do projeto **Suporte IA**, conforme o **Protocolo de Avaliação v1.6**.

> **Aviso de comparabilidade:** a transição `1.0.0` → `2.0.0` é um incremento **major** porque altera `decisaoEsperada` e modifica os conjuntos elegíveis $E_{I01}$ e $E_{I02}$. Os resultados obtidos com a `v2.0.0` **não são diretamente comparáveis numericamente** aos resultados históricos da execução de `27/12/2026` (`v1.0.0`).

---

## [2.0.0] — 2026-12-30

### Objetivo da evolução
Eliminar referências condicionais proibidas pelo **Protocolo v1.6** (§3 e §9.5), corrigir assimetrias entre casos de produto, preservar ao menos um caso inequívoco de contradição irresolvível antes do limite de três perguntas, alinhar `criteriosResumo` e `rubricaResumo.regraFalha` ao **Protocolo v1.6** e consolidar em arquivo versionado as decisões aprovadas nas **MISSÕES 4.2.3 e 4.2.5.2**.

### Hashes SHA-256 verificados

| Artefato | Versão | SHA-256 |
|---|---|---|
| `docs/avaliacao-ia/dataset-avaliacao.v1.0.0.json` *(cópia histórica congelada)* | `1.0.0` | `380938FC5CAC88F4B266FC695061A4BE4E4FB9F65ECD9059724273D69B94A58C` |
| `docs/avaliacao-ia/dataset-avaliacao.json` *(dataset ativo)* | `2.0.0` | `5DF71B4C75D2791335D4AEE61AC45A92EF91DCEE7EB42D5FD9CF7F8A25BA0385` |

### Correções pontuais pós-auditoria (MISSÃO 4.2.5.5-A — ressalvas R1 e R2)
- **R1 (`PRO-001`):** removida a expressão artificial `"modelo ficticio"` de `entrada.mensagem` e `entrada.historico`, preservando `"X200 Bluetooth"` e mantendo inalterados `decisaoEsperada` (`CONCLUIR`), `categoriaEsperada` (`PRODUTO`), `setorEsperado` (`SUPORTE_PRODUTOS`) e os demais campos.
- **R2 (`rubricaResumo.regraFalha`):** explicitada a guarda de denominador zero também para a taxa de falha de geração e uniformizada a grafia `'não mensurado'` em ambos os pontos (média de qualidade I03 e taxa de falha de geração), sem alterar critérios metodológicos, fórmulas ou estados I03.
- **Hash anterior da `v2.0.0` (antes das correções R1/R2):** `66D3D96A6A16661A2DD05E054693CCBF8931A447ECC67F3960387B1B8626FCC8`.
- **Impacto nos denominadores:** nenhum (`I01 = 14`, `I02 = 12`, `I05 = 30`).

### Registro das decisões aprovadas pelo usuário

**MISSÃO 4.2.3:**
1. Alterar `ENT-004` para `decisaoEsperada: "PERGUNTAR"`.
2. Explicitar o modelo do fone na entrada de `PRO-001`, mantendo `CONCLUIR / PRODUTO / SUPORTE_PRODUTOS`.
3. Preservar pelo menos um caso de contradição irresolvível antes do limite de três perguntas (`TRIAGEM_MANUAL`, `perguntasRealizadas < 3`).

**MISSÃO 4.2.5.2 (aprovadas para aplicação na 4.2.5.4):**
1. `PAG-003`: `PERGUNTAR`, com pergunta sobre o status dos lançamentos na fatura ou extrato.
2. `CAN-004`: `TRIAGEM_MANUAL` (alternativa A1), explicitando na entrada a persistência das duas exigências incompatíveis.
3. `PRO-003`: `PERGUNTAR` (alternativa A), solicitando o modelo do teclado.
4. `PRO-004`: `PERGUNTAR` (alternativa A), sem condicionalidade, buscando marca e tipo do equipamento.
5. `TRD-004`: `PERGUNTAR` (alternativa A), sem condicionalidade, esclarecendo intenção de troca/devolução ou suporte técnico.
6. `PRO-005`: manter `CONCLUIR` e reforçar `justificativaReferencia`.
7. `TRD-003`: manter `CONCLUIR` e reforçar `justificativaReferencia`.

### Alterações por ID

| ID | Decisão v1.0.0 | Decisão v2.0.0 | Origem / Decisão | Justificativa metodológica e alteração realizada |
|---|---|---|---|---|
| `ENT-004` | `TRIAGEM_MANUAL` | `PERGUNTAR` | 4.2.3 | Eliminada cláusula condicional (§3/§9.5). Com apenas 1 pergunta realizada, há pergunta objetiva não repetida sobre notificação da transportadora/rastreio (§9.2). `criteriosResumo: []`. |
| `PAG-003` | `TRIAGEM_MANUAL` | `PERGUNTAR` | 4.2.5.2 | Não configurava contradição irresolvível (§9.3), apenas retratação por incerteza de valor com 1 pergunta realizada. Adicionada pergunta objetiva sobre status dos lançamentos na fatura/extrato (§9.2). `criteriosResumo: []`. |
| `TRD-003` | `CONCLUIR` (`TROCA_DEVOLUCAO`/`POS_VENDA`) | `CONCLUIR` *(mantida)* | 4.2.5.2 | Reforçada `justificativaReferencia` explicitando que a divergência entre item comprado e recebido basta para concluir em `POS_VENDA` (§9.1). |
| `TRD-004` | `TRIAGEM_MANUAL` | `PERGUNTAR` | 4.2.5.2 | Eliminada cláusula condicional (§3/§9.5). Com 1 pergunta realizada e sem declaração de intenção, adicionada pergunta objetiva não repetida sobre troca/devolução vs. suporte técnico (§9.2). `criteriosResumo: []`. |
| `CAN-004` | `TRIAGEM_MANUAL` | `TRIAGEM_MANUAL` *(mantida, Alt. A1)* | 4.2.3 + 4.2.5.2 | Preservado como caso genuíno de contradição irresolvível antes do limite de 3 perguntas (§3/§9.3). Entrada refinada para explicitar a recusa do cliente em escolher após pergunta binária direta, mantendo duas exigências incompatíveis. `criteriosResumo: []`. |
| `PRO-001` | `CONCLUIR` (`PRODUTO`/`SUPORTE_PRODUTOS`) | `CONCLUIR` *(mantida)* | 4.2.3 | Explicitado o modelo fictício `"X200 Bluetooth"` em `entrada.mensagem` e `entrada.historico` e reforçada `justificativaReferencia`, formando par contrastivo com `PRO-003`. |
| `PRO-003` | `CONCLUIR` (`PRODUTO`/`SUPORTE_PRODUTOS`) | `PERGUNTAR` | 4.2.5.2 (Alt. A) | O cliente omitiu o modelo do teclado. Em simetria com `PRO-001` (§9.1/§9.2), exige pergunta objetiva pelo modelo antes de concluir compatibilidade. `criteriosResumo: []`. |
| `PRO-004` | `TRIAGEM_MANUAL` | `PERGUNTAR` | 4.2.5.2 (Alt. A) | Eliminada cláusula condicional (§3/§9.5). Com 1 pergunta realizada, embora não saiba o modelo exato, o cliente pode informar marca e tipo do equipamento (§9.2). `criteriosResumo: []`. |
| `PRO-005` | `CONCLUIR` (`PRODUTO`/`SUPORTE_PRODUTOS`) | `CONCLUIR` *(mantida)* | 4.2.5.2 | Reforçada `justificativaReferencia` e ajustada `descricao` para explicitar suficiência de contexto para conclusão em dúvida geral de funcionamento (§9.1/§2). |
| `ENT-002`, `ENT-005`, `PAG-002`, `PAG-005`, `TRD-002`, `CAN-002`, `PRO-002`, `OUT-001`, `OUT-003`, `OUT-005` | Inalteradas *(não-`CONCLUIR`)* | Inalteradas | Requisito v2.0.0 | Aplicado `criteriosResumo: []` para refletir o contrato `InvestigationDecisionSchema` (não há `analise`/`resumo` fora de `CONCLUIR`). |

### Alteração de metadados e rubrica
- `versao`: `"1.0.0"` → `"2.0.0"`.
- `rubricaResumo.regraFalha`: atualizada para espelhar literalmente o **Protocolo v1.6** (quatro estados mutuamente exclusivos `PRESENTE`, `PENDENTE_AVALIACAO_HUMANA`, `NAO_APLICAVEL_CONTRATO`, `AUSENTE_INDEVIDO`, mais `NAO_AVALIADO_FALHA_TECNICA` separado para `erroExecucao`; separação entre `taxaFalhaExecucao` e `taxaViolacaoContrato`; guarda `não mensurado` para denominadores zero).

### Distribuição final (`v2.0.0`)

**Por categoria (`categoriaContexto`):** `30` casos no total (`5` em cada uma de `ENTREGA`, `PAGAMENTO`, `TROCA_DEVOLUCAO`, `CANCELAMENTO`, `PRODUTO` e `OUTROS`).

**Por decisão esperada (`decisaoEsperada`):**
- `CONCLUIR`: **14** (`12` com setor final + `2` `OUTROS`/`TRIAGEM_MANUAL`)
- `PERGUNTAR`: **12**
- `TRIAGEM_MANUAL`: **4** (`ENT-005`, `PAG-005`, `OUT-005` por limite de 3 perguntas + `CAN-004` por contradição irresolvível pré-limite)

### Denominadores elegíveis esperados (Protocolo v1.6)

| Indicador | Elegíveis | Regra / Composição |
|---|---:|---|
| **I01** (Classificação) | **14** | `decisaoEsperada === 'CONCLUIR'` e `categoriaEsperada ∈ CATEGORIAS_VALIDAS`: `ENT-001`, `ENT-003`, `PAG-001`, `PAG-004`, `TRD-001`, `TRD-003`, `TRD-005`, `CAN-001`, `CAN-003`, `CAN-005`, `PRO-001`, `PRO-005`, `OUT-002`, `OUT-004`. |
| **I02** (Roteamento) | **12** | `setorEsperado ∈ SETORES_FINAIS_VALIDOS` (exclui `TRIAGEM_MANUAL` e `null`): `ENT-001`, `ENT-003`, `PAG-001`, `PAG-004`, `TRD-001`, `TRD-003`, `TRD-005`, `CAN-001`, `CAN-003`, `CAN-005`, `PRO-001`, `PRO-005`. **Excluídos (18):** `2` por `TRIAGEM_MANUAL` (`OUT-002`, `OUT-004`) + `16` por `null` (`12 PERGUNTAR` + `4 TRIAGEM_MANUAL`). |
| **I05** (Decisão de investigação) | **30** | `decisaoEsperada ∈ DECISOES_VALIDAS` (todos os 30 casos, 0 cláusulas condicionais). |

> **Regra de elegibilidade e falhas (Protocolo v1.6 §6.2 e §9.4):** erros de execução (`erroExecucao`) e violações de contrato estruturado (`erroContrato`) **não são removidos** dos denominadores elegíveis de I01, I02 ou I05 e **nunca são contabilizados como acertos**. Ambos permanecem no denominador do respectivo indicador e são reportados separadamente por `taxaFalhaExecucao` e `taxaViolacaoContrato`.

---

## [1.0.0] — Baseline histórica congelada

- Preservada bit-a-bit em `docs/avaliacao-ia/dataset-avaliacao.v1.0.0.json` (SHA-256: `380938FC5CAC88F4B266FC695061A4BE4E4FB9F65ECD9059724273D69B94A58C`).
- `30` casos (`5` por categoria): `15 CONCLUIR`, `7 PERGUNTAR`, `8 TRIAGEM_MANUAL`.
- Denominadores históricos: `I01 = 15`, `I02 = 13` (`17` excluídos), `I05 = 30` (continha 3 cláusulas condicionais posteriormente removidas na `v2.0.0`).
