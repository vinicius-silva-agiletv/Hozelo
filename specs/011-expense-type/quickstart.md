# Quickstart / Validação: Tipo de despesa

**Feature**: `011-expense-type` | **Date**: 2026-12-06

Guia para validar a feature de ponta a ponta. Detalhes de modelo e contrato em
[data-model.md](data-model.md) e [contracts/api.md](contracts/api.md).

## Pré-requisitos

- Docker Desktop aberto (para Testcontainers nos testes de integração).
- Backend: `dotnet test backend/Hozelo.slnx`.
- Frontend: `cd frontend && npm test && npm run lint && npm run build`.

## Cenários de aceitação (mapeados às histórias da spec)

### US2 — Gerenciar tipos (P1)

1. `POST /categories` `{ "name": "Carro", "type": "ExpenseType" }` → `201`.
2. `POST /categories` `{ "name": "carro", "type": "ExpenseType" }` → `409` (nome já existe no tipo).
3. `GET /categories?type=ExpenseType` → lista contendo "Carro".

### US1 — Classificar despesa (P1)

4. Criar despesa com `categoryId` (fonte) + `expenseTypeId` (do "Carro") → `201`; o detalhe traz
   `expenseType: { name: "Carro" }`.
5. Criar despesa **sem** `expenseTypeId` → `201`, `expenseType: null`.
6. Criar despesa com `expenseTypeId` de outro dono ou de uma categoria de fonte → `404` "Tipo de
   despesa não encontrado."
7. Editar uma despesa limpando o `expenseTypeId` → `204`; o detalhe passa a `expenseType: null`.

### US3 — Ver/filtrar por natureza (P2)

8. Com despesas de tipos diferentes no mês, `GET` da lista com `?expenseTypeId=<Carro>` → só as de
   "Carro".
9. `GET` do resumo mensal → `expensesByType` com um item por tipo (total somando despesas + contas
   fixas do mês) e um item `expenseType: null` para "sem tipo".

### US4 — Tipo em conta fixa (P3)

10. Criar conta fixa de despesa com `expenseTypeId` → salva e aparece no detalhe.
11. Criar conta fixa com `Kind = Income` informando `expenseTypeId` → `400`.

### FR-008 — Remover tipo em uso

12. Com despesas usando o tipo "Carro", `DELETE /categories/{id do Carro}` → `204`; as despesas
    afetadas passam a `expenseType: null` (não são apagadas).

## Checagem de regressão

- Despesas/contas fixas **existentes** (criadas antes da migration) continuam válidas, com
  `expenseType: null`.
- Remover uma categoria de **fonte** (`type = Expense`) com despesas continua retornando `409`.
- Todos os testes atuais (Domain, Validators, UseCases, WebApi, frontend) seguem passando.
