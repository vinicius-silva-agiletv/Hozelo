# Tasks: Ordenar as listas por valor

**Input**: Design documents from `specs/014-sort-by-amount/`

**Prerequisites**: plan.md, spec.md, research.md, data-model.md, contracts/url-and-ui.md

**Tests**: obrigatórios pela Constituição III (Vitest + Testing Library). Caminhos relativos a `frontend/src/`.

## Format: `[ID] [P?] [Story] Description`

## Phase 1: Setup

Sem setup: nenhuma dependência nova.

## Phase 2: Foundational (bloqueia todas as histórias)

- [x] T001 [P] Criar `lib/sort-order.ts`: tipo `SortOrder` (`date`|`desc`|`asc`), `parseSortParam`/`sortParam` do endereço e `sortByAmount(items, order, amountOf)` estável (ver data-model.md `SortOrder`, research.md §2)
- [x] T002 [P] Testes de `sortByAmount` (maior/menor, empates mantêm ordem, `date` não muda, não muta a entrada) e do parse (`maior`, `menor`, inválido → `date`) em `lib/sort-order.test.ts`
- [x] T003 Criar `lib/use-sort-url.ts` (`ordem` com `replace`, preserva os outros parâmetros, `date` remove o parâmetro) e testes em `lib/use-sort-url.test.tsx`
- [x] T004 [P] Criar `components/shared/sort-select.tsx`: rótulo "Ordenar" + `NativeSelect` com "Data", "Maior valor", "Menor valor" (contracts/url-and-ui.md) e teste em `components/shared/shared-components.test.tsx`

**Checkpoint**: base pronta.

## Phase 3: User Story 1 - Maiores despesas do mês primeiro (P1) 🎯 MVP

**Goal**: "Ordenar" na aba Mês de Despesas (parcelas + contas fixas).

**Independent Test**: trocar a ordem em Despesas › Mês e conferir linhas e total.

- [x] T005 [US1] `features/expenses/components/month-view.tsx`: prop `sortOrder`/`onSortOrderChange`, `SortSelect` junto dos filtros e `sortByAmount` sobre `monthRows` (valor: `amount` da parcela ou da conta fixa)
- [x] T006 [US1] `features/expenses/pages/expenses-page.tsx`: ler/gravar a ordem com `useSortUrl` e passar para a aba Mês
- [x] T007 [US1] Testes em `features/expenses/components/month-view.test.tsx`: maior/menor mistura parcelas e contas fixas; total igual; empate por data

## Phase 4: User Story 2 - Receitas e Resumo (P2)

**Goal**: "Ordenar" em Receitas e no Resumo (Entradas e Saídas).

**Independent Test**: trocar a ordem em Receitas e no Resumo.

- [x] T008 [P] [US2] `features/summary/ledger.ts`: `ledgerShownValue(item)` numérico (base de `ledgerShownAmount`) + teste em `features/summary/ledger.test.ts`
- [x] T009 [US2] `features/summary/components/ledger-list.tsx` recebe `sortOrder`; `features/summary/pages/summary-page.tsx` usa `useSortUrl` e mostra `SortSelect` junto do filtro
- [x] T010 [US2] `features/incomes/components/income-month-list.tsx` recebe `sortOrder` (valor exibido: quitado ou previsto); `features/incomes/pages/incomes-page.tsx` usa `useSortUrl` e mostra `SortSelect`
- [x] T011 [P] [US2] Testes em `features/summary/components/summary-page.test.tsx` e `features/incomes/components/income-month-list.test.tsx`

## Phase 5: User Story 3 - Todas e extrato da pessoa (P3)

**Goal**: "Ordenar" em Despesas › Todas (com Contas fixas) e no extrato da pessoa.

**Independent Test**: trocar a ordem em Todas e no extrato.

- [x] T012 [US3] `features/expenses/components/all-expenses-view.tsx` (valor `paidAmount + remainingAmount`) e `features/fixed-bills/components/fixed-bills-section.tsx` (valor `currentAmount`) recebem `sortOrder`; `expenses-page.tsx` passa a ordem para a aba Todas
- [x] T013 [US3] `features/people/components/statement-view.tsx` recebe `sortOrder`/`onSortOrderChange` e ordena cobranças e pagamentos por `amount`; `features/people/pages/person-page.tsx` usa `useSortUrl`
- [x] T014 [P] [US3] Testes em `features/fixed-bills/components/fixed-bills.test.tsx` (seção e Todas) e `features/people/components/statement-view.test.tsx`

## Phase 6: Polish

- [x] T015 Rodar Vitest, ESLint, `tsc -b` e build a partir de `frontend/` (quickstart.md)
- [ ] T016 Conferir layout em 375 px e teclado (quickstart.md 6–7)

## Dependencies & Execution Order

- Phase 2 bloqueia todas as histórias (T003 depende de T001).
- US1, US2 e US3 são independentes entre si depois da Phase 2; US1 e US3 tocam `expenses-page.tsx` (fazer em sequência).

## Parallel Example

```text
T001, T004 em paralelo; depois T002/T003.
US2: T008 e T011 em paralelo com T009/T010 já prontos.
```

## Implementation Strategy

MVP = Phase 2 + US1 (Despesas › Mês). Depois US2 e US3, cada uma testável sozinha.
