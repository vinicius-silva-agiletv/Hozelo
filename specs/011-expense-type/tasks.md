---
description: "Task list — Tipo de despesa (natureza do gasto)"
---

# Tasks: Tipo de despesa (natureza do gasto)

**Input**: Design documents from `/specs/011-expense-type/`

**Prerequisites**: [plan.md](plan.md), [spec.md](spec.md), [research.md](research.md),
[data-model.md](data-model.md), [contracts/api.md](contracts/api.md)

**Tests**: incluídos — a constitution (Princípio III) exige testes para toda feature.

**Organization**: tarefas agrupadas por história de usuário para entrega incremental.

## Format: `[ID] [P?] [Story] Description`

- **[P]**: pode rodar em paralelo (arquivos diferentes, sem dependência pendente)
- **[Story]**: US1–US4 (ver spec.md)

## Path Conventions

- Backend: `backend/src/Backend/`, `backend/src/Shared/`, `backend/tests/`
- Frontend: `frontend/src/`

---

## Phase 1: Setup

**Purpose**: baseline da feature (reaproveita o projeto existente — sem inicialização nova).

- [ ] T001 Conferir que a branch `011-expense-type` está sincronizada com `main` (inclui a migration `Version0000014`) e que `dotnet build backend/Hozelo.slnx` passa antes de começar.

---

## Phase 2: Foundational (Blocking Prerequisites)

**Purpose**: enum, migration e entidades que todas as histórias usam.

**⚠️ CRITICAL**: nenhuma história começa antes desta fase.

- [ ] T002 [P] Adicionar `ExpenseType = 3` ao enum em `backend/src/Backend/Hozelo.Domain/Enums/CategoryType.cs` (ver data-model.md § CategoryType).
- [ ] T003 Criar a migration em `backend/src/Backend/Hozelo.Infrastructure/Migrations/Versions/Version0000015.cs` e a constante `AddExpenseType = 15` em `.../Migrations/DatabaseVersions.cs`: alterar `ck_categories_type` para `IN (1,2,3)`; adicionar `expense_type_id bigint NULL` em `expenses` e `recurring_entries` com FK → `categories(id)` `ON DELETE SET NULL` e índices `ix_expenses_expense_type_id` / `ix_recurring_entries_expense_type_id` (ver data-model.md § Migration).
- [ ] T004 [P] Adicionar `ExpenseTypeId long?` e navegação `ExpenseType Category?` em `backend/src/Backend/Hozelo.Domain/Entities/Expense.cs` (ver data-model.md Expense.ExpenseTypeId — opcional, `ON DELETE SET NULL`).
- [ ] T005 [P] Adicionar `ExpenseTypeId long?` e navegação `ExpenseType Category?` em `backend/src/Backend/Hozelo.Domain/Entities/RecurringEntry.cs` (ver data-model.md RecurringEntry.ExpenseTypeId — opcional, só para `Kind = Expense`).
- [ ] T006 Mapear as novas colunas/relacionamentos (FK opcional, sem cascade de navegação) no `HozeloDbContext` em `backend/src/Backend/Hozelo.Infrastructure/DataAccess/` (configuração de `Expense` e `RecurringEntry`).
- [ ] T007 Garantir que a validação/conversão de `CategoryType` aceita `ExpenseType` onde o tipo é lido (filtro `type` em `GetCategories` e validador de `RequestCategoryJson`), em `backend/src/Backend/Hozelo.Application/UseCases/Category/`.

**Checkpoint**: esquema e entidades prontos — histórias podem começar.

---

## Phase 3: User Story 2 - Gerenciar os tipos de despesa (Priority: P1) 🎯 MVP (base)

**Goal**: criar/editar/listar/remover tipos de despesa pela tela de categorias, com remoção que deixa lançamentos "sem tipo".

**Independent Test**: criar o tipo "Carro", renomear, tentar duplicar (409) e remover (204, mesmo em uso).

