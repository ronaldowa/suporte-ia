
# Homologação Funcional V1 — Suporte IA

**Projeto:** Suporte IA
**Repositório:** `ronaldowa/suporte-ia`
**Branch de referência:** `main`
**Commit de referência:** `dcb3c6d`
**Data de encerramento:** 28/12/2026
**Status:** Homologação funcional V1 concluída.

---

## 1. Objetivo

Este documento registra os resultados da homologação funcional da versão 1 do Suporte IA.

A homologação teve como objetivo verificar o comportamento da aplicação em cenários simulados de atendimento, contemplando a criação de chamados, investigação por inteligência artificial, classificação, sugestão de encaminhamento, interação conversacional e revisão humana.

Os testes foram realizados por meio de interações com a aplicação em ambiente local, utilizando o console para simular situações apresentadas por clientes e decisões tomadas por atendentes.

A homologação considera o comportamento funcional observado. Não representa certificação de segurança, garantia de precisão da IA, homologação comercial ou aprovação para produção.

## 2. Escopo homologado

Foram avaliados os seguintes comportamentos:

- Recebimento e criação de chamados.
- Investigação inicial pela IA.
- Solicitação de informações complementares ao cliente.
- Continuidade da investigação após respostas do cliente.
- Classificação de chamados.
- Sugestão de encaminhamento para setores.
- Encaminhamento para triagem manual quando não existem informações suficientes.
- Revisão e decisão humana sobre as recomendações da IA.
- Persistência dos resultados e consulta posterior dos chamados.

A decisão final sobre a classificação e o encaminhamento permanece sob responsabilidade humana.

## 3. Ambiente de execução

**Aplicação:** Suporte IA
**Framework:** NestJS
**Ambiente:** execução local
**Interface utilizada na homologação:** console PowerShell
**Porta local utilizada:** 3001

Os cenários envolveram operações de criação, consulta, resposta à investigação e revisão humana.

A alteração local de configuração da porta não constitui parte deste registro funcional nem foi incluída como alteração de código nesta homologação.

## 4. Cenários executados

### 4.1. Cenário 1 — Carlos: problema de entrega

**Situação apresentada:**

O cliente informou que comprou um notebook, que o pedido aparecia como enviado, mas não conseguia acompanhar a entrega e ainda não havia recebido o produto.

**Resultado da IA:**

- Categoria: `ENTREGA`
- Confiança: 0,98
- Setor sugerido: `LOGISTICA`
- Investigação: concluída
- Revisão humana: pendente

**Decisão humana:**

O atendente aprovou a classificação e o encaminhamento sugeridos.

**Resultado final:**

- Status: `APROVADO`
- Categoria final: `ENTREGA`
- Setor final: `LOGISTICA`
- Responsável pela revisão: `Administrador`

**Conclusão:** cenário aprovado. A recomendação da IA foi coerente com o problema apresentado e recebeu aprovação humana.

### 4.2. Cenário 2 — Mariana: cobrança duplicada

**Situação apresentada:**

A cliente informou que houve duas cobranças no cartão para uma única compra.

**Resultado da IA:**

- Categoria: `PAGAMENTO`
- Confiança: 0,98
- Setor sugerido: `FINANCEIRO`
- Investigação: concluída
- Revisão humana: pendente

**Decisão humana:**

O atendente aprovou a classificação e o encaminhamento sugeridos.

**Resultado final:**

- Status: `APROVADO`
- Categoria final: `PAGAMENTO`
- Setor final: `FINANCEIRO`
- Responsável pela revisão: `Administrador`

**Conclusão:** cenário aprovado. A IA identificou corretamente o problema de cobrança e sugeriu o setor financeiro.

### 4.3. Cenário 3 — Pedro: investigação conversacional

**Situação apresentada:**

O cliente iniciou o atendimento com uma mensagem genérica, informando apenas que havia um problema com uma compra.

**Comportamento da IA:**

A IA identificou a insuficiência de informações e solicitou esclarecimentos sobre o problema.

O cliente respondeu que havia sido cobrado duas vezes no cartão, embora tivesse realizado apenas uma compra.

**Resultado da investigação:**

- Categoria: `PAGAMENTO`
- Confiança: 0,99
- Setor sugerido: `FINANCEIRO`
- Perguntas realizadas: 1
- Investigação: concluída
- Revisão humana: pendente

**Decisão humana:**

O atendente aprovou a classificação e o encaminhamento sugeridos.

**Resultado final:**

- Status: `APROVADO`
- Categoria final: `PAGAMENTO`
- Setor final: `FINANCEIRO`

**Conclusão:** cenário aprovado. O fluxo conversacional conseguiu utilizar a resposta do cliente para complementar a análise e concluir a classificação.

### 4.4. Cenário 4 — Fernanda: troca ou devolução

**Situação apresentada:**

A cliente informou que o produto havia chegado diferente do esperado e que não sabia se poderia solicitar troca ou devolução.

**Comportamento da IA:**

A IA solicitou esclarecimentos para identificar a natureza do problema.

A cliente explicou que o produto havia sido recebido, mas não correspondia às expectativas, e que precisava entender as possibilidades de troca ou devolução.

