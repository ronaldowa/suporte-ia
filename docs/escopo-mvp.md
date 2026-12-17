# Escopo do MVP — Suporte IA

## 1. Visão geral

O Suporte IA é uma aplicação de apoio aos atendentes de uma loja virtual (e-commerce).

Seu objetivo é utilizar Inteligência Artificial para facilitar a análise de chamados, resumir o histórico dos clientes, identificar o assunto e sugerir o setor responsável.

A decisão final permanece com o atendente humano.

## 2. Problema

Os atendentes gastam tempo lendo mensagens e históricos, identificando o assunto e decidindo para qual setor encaminhar cada chamado.

Esse processo pode gerar demora, erros de classificação e encaminhamentos incorretos.

## 3. Objetivo

Desenvolver um MVP que utilize IA para auxiliar na triagem de chamados, reduzindo o trabalho manual e melhorando a organização do atendimento.

## 4. Usuários

- Atendentes humanos da loja virtual.

## 5. Funcionalidades incluídas

1. Receber chamados.
2. Classificar mensagens utilizando IA.
3. Resumir o histórico do cliente.
4. Validar a classificação com regras no Node.js.
5. Sugerir o setor responsável.
6. Solicitar revisão humana quando necessário.
7. Permitir que o atendente aprove ou corrija a sugestão.

## 6. Categorias permitidas

| Identificador | Categoria |
|---|---|
| ENTREGA | Entrega |
| PAGAMENTO | Pagamento |
| TROCA_DEVOLUCAO | Troca e devolução |
| CANCELAMENTO | Cancelamento |
| PRODUTO | Produto |
| OUTROS | Outros |

## 7. Regras de encaminhamento

| Categoria | Setor sugerido |
|---|---|
| ENTREGA | LOGISTICA |
| PAGAMENTO | FINANCEIRO |
| TROCA_DEVOLUCAO | POS_VENDA |
| CANCELAMENTO | ATENDIMENTO |
| PRODUTO | SUPORTE_PRODUTOS |
| OUTROS | TRIAGEM_MANUAL |

O encaminhamento é uma sugestão. O atendente deve aprovar ou corrigir.

## 8. Fora do escopo

- Integração com WhatsApp.
- Consulta real de pedidos e transportadoras.
- Envio automático de mensagens.
- Processamento de pagamentos e reembolsos.
- Agentes autônomos.
- Banco de dados de produção.

## 9. Tecnologias

- Node.js
- NestJS
- TypeScript
- OpenAI API
- Dados fictícios
- Testes automatizados com Vitest

## 10. Indicadores de avaliação

- Precisão da classificação.
- Precisão da sugestão de encaminhamento.
- Qualidade dos resumos.
- Tempo de triagem dos chamados.

Os indicadores serão medidos inicialmente sem estabelecer metas arbitrárias.

## 11. Princípio de segurança operacional

A IA é uma ferramenta de apoio à decisão. Não possui autonomia para aprovar classificações, encaminhar chamados definitivamente ou executar ações em nome do atendente.