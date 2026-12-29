# SUPORTE IA
## Apresentação Institucional e Proposta de Evolução Tecnológica

**Documento:** Apresentação Executiva e Técnica
**Projeto:** Suporte IA
**Versão:** 2.0
**Data:** 29 de dezembro de 2026
**Classificação:** Documento institucional para apresentação a stakeholders e potenciais parceiros.

---

# 1. APRESENTAÇÃO EXECUTIVA

O Suporte IA é uma solução tecnológica desenvolvida para apoiar operações de atendimento ao cliente no comércio eletrônico, utilizando inteligência artificial para aprimorar os processos de análise, classificação e encaminhamento de chamados.

A proposta parte de um desafio recorrente nas operações de e-commerce: o volume de solicitações e a necessidade de interpretar mensagens e históricos de atendimento antes de identificar o problema e determinar o setor responsável.

Nesse contexto, o Suporte IA utiliza modelos de inteligência artificial para estruturar informações não padronizadas, identificar assuntos, elaborar resumos e recomendar encaminhamentos.

A solução combina inteligência artificial, regras determinísticas de negócio e supervisão humana, estabelecendo uma arquitetura na qual a automação auxilia o trabalho operacional sem substituir a responsabilidade dos profissionais envolvidos.

O projeto possui uma base backend funcional, implementada com tecnologias consolidadas do ecossistema Node.js, e apresenta evidências de testes automatizados, avaliação quantitativa da inteligência artificial e homologação funcional em ambiente controlado.

A iniciativa encontra-se em fase de evolução tecnológica, com oportunidades para desenvolvimento de interfaces operacionais, ampliação da infraestrutura e preparação para uma futura operação comercial.

# 2. CONTEXTO E OPORTUNIDADE

As operações de atendimento de lojas virtuais precisam lidar continuamente com solicitações relacionadas a entregas, pagamentos, trocas, devoluções, cancelamentos e dúvidas sobre produtos.

Frequentemente, essas demandas chegam em linguagem natural, com informações incompletas, mensagens dispersas e históricos que precisam ser interpretados pelos atendentes.

Esse cenário pode aumentar o tempo necessário para compreender cada solicitação e contribuir para inconsistências na classificação e no encaminhamento dos chamados.

O avanço dos modelos de inteligência artificial permite utilizar recursos de processamento de linguagem natural para apoiar esse processo.

Entretanto, a aplicação dessas tecnologias em ambientes operacionais exige mecanismos de controle, validação, rastreabilidade e supervisão humana.

O Suporte IA foi concebido para atuar nesse espaço: utilizar a capacidade interpretativa da inteligência artificial em conjunto com regras de negócio explícitas e decisões humanas.

# 3. PROPOSTA DE VALOR

O principal propósito do Suporte IA é transformar mensagens e históricos de atendimento em informações estruturadas que facilitem o trabalho dos profissionais responsáveis pela operação.

A proposta de valor está fundamentada em quatro pilares:

**Organização das informações:** consolidação e síntese do conteúdo apresentado pelo cliente, facilitando a compreensão do problema.

**Classificação assistida:** identificação do assunto principal por meio de inteligência artificial, utilizando categorias previamente definidas.

**Encaminhamento orientado:** apresentação de recomendações de setor com base em regras determinísticas de negócio.

**Supervisão humana:** preservação da responsabilidade do atendente na aprovação, correção e definição do encaminhamento final.

A combinação desses elementos busca reduzir o esforço de análise manual e contribuir para processos de atendimento mais organizados e consistentes.

# 4. FUNCIONAMENTO DA SOLUÇÃO

O fluxo funcional do Suporte IA está organizado em etapas complementares.

### 4.1. Recebimento da solicitação

O sistema recebe um chamado contendo a identificação do cliente, a mensagem inicial e, quando disponível, informações de histórico.

### 4.2. Investigação conversacional

A inteligência artificial analisa o conteúdo e identifica se existem informações suficientes para compreender a solicitação.

Quando necessário, pode formular perguntas complementares, respeitando o limite máximo de três perguntas e evitando repetições.