**Resultado da investigação:**

- Categoria: `TROCA_DEVOLUCAO`
- Confiança: 0,88
- Setor sugerido: `POS_VENDA`
- Perguntas realizadas: 1
- Investigação: concluída
- Revisão humana: pendente

**Decisão humana:**

O atendente aprovou a classificação e o encaminhamento sugeridos.

**Resultado final:**

- Status: `APROVADO`
- Categoria final: `TROCA_DEVOLUCAO`
- Setor final: `POS_VENDA`

**Conclusão:** cenário aprovado. A IA conseguiu esclarecer a situação e identificar a categoria adequada.

### 4.5. Cenário 5 — Roberto: triagem manual

**Situação apresentada:**

O cliente informou que havia percebido algo errado com seu pedido, mas não conseguia identificar a natureza do problema.

**Comportamento da IA:**

A IA realizou três perguntas para tentar obter informações suficientes para uma classificação.

Mesmo após as respostas, o cliente não apresentou evidências que permitissem identificar o problema.

**Resultado da investigação:**

- Categoria: não definida.
- Confiança: 0.
- Setor sugerido: não definido.
- Perguntas realizadas: 3 de 3.
- Investigação: `ENCAMINHADA_TRIAGEM_MANUAL`
- Status do chamado: `TRIAGEM_MANUAL`

**Informações faltantes:**

Não havia detalhes suficientes para identificar o problema ou classificá-lo em uma categoria.

**Conclusão:** cenário aprovado. A IA respeitou o limite de perguntas, não inventou uma classificação e encaminhou o chamado para triagem manual.

A ausência de classificação foi considerada o comportamento correto diante da insuficiência de evidências.

## 5. Resultados gerais

Os cinco cenários foram concluídos com os comportamentos esperados para seus respectivos objetivos.

| Comportamento | Resultado |
|---|---|
| Criação de chamados | Validado |
| Classificação automática | Validada |
| Investigação conversacional | Validada |
| Solicitação de informações complementares | Validada |
| Limite de três perguntas | Validado |
| Sugestão de encaminhamento | Validada |
| Aprovação humana | Validada |
| Triagem manual | Validada |
| Persistência e consulta dos resultados | Validadas |

A homologação demonstrou o funcionamento dos fluxos testados, mas não comprova a cobertura de todas as situações possíveis de atendimento.

## 6. Limitações identificadas

Durante a análise do comportamento funcional e do código da versão atual, foram identificadas funcionalidades que não fazem parte do fluxo implementado e homologado:

- Atribuição operacional do chamado a um atendente.
- Integração com sistemas externos de pedidos do ecommerce.
- Execução efetiva de operações de troca, devolução, cancelamento ou estorno.
- Registro de resolução do atendimento.
- Acompanhamento completo do ciclo de vida operacional do chamado.

A aprovação humana registrada na versão atual representa uma decisão sobre a classificação e o encaminhamento. Não significa que o chamado tenha sido atribuído a um atendente ou que o problema do cliente tenha sido resolvido.

## 7. Pendências recomendadas para V2

As seguintes evoluções poderão ser avaliadas em um novo ciclo de desenvolvimento:

| Prioridade | Evolução proposta |
|---|---|
| Alta | Implementar atribuição operacional de chamados a atendentes. |
| Alta | Integrar a aplicação aos sistemas de pedidos do ecommerce. |
| Média | Permitir complementação da análise pela equipe humana. |
| Média | Implementar registro da resolução do atendimento. |
| Média | Implementar acompanhamento do ciclo de vida do chamado. |

Esses itens representam oportunidades de evolução do produto e não invalidam as funcionalidades homologadas na versão 1.

## 8. Critério de encerramento

A homologação funcional da versão 1 é considerada concluída com base nos cinco cenários executados e nos comportamentos observados.

O encerramento contempla os fluxos de investigação, classificação, encaminhamento sugerido, revisão humana e triagem manual.

A conclusão desta homologação não representa:

- Aprovação para produção.
- Certificação de segurança.
- Garantia de precisão absoluta da IA.
- Implementação das funcionalidades propostas para V2.
- Confirmação de atribuição ou resolução operacional dos chamados.

A avaliação de qualidade da IA e seus resultados quantitativos estão documentados separadamente nos artefatos da pasta `docs/avaliacao-ia/`.

## 9. Referências

- `docs/checklist-conclusao-mvp.md`
- `docs/escopo-mvp.md`
- `docs/arquitetura.md`
- `docs/contratos.md`
- `docs/avaliacao-ia/protocolo-avaliacao.md`
- `docs/avaliacao-ia/relatorio-consolidado.md`
- `docs/avaliacao-ia/resultados/execucao-2026-12-27T22-34-03-735Z.json`

**Commit de referência da conclusão da avaliação de qualidade:** `dcb3c6d`.

---

**Conclusão:** a homologação funcional da versão 1 do Suporte IA foi encerrada em 28/12/2026, com os cinco cenários simulados aprovados. As limitações e oportunidades de evolução foram registradas para planejamento de uma futura versão 2.
