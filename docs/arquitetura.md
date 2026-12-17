# Arquitetura do MVP — Suporte IA

## 1. Padrão arquitetural

O projeto utilizará uma arquitetura de monólito modular com NestJS.

A aplicação será executada como um único serviço Node.js, organizado em módulos com responsabilidades independentes.

Não serão utilizados microsserviços nesta versão.

## 2. Tecnologias

- Node.js
- NestJS
- TypeScript
- OpenAI API
- Vitest

## 3. Organização dos módulos

### AppModule

Responsável por registrar e integrar os módulos da aplicação.

### TicketsModule

Responsável pelo fluxo principal dos chamados.

Componentes:
- TicketsController
- TicketsService
- DTOs

Responsabilidades:
- Receber chamados.
- Validar entradas.
- Coordenar a classificação e o resumo.
- Validar a resposta da IA.
- Determinar a necessidade de revisão humana.
- Solicitar a sugestão de setor.
- Apresentar o resultado ao atendente.

### AiModule

Responsável pela integração com a OpenAI.

Componentes:
- AiModule
- AiService

Responsabilidades:
- Receber a mensagem e o histórico.
- Solicitar a classificação à IA.
- Gerar o resumo.
- Retornar uma resposta estruturada.
- Tratar falhas de comunicação e respostas inválidas.

A IA não decide o setor responsável nem controla as regras de aprovação.

### RoutingModule

Responsável pelas regras de encaminhamento.

Componentes:
- RoutingModule
- RoutingService

Responsabilidades:
- Receber uma categoria validada.
- Consultar as regras de negócio.
- Retornar o setor sugerido.
- Direcionar categorias não identificadas para triagem manual.

## 4. Fluxo da aplicação

1. O atendente envia um chamado.
2. TicketsController recebe a requisição.
3. TicketsService coordena o processamento.
4. AiService classifica a mensagem e resume o histórico.
5. TicketsService valida a resposta recebida.
6. TicketsService determina se é necessária revisão humana.
7. RoutingService sugere o setor quando a classificação é válida.
8. O sistema apresenta o resultado ao atendente.
9. O atendente aprova ou corrige a sugestão.

## 5. Regras de responsabilidade

- Controller: comunicação HTTP.
- Service: lógica e coordenação da aplicação.
- DTO: validação e estruturação dos dados.
- AiService: integração e interpretação com IA.
- RoutingService: regras de encaminhamento.

## 6. Tratamento de falhas

Se a IA estiver indisponível, retornar uma resposta inválida ou apresentar uma categoria não permitida, o sistema deverá evitar o encaminhamento automático e solicitar revisão humana.

## 7. Persistência

A primeira versão utilizará dados fictícios e respostas em memória.

Não haverá banco de dados de produção nesta etapa.

## 8. Princípios arquiteturais

- Separação de responsabilidades.
- Baixo acoplamento entre módulos.
- Simplicidade.
- Validação das respostas externas.
- Controle das regras de negócio pelo Node.js.
- Aprovação humana.