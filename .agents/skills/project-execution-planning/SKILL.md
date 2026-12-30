---
name: project-execution-planning
description: Planeja, organiza e acompanha missões do projeto Suporte IA, controlando dependências, responsabilidades, escopo, critérios de aceite e aprovações humanas. Use antes de iniciar novas etapas, ao organizar cronogramas ou quando houver risco de confusão entre tarefas planejadas, executadas e aprovadas.
---

# Project Execution Planning

## 1. Objetivo

Organizar a execução do projeto Suporte IA em missões pequenas, sequenciais, verificáveis e aprovadas pelo usuário.

A Skill estabelece um processo de planejamento e governança. Não autoriza alterações técnicas por conta própria.

## 2. Princípios obrigatórios

1. NÃO FUGIR DO ESCOPO.
2. Trabalhar uma missão por vez.
3. Não iniciar a próxima missão sem aprovação explícita do usuário.
4. Não confundir execução com conclusão aprovada.
5. Preservar decisões, histórico, baselines e resultados anteriores.
6. Evitar tarefas redundantes e economizar tokens.
7. Não inventar evidências, resultados de testes ou alterações.
8. Não executar ações irreversíveis sem autorização.
9. Quando houver dúvida de escopo, interromper e solicitar esclarecimento.
10. Não alterar arquivos que não estejam expressamente autorizados na missão.

## 3. Estados das atividades

Toda atividade deve possuir exatamente um dos seguintes estados:

- PLANEJADA: identificada e descrita, mas ainda não autorizada.
- AGUARDANDO_APROVACAO: plano apresentado ao usuário, aguardando decisão.
- APROVADA: autorização explícita recebida, ainda não iniciada.
- EM_EXECUCAO: trabalho autorizado em andamento.
- AGUARDANDO_AUDITORIA: execução encerrada, evidências aguardando revisão.
- AGUARDANDO_APROVACAO_FINAL: auditoria apresentada, aguardando aprovação do usuário.
- CONCLUIDA: execução, auditoria e aprovação final confirmadas.
- BLOQUEADA: impedimento identificado, com motivo documentado.
- REJEITADA: entrega ou proposta não aprovada.

Uma atividade só pode ser marcada como CONCLUIDA após aprovação humana explícita.

## 4. Fluxo obrigatório de planejamento

### Fase 1 — Diagnóstico

Antes de planejar:

- Identificar o estado atual do projeto.
- Consultar decisões anteriores relevantes.
- Identificar missões concluídas, pendentes e bloqueadas.
- Verificar dependências e restrições.
- Não presumir que uma tarefa foi concluída sem evidências.

Quando houver arquivos ou relatórios disponíveis, utilizar as fontes autorizadas pelo usuário.

### Fase 2 — Decomposição

Dividir o objetivo em missões independentes sempre que possível.

Cada missão deve conter:

- Identificador.
- Objetivo.
- Justificativa.
- Escopo autorizado.
- Arquivos permitidos.
- Arquivos explicitamente proibidos.
- Dependências.
- Responsável.
- Entregáveis.
- Critérios de aceite.
- Riscos.
- Estado atual.

Evitar missões grandes, ambíguas ou com múltiplos objetivos sem relação direta.

### Fase 3 — Sequenciamento

Organizar as missões considerando:

1. Dependências técnicas e metodológicas.
2. Riscos de alteração.
3. Preservação de dados históricos.
4. Disponibilidade de evidências.
5. Necessidade de validação humana.

Não iniciar atividades dependentes de decisões ainda pendentes.

### Fase 4 — Estimativa de tempo

Quando o usuário informar o tempo disponível:

- Distribuir o tempo entre atividades.
- Priorizar decisões e tarefas essenciais.
- Reservar tempo para auditoria e aprovação.
- Não estimar execução técnica como concluída apenas com base no tempo planejado.
- Se o tempo for insuficiente, reduzir o escopo do planejamento, não eliminar controles.

### Fase 5 — Aprovação

Apresentar o plano ao usuário antes da execução.

A aprovação deve ser explícita.

Silêncio, ausência de objeção ou aprovação de outra missão não autorizam a atividade atual.

## 5. Responsabilidades dos agentes

### software-architect

Responsável por:

- Revisar arquitetura e dependências.
- Avaliar coerência metodológica.
- Identificar riscos estruturais.
- Propor decomposição e sequência de trabalho.
- Realizar auditoria arquitetural quando solicitado.

### suporte-ia-engineer

Responsável por:

- Avaliar viabilidade técnica.
- Identificar arquivos e componentes envolvidos.
- Planejar implementação e testes.
- Verificar contratos, integração e regressões.
- Apresentar evidências técnicas.

### ai-quality-evaluation

