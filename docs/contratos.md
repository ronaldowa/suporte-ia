# Contratos entre módulos — Suporte IA

## 1. Objetivo

Definir os formatos de comunicação entre os módulos Tickets, AI e Routing.

Os contratos estabelecem quais informações cada módulo recebe e devolve.

## 2. Entrada para classificação da IA

O TicketsModule enviará ao AiModule:

```json
{
  "mensagem": "Meu pedido está atrasado.",
  "historico": [
    "Cliente realizou uma compra.",
    "Cliente entrou em contato anteriormente."
  ]
}
```

Campos:

- mensagem: texto enviado pelo cliente.
- historico: lista de mensagens anteriores disponíveis.

Se não houver histórico, será enviada uma lista vazia.

## 3. Resposta da IA

O AiModule deverá retornar:

```json
{
  "categoria": "ENTREGA",
  "confianca": 0.96,
  "justificativa": "O cliente relata atraso na entrega.",
  "resumo": "Cliente relata atraso no pedido."
}
```

### Definição dos campos

- categoria: identificador permitido ou null quando não houver classificação.
- confianca: número entre 0 e 1.
- justificativa: explicação breve da classificação.
- resumo: síntese das informações disponíveis.

A IA não deverá retornar uma decisão de aprovação humana.

A confiança é um indicador fornecido pelo modelo, não uma garantia estatística de acerto.

## 4. Validação pelo TicketsModule

O TicketsModule deverá verificar:

1. Se a resposta possui os campos obrigatórios.
2. Se a categoria pertence à lista permitida ou é null.
3. Se a confiança é numérica e está entre 0 e 1.
4. Se justificativa e resumo possuem formato válido.
5. Se a resposta está de acordo com o contrato.

Respostas inválidas deverão ser rejeitadas como classificações e encaminhadas para revisão humana.

## 5. Regra de revisão humana

A decisão será controlada pelo Node.js.

A revisão será obrigatória quando:

- A categoria for null.
- A confiança estiver abaixo do limite configurado.
- A resposta da IA for inválida.
- A integração com a IA falhar.

O limite de confiança será definido após os testes do MVP.

## 6. Encaminhamento

O TicketsModule enviará ao RoutingModule uma categoria validada.

Exemplo:

```json
{
  "categoria": "ENTREGA"
}
```

O RoutingModule retornará:

```json
{
  "categoria": "ENTREGA",
  "setorSugerido": "LOGISTICA"
}
```

## 7. Categorias e setores

| Categoria | Setor |
|---|---|
| ENTREGA | LOGISTICA |
| PAGAMENTO | FINANCEIRO |
| TROCA_DEVOLUCAO | POS_VENDA |
| CANCELAMENTO | ATENDIMENTO |
| PRODUTO | SUPORTE_PRODUTOS |
| OUTROS | TRIAGEM_MANUAL |

## 8. Resultado apresentado ao atendente

O sistema deverá apresentar:

- Mensagem original.
- Categoria sugerida.
- Indicador de confiança.
- Justificativa.
- Resumo do histórico.
- Setor sugerido, quando aplicável.
- Indicação de revisão humana.

O atendente poderá aprovar ou corrigir a classificação e o setor.

## 9. Responsabilidade final

A IA interpreta as informações.

O Node.js valida os dados e aplica as regras.

O atendente humano toma a decisão final.