- [ ] T008 [US2] Ajustar `DeleteCategoryUseCase` em `backend/src/Backend/Hozelo.Application/UseCases/Category/Delete/DeleteCategoryUseCase.cs`: para `type = ExpenseType` sempre permitir remover (referências zeradas por `ON DELETE SET NULL`); para `Expense`/`Income` manter a regra atual (409 com lançamentos) — ver data-model.md § Regras de negócio.
- [ ] T009 [US2] Incluir a contagem de uso do tipo (via `expense_type_id` em `expenses` e `recurring_entries`) na listagem `GetCategories` em `backend/src/Backend/Hozelo.Application/UseCases/Category/GetAll/` e no repositório em `backend/src/Backend/Hozelo.Infrastructure/DataAccess/Repositories/CategoryRepository.cs`.
- [ ] T010 [P] [US2] Adicionar a lista de sugestões de `ExpenseType` (Carro, Casa, Mercado, Saúde, Lazer, Educação, Transporte, Vestuário, Assinaturas) em `frontend/src/features/categories/suggestions.ts` (ver research.md §7).
- [ ] T011 [P] [US2] Exibir os tipos de despesa na tela de categorias (nova aba/seção por tipo) em `frontend/src/features/categories/` (componentes e `api.ts`/`hooks.ts` conforme necessário) e no rótulo "Tipo de despesa" (FR-013).
- [ ] T012 [US2] UseCases.Tests: remover `ExpenseType` em uso é permitido e zera referências; remover `Expense` com despesas segue 409 — em `backend/tests/UseCases.Tests/Category/`.
- [ ] T013 [US2] WebApi.Tests: CRUD de categoria com `type=ExpenseType` (criar, duplicar→409, listar, remover→204) em `backend/tests/WebApi.Tests/`; builders em `backend/tests/CommonTestUtilities/` se necessário.
- [ ] T014 [P] [US2] Frontend (Vitest): sugestões e gestão do tipo na tela de categorias em `frontend/src/features/categories/`.

**Checkpoint**: tipos de despesa podem ser gerenciados.

---

## Phase 4: User Story 1 - Classificar uma despesa por natureza (Priority: P1) 🎯 MVP

**Goal**: associar, de forma opcional, um tipo a uma despesa (avulsa/parcelada), no cadastro e edição.

**Independent Test**: criar despesa com tipo (detalhe mostra o tipo), criar sem tipo (válido), tipo inválido → 404.

- [ ] T015 [P] [US1] Adicionar `ExpenseTypeId long?` (opcional) a `RequestRegisterExpenseJson` e ao request de atualização em `backend/src/Shared/Hozelo.Communication/Requests/` (ver data-model.md Expense.ExpenseTypeId).
- [ ] T016 [P] [US1] Adicionar `ExpenseType` (`{ id, name }` ou `null`) a `ResponseExpenseJson` em `backend/src/Shared/Hozelo.Communication/Responses/` (ver contracts/api.md § Despesas).
- [ ] T017 [US1] Nos use cases de registrar e atualizar despesa em `backend/src/Backend/Hozelo.Application/UseCases/Expense/`: quando `ExpenseTypeId` vier preenchido, validar categoria do mesmo dono com `type = ExpenseType` (senão 404 "Tipo de despesa não encontrado."), associar à entidade; ausente/`null` = sem tipo (ver data-model.md § Regras de negócio).
- [ ] T018 [US1] Incluir o tipo (navegação `ExpenseType`) nas consultas de detalhe/listagem de despesa no `ExpenseRepository` em `backend/src/Backend/Hozelo.Infrastructure/DataAccess/Repositories/ExpenseRepository.cs`.
- [ ] T019 [P] [US1] Mensagem "Tipo de despesa não encontrado." em `backend/src/Shared/Hozelo.Exception/ResourceMessagesException.resx` (+ designer), se ainda não existir.
- [ ] T020 [P] [US1] Seletor opcional de "Tipo de despesa" no formulário de despesa em `frontend/src/features/expenses/` (form + `schemas.ts` + `api.ts`/`types`), e exibição do tipo no detalhe da despesa.
- [ ] T021 [US1] Validators.Tests/UseCases.Tests: tipo opcional aceito, tipo inválido/de outro dono/não-ExpenseType → 404 — em `backend/tests/UseCases.Tests/Expense/`.
- [ ] T022 [US1] WebApi.Tests: criar despesa com/sem tipo e com tipo inválido (404); detalhe retorna `expenseType` — em `backend/tests/WebApi.Tests/`.
- [ ] T023 [P] [US1] Frontend (Vitest): formulário envia `expenseTypeId` e detalhe exibe o tipo em `frontend/src/features/expenses/`.

**Checkpoint**: MVP — despesas podem ser classificadas por natureza.

---

## Phase 5: User Story 3 - Ver e filtrar gastos por natureza (Priority: P2)

**Goal**: filtrar a lista de despesas por tipo e ver o total por tipo no resumo mensal (com "sem tipo").

**Independent Test**: filtrar lista por um tipo; conferir `expensesByType` no resumo somando despesas + contas fixas.

- [ ] T024 [US3] Filtro opcional por `expenseTypeId` (incluindo "sem tipo") na listagem de despesas: use case em `backend/src/Backend/Hozelo.Application/UseCases/Expense/` e consulta no `ExpenseRepository` (ver contracts/api.md § Lista de despesas).
- [ ] T025 [US3] Agregação "Gastos por tipo" no resumo mensal: somar parcelas de despesas e ocorrências de contas fixas do mês por `expense_type_id` (grupo `null` = "sem tipo"), em `backend/src/Backend/Hozelo.Application/UseCases/Summary/`; adicionar `ExpensesByType` a `ResponseMonthlySummaryJson` em `backend/src/Shared/Hozelo.Communication/Responses/` (ver research.md §6, contracts/api.md § Resumo).
- [ ] T026 [P] [US3] Filtro por tipo na lista de despesas em `frontend/src/features/expenses/` (visão "todas").
- [ ] T027 [P] [US3] Seção "Gastos por tipo" no resumo em `frontend/src/features/summary/` (lista tipo → total, com "sem tipo").
- [ ] T028 [US3] UseCases.Tests/WebApi.Tests: filtro por tipo e agregação `expensesByType` (incluindo contas fixas e "sem tipo") em `backend/tests/`.
- [ ] T029 [P] [US3] Frontend (Vitest): filtro e seção do resumo em `frontend/src/features/{expenses,summary}/`.

