# Execução e Rastreabilidade — Avaliação da IA (Protocolo v1.6)

> Documentação operacional implementada e corrigida na **MISSÃO 4.2.8** (`scripts/avaliacao-ia/`). Não autoriza chamadas reais à OpenAI nem uso em produção.

---

## 1. Estados de I03 (`I03SummaryStatus`)

Implementados em `scripts/avaliacao-ia/summary-evaluator.ts` (`classifyI03SummaryStatus` e `evaluateI03Summaries`) e preenchidos automaticamente em cada `EvaluationObservation.statusResumo` pelo `evaluator.ts`.

Guarda primária: **`erroExecucao`** (não `erroContrato`).

| Estado | Regra determinística | Entra em média I03 ($V$)? | Entra em falha de geração ($E_{\text{res}}$)? |
|---|---|---|---|
| `PRESENTE` | `erroExecucao === undefined`, `decisaoObtida === 'CONCLUIR'`, resumo válido e avaliação humana concluída (`resumoAvaliado === resumoObtido`, sem duplicidade de `casoId` e `pontuacaoTotal` consistente) | Sim | Sim (denominador) |
| `PENDENTE_AVALIACAO_HUMANA` | `erroExecucao === undefined`, `decisaoObtida === 'CONCLUIR'`, resumo válido, sem avaliação humana | Não | Sim (denominador) |
| `NAO_APLICAVEL_CONTRATO` | `erroExecucao === undefined` e `decisaoObtida ∈ {'PERGUNTAR', 'TRIAGEM_MANUAL'}` | Não | Não |
| `AUSENTE_INDEVIDO` | `erroExecucao === undefined`, `decisaoObtida === 'CONCLUIR'` e resumo ausente/vazio/inválido | Não | Sim (numerador e denominador) |
| `NAO_AVALIADO_FALHA_TECNICA` | `erroExecucao !== undefined` (inclui exceções, fallbacks técnicos de `TECHNICAL_FALLBACK_REASONS` e retornos nulos/indefinidos/decisões fora do enum) | Não | Não |

- Resumos `PENDENTE_AVALIACAO_HUMANA`, `AUSENTE_INDEVIDO`, `NAO_APLICAVEL_CONTRATO` e `NAO_AVALIADO_FALHA_TECNICA` **nunca** recebem nota humana fictícia.
- `summary-evaluation-validator.ts` aceita `resumoAvaliado: null`, `pontuacoes: null` e `pontuacaoTotal: null` para `AUSENTE_INDEVIDO`, `NAO_APLICAVEL_CONTRATO` e `NAO_AVALIADO_FALHA_TECNICA`, rejeitando pontuações numéricas fictícias nesses estados.
- Documentos novos (`versao >= 2.0.0`) exigem metadados §10.3.2 (`versaoProtocolo`, `versaoDataset`, `execucaoId`) e `dataAvaliacao` em ISO-8601 completo com hora e fuso horário. Documentos legados `1.0.0` mantêm compatibilidade retroativa.
- Quando `|V| === 0`, `mediaQualidade` e `aproveitamentoPercentual` retornam **`'não mensurado'`**.
- Quando `|E_res| === 0`, `taxaFalhaGeracaoPercentual` retorna **`'não mensurado'`**.

---

## 2. Metadados de rastreabilidade (§10.3)

`scripts/avaliacao-ia/runner.ts` resolve, lê e valida o dataset **antes** de inicializar `NestFactory.createApplicationContext(EvaluationModule)`. Após o bootstrap, lê `OPENAI_MODEL` via `ConfigService` (sem leitura manual de `.env`).

```json
{
  "metadata": {
    "execucaoId": "execucao-2026-12-31T01-45-00-000Z-a1b2c3d4",
    "projeto": "Suporte IA",
    "tipoExecucao": "MOCK",
    "modelo": "mock-local",
    "versaoCodigo": "604902b",
    "versaoProtocolo": "1.6",
    "versaoDataset": "2.0.0",
    "datasetSha256": "<SHA-256 HEX MAIUSCULO DO ARQUIVO LIDO>",
    "executadoEm": "2026-12-31T01:45:00.000Z",
    "ambiente": "node v24.x.x",
    "totalFalhasExecucao": 0,
    "taxaFalhaExecucao": 0,
    "totalViolacoesContrato": 0,
    "taxaViolacaoContrato": 0,
    "totalFalhasTecnicas": 0,
    "taxaFalhaTecnica": 0
  }
}
```

- `datasetSha256`: calculado com `crypto.createHash('sha256')` diretamente sobre o mesmo `Buffer` passado a `JSON.parse`.
- `versaoCodigo`: obtido via `git rev-parse --short HEAD` (fallback explícito `'desconhecido'` se indisponível — nunca fabricado).
- `execucaoId`: timestamp ISO seguro + 8 caracteres de UUIDv4 para unicidade.

---

## 3. Compatibilidade de dataset e comandos de execução

- **Dataset compatível com o runner:** **`docs/avaliacao-ia/dataset-avaliacao.json` (`v2.0.0`)**.
- **Dataset histórico `v1.0.0` (`dataset-avaliacao.v1.0.0.json`):** preservado apenas para consulta histórica. **Não** é compatível com o validador atual porque seus casos não-`CONCLUIR` possuem `criteriosResumo` preenchido (`CRITERIOS_RESUMO_INDEVIDO`).

Comandos utilizando **exclusivamente ferramentas já instaladas** no repositório (`typescript` via `npx tsc` e `node` 24 — `tsx` não é utilizado):

```powershell
# 1. Compilar com o TypeScript do projeto (gera dist/scripts/avaliacao-ia/runner.js)
npx tsc

# 2. Executar avaliação (somente quando autorizado — usa OpenAI real!)
node dist/scripts/avaliacao-ia/runner.js
# ou informando dataset v2.0.0 compatível:
node dist/scripts/avaliacao-ia/runner.js --dataset docs/avaliacao-ia/dataset-avaliacao.json
node dist/scripts/avaliacao-ia/runner.js --dataset=docs/avaliacao-ia/dataset-avaliacao.json
```

> **Testes locais sem chamadas externas (recomendado):**
> ```powershell
> npx vitest run scripts/avaliacao-ia/
> ```

> **Atenção:** a execução CLI com `tipoExecucao: 'REAL'` consome a API da OpenAI e exige autorização explícita (**MISSÃO 4.2.9**).

---

## 4. Limitações conhecidas

- O `runner.ts` não lê `.env` diretamente; em execução CLI, `OPENAI_MODEL` é obtido do `ConfigService` após o bootstrap do `NestFactory`.
- A avaliação humana de resumos continua sendo um processo manual externo (`avaliacao-resumos*.json`) vinculado por `execucaoId` e `casoId`.
- Os datasets congelados (`dataset-avaliacao.v1.0.0.json` e `dataset-avaliacao.json` v2.0.0) não são modificados por este fluxo.