### 4.3. Classificação e síntese

Com informações suficientes, o sistema produz uma análise estruturada, identificando a categoria, a justificativa, o nível de confiança e o resumo do problema.

### 4.4. Validação e encaminhamento

O backend valida a resposta estruturada utilizando schemas e regras implementadas em TypeScript.

O encaminhamento é determinado por regras de negócio, e não por uma decisão autônoma do modelo de inteligência artificial.

### 4.5. Revisão humana

O chamado é submetido à revisão humana.

O atendente pode aprovar a recomendação, corrigir a classificação ou realizar uma classificação manual quando a situação exigir intervenção.

### 4.6. Atendimento operacional

Na evolução implementada posteriormente à primeira versão, o sistema passou a contemplar atribuição de responsáveis e registro de respostas humanas.

Também foi incorporada uma integração com Telegram, permitindo utilizar esse canal na comunicação com o cliente em ambiente controlado.

# 5. CLASSIFICAÇÃO E REGRAS DE NEGÓCIO

O sistema utiliza seis categorias principais:

| Categoria | Descrição |
|---|---|
| ENTREGA | Solicitações relacionadas à entrega de produtos |
| PAGAMENTO | Questões financeiras e cobranças |
| TROCA_DEVOLUCAO | Solicitações de troca e devolução |
| CANCELAMENTO | Solicitações de cancelamento |
| PRODUTO | Dúvidas e problemas relacionados aos produtos |
| OUTROS | Situações que não se enquadram nas categorias anteriores |

As categorias são relacionadas a setores de atendimento por meio de regras determinísticas:

| Categoria | Setor sugerido |
|---|---|
| ENTREGA | LOGISTICA |
| PAGAMENTO | FINANCEIRO |
| TROCA_DEVOLUCAO | POS_VENDA |
| CANCELAMENTO | ATENDIMENTO |
| PRODUTO | SUPORTE_PRODUTOS |
| OUTROS | TRIAGEM_MANUAL |

As recomendações são submetidas à validação humana antes de qualquer encaminhamento operacional definitivo.

# 6. ARQUITETURA E FUNDAMENTOS TECNOLÓGICOS

A solução utiliza uma arquitetura de monólito modular, organizada para manter a separação de responsabilidades entre os componentes do sistema.

A estrutura tecnológica atual contempla:

| Tecnologia | Aplicação |
|---|---|
| Node.js 24 | Ambiente de execução |
| NestJS 12 | Framework backend |
| TypeScript 6 | Linguagem e tipagem |
| OpenAI API | Processamento de linguagem natural |
| LangChain | Integração com modelos de linguagem |
| Zod | Validação de respostas estruturadas |
| class-validator | Validação dos contratos HTTP |
| Vitest | Testes automatizados |
| Oxlint | Análise estática de código |
| JSON | Persistência local dos chamados |
| Telegram Bot API | Canal complementar de comunicação |

Os principais módulos são:

- **TicketsModule:** gerenciamento dos chamados, histórico, revisão humana e atribuição.
- **AiModule:** integração com inteligência artificial e investigação conversacional.
- **RoutingModule:** aplicação das regras determinísticas de encaminhamento.
- **TelegramModule:** integração com o canal Telegram.

Essa organização permite evoluir os componentes de maneira incremental, preservando a centralização das regras de negócio no backend.

# 7. GOVERNANÇA E RESPONSABILIDADE DA INTELIGÊNCIA ARTIFICIAL

Um dos princípios fundamentais do Suporte IA é estabelecer limites claros para a autonomia da inteligência artificial.

A solução adota uma divisão explícita de responsabilidades:

**Inteligência artificial:** interpreta mensagens, investiga informações incompletas, classifica solicitações e apresenta recomendações.

**Backend:** valida as respostas, aplica regras de negócio, controla transições de estado e mantém a integridade dos registros.

**Atendente humano:** avalia as recomendações, aprova ou corrige classificações e assume as decisões operacionais.