**Checkpoint**: relatórios por natureza funcionando.

---

## Phase 6: User Story 4 - Classificar contas fixas por natureza (Priority: P3)

**Goal**: tipo opcional nas contas fixas (despesas recorrentes), sem afetar receitas recorrentes.

**Independent Test**: criar conta fixa de despesa com tipo (salva/exibe); informar tipo em receita recorrente → 400.

- [ ] T030 [P] [US4] Adicionar `ExpenseTypeId long?` (opcional) aos requests de conta fixa e `ExpenseType` à resposta em `backend/src/Shared/Hozelo.Communication/` (ver data-model.md RecurringEntry.ExpenseTypeId).
- [ ] T031 [US4] Nos use cases de recorrência em `backend/src/Backend/Hozelo.Application/UseCases/Recurrence/`: validar/associar o tipo (mesmo dono, `type = ExpenseType`, 404 se inválido) e recusar tipo quando `Kind = Income` (400 "Receita não possui tipo de despesa."); incluir o tipo nas consultas em `RecurrenceRepository`.
- [ ] T032 [P] [US4] Mensagem "Receita não possui tipo de despesa." em `backend/src/Shared/Hozelo.Exception/ResourceMessagesException.resx`.
- [ ] T033 [P] [US4] Seletor opcional de tipo no formulário de conta fixa em `frontend/src/features/fixed-bills/` (ou `recurrences`), e exibição no detalhe.
- [ ] T034 [US4] UseCases.Tests/WebApi.Tests: conta fixa de despesa com tipo; tipo em receita recorrente → 400 — em `backend/tests/`.
- [ ] T035 [P] [US4] Frontend (Vitest): formulário de conta fixa com tipo em `frontend/src/features/fixed-bills/`.

**Checkpoint**: todas as histórias funcionais.

---

## Phase 7: Polish & Cross-Cutting Concerns

- [ ] T036 Rodar a validação do [quickstart.md](quickstart.md) de ponta a ponta.
- [ ] T037 Suíte completa: `dotnet test backend/Hozelo.slnx` e, em `frontend/`, `npm test`, `npm run lint`, `npm run build` — tudo verde.
- [ ] T038 [P] Conferir o Swagger (descrições dos novos campos/endpoints) e atualizar docs se necessário.

---

## Dependencies & Execution Order

- **Setup (T001)** → **Foundational (T002–T007)** bloqueia todas as histórias.
- **US2 (T008–T014)** é pré-requisito prático de US1 (precisa existir tipo para selecionar), embora ambas sejam P1.
- **US1 (T015–T023)** depende de Foundational; integra com US2.
- **US3 (T024–T029)** depende de US1 (precisa de despesas com tipo).
- **US4 (T030–T035)** depende de Foundational; independente de US1/US3 (contas fixas).
- **Polish (T036–T038)** por último.

### Within each story

- Communication (request/response) e entidade antes do use case.
- Use case antes do endpoint/consulta.
- Backend antes do frontend da mesma história.
- Testes acompanham cada história (não mergear com testes quebrados).

### Parallel Opportunities

- Foundational: T002, T004, T005 em paralelo (arquivos diferentes); T003 (migration) e T006 (mapping) dependem do enum.
- Dentro de cada história, tarefas `[P]` (frontend vs. backend, resources) podem ir em paralelo.
- US4 pode ser tocada em paralelo a US1/US3 por outra pessoa, após Foundational.

---

## Implementation Strategy

### MVP (P1)

1. Phase 1 (Setup) → Phase 2 (Foundational).
2. Phase 3 (US2 — gerenciar tipos) → Phase 4 (US1 — classificar despesa).
3. **Validar**: criar tipo, classificar uma despesa, ver no detalhe. Já entrega valor.

### Incremental

4. US3 (filtro/resumo por tipo) → validar relatórios.
5. US4 (contas fixas) → validar.
6. Polish (quickstart + suíte completa).

---

## Notes

- `[P]` = arquivos diferentes, sem dependência pendente.
- Cada história é testável de forma independente.
- Commit por tarefa ou grupo lógico; `main` sempre compilando e com testes passando.
- Migrations aplicadas são imutáveis — qualquer ajuste de esquema vira nova migration.
