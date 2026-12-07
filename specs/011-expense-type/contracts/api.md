# API Contracts (deltas): Tipo de despesa

**Feature**: `011-expense-type` | **Date**: 2026-12-06

Apenas as **mudanças** sobre os contratos existentes de categorias, despesas, contas fixas e resumo.
Enums viajam como texto no JSON (ex.: `"ExpenseType"`), conforme o padrão do projeto.

## Categorias — reaproveitadas para o tipo de despesa

O novo tipo usa os endpoints de `/categories` já existentes, com `type = ExpenseType`.

- `GET /categories?type=ExpenseType` → lista os tipos de despesa (ordem alfabética, com a quantidade
  de lançamentos que usam cada tipo via `expense_type_id`).
- `POST /categories` com `{ "name": "Carro", "type": "ExpenseType" }` → cria um tipo. `409` se o nome
  já existe nesse tipo.
- `PUT /categories/{id}` → renomeia (mesmas regras).
- `DELETE /categories/{id}` → para `type = ExpenseType`, **sempre 204** (os lançamentos que o usavam
  ficam sem tipo). Para `type = Expense`, mantém o `409` quando há despesas.

> `type` inválido no `GET`/`POST` → `400` (comportamento atual estendido para aceitar `ExpenseType`).

## Despesas — campo opcional `expenseType`

`RequestRegisterExpenseJson` e `RequestUpdateExpenseJson` ganham:

```jsonc
{
  // ...campos existentes...
  "categoryId": 12,          // fonte (inalterado, obrigatório)
  "expenseTypeId": 34        // tipo/natureza (NOVO, opcional; null/ausente = sem tipo)
}
```

`ResponseExpenseJson` (detalhe) passa a incluir o tipo, quando houver:

```jsonc
{
  // ...campos existentes...
  "expenseType": { "id": 34, "name": "Carro" }   // ou null
}
```

Regras:
- `expenseTypeId` inexistente / de outro dono / que não seja `ExpenseType` → `404` "Tipo de despesa
  não encontrado."
- ausente ou `null` → despesa criada/atualizada sem tipo (válido).

## Lista de despesas — filtro por tipo

`GET` da lista de despesas (visão "todas") aceita filtro opcional:

- `?expenseTypeId=34` → só despesas com aquele tipo.
- `?expenseTypeId=none` (ou equivalente acordado na implementação) → só despesas **sem tipo**.

## Contas fixas — campo opcional `expenseType`

`RequestRecurrenceJson` / update equivalente ganham `expenseTypeId` (opcional), com as mesmas regras.
Só válido para contas fixas de **despesa** (`Kind = Expense`); informar tipo numa receita recorrente →
`400` "Receita não possui tipo de despesa." A resposta de detalhe inclui `expenseType` (ou `null`).

## Resumo mensal — seção "Gastos por tipo"

A resposta do resumo mensal (`ResponseMonthlySummaryJson`) ganha um agrupamento:

```jsonc
{
  // ...totais existentes...
  "expensesByType": [
    { "expenseType": { "id": 34, "name": "Carro" }, "total": 500.00 },
    { "expenseType": { "id": 40, "name": "Lazer" }, "total": 180.00 },
    { "expenseType": null, "total": 220.00 }          // "sem tipo"
  ]
}
```

- `total` por tipo soma parcelas de despesas **e** ocorrências de contas fixas do mês com aquele tipo.
- Ordenação: por total desc (ou alfabética) — definir na implementação; "sem tipo" por último.