Essa arquitetura busca reduzir a dependência de decisões probabilísticas em etapas que exigem previsibilidade e controle.

A inteligência artificial é tratada como componente de apoio, e não como autoridade operacional independente.

# 8. EVIDÊNCIAS DE DESENVOLVIMENTO E QUALIDADE

O projeto possui documentação técnica, testes automatizados e resultados de avaliação da qualidade da inteligência artificial.

A avaliação quantitativa foi realizada com uma base de 30 chamados fictícios, distribuídos entre as seis categorias previstas.

Os principais resultados documentados são:

| Indicador | Resultado |
|---|---:|
| Precisão da classificação | 93,33% — 14/15 |
| Precisão do encaminhamento | 92,31% — 12/13 |
| Pontuação dos resumos presentes | 97,16% — 171/176 |
| Tempo médio de triagem | 1.917,77 ms |
| Resultado após auditoria humana das referências | 76,67% — 23/30 |

Na avaliação dos resumos, foram registrados 22 resumos presentes e oito ausentes.

A pontuação de 97,16% representa exclusivamente a qualidade dos resumos efetivamente gerados. A ausência dos oito resumos foi contabilizada como falha de geração, sem atribuição de pontuação fictícia.

O projeto também dispõe de testes unitários, testes de integração e E2E, validações de TypeScript, build e análise estática.

Esses resultados representam evidências de validação da implementação em ambiente de desenvolvimento e não constituem garantia de desempenho em produção.

# 9. EVOLUÇÃO FUNCIONAL

A evolução do projeto está organizada em duas etapas principais.

### 9.1. Versão 1 — Núcleo de triagem inteligente

A primeira versão concentrou-se nas sete funcionalidades definidas no escopo original:

1. Recebimento de chamados.
2. Classificação por inteligência artificial.
3. Resumo do histórico.
4. Validação das classificações por regras no backend.
5. Sugestão de setor responsável.
6. Solicitação de revisão humana.
7. Aprovação ou correção pelo atendente.

As sete entregas foram implementadas e tiveram sua validação funcional e avaliação de qualidade documentadas.

### 9.2. Evolução V2 — Atendimento operacional e Telegram

Posteriormente, foram incorporadas funcionalidades adicionais:

- Investigação conversacional com preservação de contexto.
- Atribuição inicial de chamados.
- Registro de respostas de atendentes.
- Integração com Telegram por Long Polling.
- Controle de duplicidade de mensagens em memória.
- Persistência prévia das respostas humanas antes do envio pelo Telegram.
- Testes de regressão para preservação de caracteres UTF-8.

A evolução amplia as possibilidades de aplicação da solução, mantendo a arquitetura e as regras de negócio centralizadas no backend.

# 10. MATURIDADE ATUAL E LIMITAÇÕES

O Suporte IA encontra-se validado em ambiente local controlado, utilizando dados fictícios e um bot de testes.

A implementação apresenta funcionalidades operacionais e evidências técnicas relevantes, mas ainda necessita de evoluções antes de qualquer disponibilização em produção.

Entre os principais pontos identificados estão:

- Implementação de autenticação e autorização de clientes e atendentes.
- Migração da persistência JSON para banco de dados relacional.
- Persistência durável das sessões e dos mecanismos de deduplicação do Telegram.
- Coordenação automática para impedir múltiplas instâncias de Long Polling.
- Implementação do encerramento e da reabertura de chamados.
- Testes adicionais e validações de segurança.
- Desenvolvimento de uma interface administrativa, caso seja definida como próxima etapa do produto.
- Preparação de infraestrutura, monitoramento e implantação.

O acesso a pedidos e dados reais de clientes permanece condicionado à implementação dos mecanismos de segurança e identidade necessários.

A versão atual não possui autorização para operação em produção ou homologação externa com clientes reais.

# 11. OPORTUNIDADES DE EVOLUÇÃO

A arquitetura desenvolvida estabelece uma base para futuras ampliações, que deverão ser priorizadas conforme as necessidades operacionais e a viabilidade técnica.