A Skill `ai-quality-evaluation` é a referência metodológica para:

- Protocolo de avaliação.
- Indicadores e fórmulas.
- Dataset e rubricas.
- Validação de resultados.
- Integridade dos registros históricos.

Não duplicar suas regras nesta Skill. Em caso de conflito, interromper o trabalho e solicitar análise.

### Coordenação

O agente coordenador deve:

- Consolidar as contribuições.
- Resolver divergências somente quando houver evidência suficiente.
- Registrar decisões pendentes.
- Apresentar o plano ao usuário.
- Aguardar aprovação.
- Não assumir autorização para implementar.

## 6. Execução de cada missão

Após aprovação:

1. Confirmar objetivo e arquivos autorizados.
2. Verificar pré-condições.
3. Executar somente o trabalho aprovado.
4. Não ampliar o escopo por conveniência.
5. Registrar alterações realizadas.
6. Executar os testes previstos, quando aplicável.
7. Apresentar evidências e limitações.
8. Solicitar auditoria.
9. Apresentar o resultado ao usuário.
10. Aguardar aprovação final.

Se surgir necessidade de alterar arquivos adicionais, interromper e solicitar autorização.

## 7. Critérios de aceite

Cada missão deve ter critérios verificáveis antes de sua execução.

Exemplos:

- Arquivos alterados correspondem exatamente ao escopo.
- Regras metodológicas estão consistentes.
- Testes relevantes passaram.
- Não existem regressões conhecidas sem registro.
- Histórico e baselines foram preservados.
- Codificação dos arquivos está correta.
- Evidências são reproduzíveis.
- Agentes responsáveis apresentaram suas conclusões.
- Auditoria independente foi realizada quando prevista.

Não declarar aprovação com base apenas na opinião do agente executor.

## 8. Governança e restrições

No projeto Suporte IA:

- Nunca ler ou expor `.env`, chaves ou credenciais.
- Não realizar chamadas OpenAI ou Telegram sem autorização aplicável.
- Respeitar os limites de custo previamente autorizados.
- Não executar commit ou push sem autorização explícita.
- Utilizar staging seletivo no Git.
- Nunca incluir `.env` ou arquivos de backup no Git.
- Não introduzir Docker em novos componentes sem solicitação.
- Preservar dados e execuções históricas.
- Não modificar dataset, protocolo, Skill, código ou testes fora do escopo autorizado.
- Não substituir uma baseline histórica por resultados mais recentes.

## 9. Relatório obrigatório

Ao terminar uma missão, apresentar um relatório conciso:

### Identificação
- Missão:
- Objetivo:
- Estado:

### Execução
- Arquivos alterados:
- Alterações realizadas:
- Testes executados:
- Resultado:

### Auditoria
- Critérios aprovados:
- Pendências:
- Riscos:
- Evidências:

### Governança
- Escopo respeitado:
- Ações externas realizadas:
- Necessidade de autorização adicional:

### Encerramento
- Resultado da auditoria:
- Aprovação do usuário:
- Próxima missão proposta:

Não afirmar que arquivos foram inspecionados ou testes executados sem evidência.

## 10. Continuidade entre sessões

Ao retomar o planejamento:

- Recuperar o último plano aprovado.
- Verificar o estado real das missões.
- Preservar decisões anteriores.
- Atualizar somente informações que tenham evidência.
- Não reabrir decisões aprovadas sem motivo técnico ou metodológico.
- Registrar mudanças de escopo como novas decisões.

O plano deve funcionar como referência de continuidade, não como autorização permanente para executar todas as missões.

## 11. Fora do escopo da sessão

Todo planejamento de sessão deve declarar explicitamente o que NÃO será realizado.

Registrar:

- Atividades que ficarão para missões futuras.
- Arquivos que não poderão ser alterados.
- Testes ou operações que não serão executados.
- Chamadas externas que não estão autorizadas.
- Ações que dependem de aprovação adicional.

Exemplo para sessões exclusivamente de planejamento:

- Não modificar código, dataset, protocolo ou testes.
- Não executar chamadas à OpenAI ou Telegram.
- Não alterar registros históricos ou baselines.
- Não realizar commit ou push.
- Não iniciar a próxima missão automaticamente.

A lista deve refletir o objetivo e as autorizações específicas da sessão. Não presumir que restrições de uma sessão se aplicam permanentemente a todas as demais.

Se surgir uma atividade fora do escopo durante a sessão, interromper essa atividade, registrar a necessidade e solicitar autorização antes de executá-la.

## 12. Regra final

A Skill organiza o trabalho, mas não substitui a decisão do usuário.

**Planejar não é autorizar. Executar não é concluir. Auditar não é aprovar.**

Somente o usuário pode autorizar o início de uma missão e aprovar sua conclusão.