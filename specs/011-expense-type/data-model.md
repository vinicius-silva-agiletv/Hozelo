# Data Model: Tipo de despesa (natureza do gasto)

**Feature**: `011-expense-type` | **Date**: 2026-12-06

Extensão do modelo de [002-expenses-categories](../002-expenses-categories/data-model.md). Nomes em
inglês, `snake_case` no PostgreSQL. Decisões em [research.md](research.md).

```text
categories (type: Expense|Income|ExpenseType)
expenses        .category_id ─(NOT NULL, RESTRICT)→ categories   (fonte)
expenses        .expense_type_id ─(NULL, SET NULL)→ categories   (tipo/natureza)  ← novo
recurring_entries.category_id ─(NOT NULL, RESTRICT)→ categories   (fonte)
recurring_entries.expense_type_id ─(NULL, SET NULL)→ categories   (tipo/natureza) ← novo
```

## `CategoryType` (enum)

| Valor | Nome | Significado |
|---|---|---|
| 1 | `Expense` | categoria de despesa (**fonte/forma de pagamento**: cartão Itaú...) |
| 2 | `Income` | categoria de receita |
| 3 | `ExpenseType` | **tipo de despesa (natureza)**: carro, lazer, mercado... ← novo |

## Category (`categories`) — sem mudança estrutural

Reaproveitada. Um "tipo de despesa" é uma linha com `type = ExpenseType`. Mantém:
`name varchar(50)` obrigatório; único por `(user_id, type, lower(name))` (índice
`ux_categories_user_type_name`). Como a unicidade inclui `type`, "Carro" como tipo e "Carro" como
fonte podem coexistir sem conflito.

| Mudança | Detalhe |
|---|---|
| CHECK `ck_categories_type` | passa de `type IN (1, 2)` para `type IN (1, 2, 3)` |

## Expense (`expenses`) — nova coluna

| Campo | Tipo C# | Coluna | Regras |
|---|---|---|---|
| ExpenseTypeId | `long?` | `expense_type_id bigint NULL` FK → `categories.id` `ON DELETE SET NULL` | opcional; quando presente, categoria do mesmo dono com `type = ExpenseType` |
| ExpenseType | `Category?` | — (navegação) | tipo associado, quando houver |

**Índice**: `ix_expenses_expense_type_id` em `(expense_type_id)` (para filtro/agrupamento por tipo).

## RecurringEntry (`recurring_entries`) — nova coluna

| Campo | Tipo C# | Coluna | Regras |
|---|---|---|---|
| ExpenseTypeId | `long?` | `expense_type_id bigint NULL` FK → `categories.id` `ON DELETE SET NULL` | opcional; só para contas fixas de **despesa** (não receita); mesmo dono, `type = ExpenseType` |
| ExpenseType | `Category?` | — (navegação) | tipo associado, quando houver |

**Índice**: `ix_recurring_entries_expense_type_id`.

> Receitas recorrentes (`RecurringEntry` com `Kind = Income`) não recebem tipo de despesa. A regra é
> validada no use case (não no banco).

## Regras de negócio (use case)

| Regra | HTTP | Mensagem (pt-BR, nova se não existir) |
|---|---|---|
| `expenseTypeId` informado, mas inexistente / de outro dono / `type ≠ ExpenseType` | 404 | "Tipo de despesa não encontrado." |
| Criar/renomear tipo com nome já usado (mesmo `type`) | 409 | reusa "Já existe uma categoria com esse nome." |
| Remover **tipo** (`ExpenseType`) em uso | 204 | permitido; `expense_type_id` dos lançamentos vira `NULL` (via `SET NULL`) |
| Remover **fonte** (`Expense`) com despesas | 409 | mantém a regra atual ("Não é possível remover uma categoria que possui despesas...") |

## Validação (FluentValidation)

- O tipo de despesa reutiliza as regras de nome de `Category` (obrigatório, ≤ 50, sem espaços nas
  pontas) — nenhuma regra nova de nome.
- `expenseTypeId` nos requests de despesa/conta fixa é **opcional**; quando ausente/`null`, nenhuma
  validação de existência roda. A verificação de existência/dono/tipo é regra de negócio no use case
  (tabela acima), não validação de formato.

## Migration `Version0000015` (resumo)

```text
AddExpenseType = 15 ("Adiciona tipo de despesa reutilizando categorias")
- ALTER categories DROP/ADD ck_categories_type CHECK (type IN (1, 2, 3))
- ALTER expenses ADD COLUMN expense_type_id bigint NULL
    + FK fk_expenses_expense_types → categories(id) ON DELETE SET NULL
    + INDEX ix_expenses_expense_type_id
- ALTER recurring_entries ADD COLUMN expense_type_id bigint NULL
    + FK fk_recurring_entries_expense_types → categories(id) ON DELETE SET NULL
    + INDEX ix_recurring_entries_expense_type_id
```