Entre as oportunidades identificadas estão:

**Evolução da experiência operacional:** desenvolvimento de interfaces para acompanhamento, análise e gestão dos chamados.

**Integração com plataformas de e-commerce:** conexão futura com sistemas de pedidos, logística e atendimento, condicionada à autenticação e autorização adequadas.

**Persistência e escalabilidade:** adoção de banco de dados relacional, mecanismos de concorrência e coordenação entre instâncias.

**Ampliação dos canais:** avaliação de novas integrações de comunicação, respeitando os limites de segurança e o escopo de cada fase.

**Aprimoramento da qualidade da IA:** ampliação das bases de avaliação, monitoramento de indicadores e análise contínua de falhas.

Essas oportunidades representam possibilidades de evolução, não funcionalidades já entregues ou compromissos de implementação.

# 12. OPORTUNIDADES PARA STAKEHOLDERS E POTENCIAIS PARCEIROS

O Suporte IA está aberto à avaliação de organizações e profissionais interessados em soluções de inteligência artificial aplicadas a processos de atendimento e operações de comércio eletrônico.

A aproximação com potenciais parceiros poderá contribuir para identificar necessidades reais do mercado, validar hipóteses de utilização e orientar a evolução da solução.

As oportunidades de colaboração podem envolver:

- Avaliação técnica e funcional da proposta.
- Identificação de processos de atendimento com potencial de melhoria.
- Discussão de requisitos operacionais e de integração.
- Participação em futuras etapas de validação controlada.
- Colaboração na evolução tecnológica e arquitetural.
- Avaliação de oportunidades de adoção e desenvolvimento de parcerias.

Qualquer participação em testes externos, compartilhamento de dados ou utilização operacional deverá ocorrer somente após a implementação e aprovação dos requisitos de segurança, privacidade e autorização aplicáveis.

O objetivo desta apresentação é proporcionar uma visão transparente sobre a proposta, a capacidade técnica já desenvolvida, os resultados observados e as etapas necessárias para a evolução do produto.

# 13. CONSIDERAÇÕES ESTRATÉGICAS

O desenvolvimento do Suporte IA demonstra uma abordagem de engenharia orientada à aplicação responsável da inteligência artificial em processos empresariais.

A proposta não se limita à utilização de modelos de linguagem para produzir respostas. Busca estabelecer um fluxo estruturado no qual interpretação, validação, regras de negócio e supervisão humana atuem de maneira integrada.

Essa abordagem permite tratar a inteligência artificial como parte de uma arquitetura de software controlada, com responsabilidades definidas, resultados mensuráveis e limitações documentadas.

A evolução do projeto deverá continuar priorizando consistência técnica, segurança operacional, qualidade verificável e aderência às necessidades reais das organizações que possam utilizar a solução.

# 14. CONCLUSÃO

O Suporte IA representa uma iniciativa de desenvolvimento de tecnologia aplicada à eficiência operacional do atendimento em comércio eletrônico.

A primeira versão funcional possui suas sete entregas originais implementadas, avaliação de qualidade documentada e homologação funcional concluída em ambiente controlado.

A evolução posterior incorporou recursos de atendimento operacional e integração com Telegram, ampliando a base técnica disponível para as próximas etapas.

O projeto apresenta uma oportunidade de evolução para uma solução mais abrangente, desde que as próximas fases sejam conduzidas com critérios de segurança, validação e maturidade operacional.

A aproximação com stakeholders e potenciais parceiros poderá contribuir para direcionar essa evolução, identificar oportunidades concretas de aplicação e avaliar a viabilidade de futuras iniciativas de colaboração.

---

**SUPORTE IA**

*Inteligência artificial aplicada à triagem e organização do atendimento, com regras de negócio, rastreabilidade e supervisão humana.*

**Repositório oficial:**
https://github.com/ronaldowa/suporte-ia

**Documentação técnica:**
https://github.com/ronaldowa/suporte-ia/tree/main/docs

**Status:** Desenvolvimento funcional e homologação controlada concluídos. Aprovação para produção não concedida.