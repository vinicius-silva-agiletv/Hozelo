---
description: "Task list — Atalho Metade (50%) no rateio de despesa"
---

# Tasks: Atalho "Metade (50%)" no rateio de despesa

**Input**: Design documents from `/specs/012-expense-half-split/`

**Prerequisites**: [plan.md](plan.md), [spec.md](spec.md), [research.md](research.md),
[data-model.md](data-model.md)

**Tests**: incluídos (constitution, Princípio III).

**Organization**: tarefas por história. Feature **somente frontend**.

## Format: `[ID] [P?] [Story] Description`

- **[P]**: pode rodar em paralelo (arquivos diferentes, sem dependência pendente)

## Path Conventions

- Frontend: `frontend/src/`

---

## Phase 1: Setup

- [ ] T001 Conferir que a branch `012-expense-half-split` está sobre o `main` atualizado (inclui a feature 011) e revisar os pontos de edição listados no [plan.md](plan.md).

---

## Phase 2: Foundational (Blocking Prerequisites)

**Purpose**: estender o rateio compartilhado; bloqueia as duas histórias.

**⚠️ CRITICAL**: fazer antes das histórias.

- [ ] T002 Em `frontend/src/lib/person-split.ts`: adicionar `'half'` ao `shareMode` de `PersonSplitValues` (ver data-model.md "Modelo de formulário"); `personSplitToRequest` passa a mapear `half → personPercent 50`; `checkPersonSplit` não exige percentual para `'half'` (igual a `'full'`).
- [ ] T003 Em `frontend/src/components/shared/person-split-fields.tsx`: adicionar prop opcional `allowHalf` (padrão `false`); quando `true`, incluir a opção `{ value: 'half', label: 'Metade (50%)' }` entre "Integral" e "Percentual"; a prévia da parte da pessoa usa 50% quando `shareMode === 'half'`; o campo de percentual continua aparecendo só em `'percent'`.

**Checkpoint**: rateio compartilhado suporta "Metade", desligado por padrão.

---

## Phase 3: User Story 1 - Dividir uma despesa meio a meio em um clique (Priority: P1) 🎯 MVP

**Goal**: selecionar "Metade (50%)" numa despesa grava 50% sem digitar.

**Independent Test**: cadastrar despesa com pessoa + "Metade (50%)" e conferir `personPercent: 50` no envio.

- [ ] T004 [US1] Em `frontend/src/features/expenses/schemas.ts`: adicionar `'half'` ao enum de `shareMode` do `expenseSchema` (ver data-model.md `shareMode`).
- [ ] T005 [US1] Em `frontend/src/features/expenses/components/expense-form-dialog.tsx`: passar `allowHalf` ao `PersonSplitFields` (habilitando a opção só na despesa).
- [ ] T006 [P] [US1] Testes em `frontend/src/lib/person-split.test.ts` (criar se não existir): `personSplitToRequest` com `shareMode: 'half'` → `personPercent: 50`; `checkPersonSplit` não acusa erro para `'half'` sem percentual.
- [ ] T007 [P] [US1] Teste em `frontend/src/features/expenses/components/expense-form-dialog.test.tsx`: ligar divisão, escolher pessoa, selecionar "Metade (50%)", salvar e verificar que o POST envia `personPercent: 50` (e que o campo de percentual não é exigido).

**Checkpoint**: MVP — divisão meio a meio em um clique na despesa.

---

## Phase 4: User Story 2 - Editar uma despesa 50/50 mostra "Metade" (Priority: P2)

**Goal**: ao editar uma despesa com 50% exato, "Metade (50%)" vem pré-selecionada.

**Independent Test**: abrir para edição uma despesa com parte 50% e conferir que "Metade (50%)" está marcada.

- [ ] T008 [US2] Em `frontend/src/lib/person-split.ts`: `personSplitFromApi(person, percent, allowHalf = false)` passa a mapear `percent === 50` para `'half'` quando `allowHalf` é `true`; caso contrário mantém `'percent'` (50) / `'full'` (100 ou nulo) (ver data-model.md "Carga na edição").
- [ ] T009 [US2] Em `frontend/src/features/expenses/schemas.ts`: `expenseToForm` chama `personSplitFromApi(..., true)` para que despesas com 50% abram como "Metade".
- [ ] T010 [P] [US2] Testes em `frontend/src/lib/person-split.test.ts`: `personSplitFromApi(person, 50, true) → 'half'`; `personSplitFromApi(person, 50, false) → 'percent'` (50); `100`/`null → 'full'`; `30 → 'percent'` (30).
- [ ] T011 [P] [US2] Teste em `frontend/src/features/expenses/components/expense-form-dialog.test.tsx`: abrir edição de uma despesa com parte 50% e verificar que "Metade (50%)" está pré-selecionada; com 30% → "Percentual" 30.

**Checkpoint**: edição coerente com a criação.

---

## Phase 5: Polish & Cross-Cutting Concerns

- [ ] T012 Garantir que o formulário de **conta fixa** (`frontend/src/features/recurrences/components/recurrence-form-dialog.tsx`) **não** passa `allowHalf` (continua Integral/Percentual) e revisar o `recurrences/schemas.ts` (sem `'half'`).
- [ ] T013 Rodar a validação do [quickstart.md](quickstart.md) e a suíte do frontend: `npm test`, `npm run lint`, `npm run build` — tudo verde.

---

## Dependencies & Execution Order

- **Setup (T001)** → **Foundational (T002–T003)** bloqueia as histórias.
- **US1 (T004–T007)** depende da Foundational.
- **US2 (T008–T011)** depende da Foundational; T009 depende de T008.
- **Polish (T012–T013)** por último.

### Parallel Opportunities

- T002 e T003 são arquivos diferentes (lib vs. componente) — podem ir em paralelo.
- Testes `[P]` (T006/T007, T010/T011) em paralelo entre si.

---

## Implementation Strategy

### MVP (P1)

1. Setup → Foundational (T002–T003).
2. US1 (T004–T007): opção "Metade (50%)" funcionando na criação de despesa.
3. **Validar**: cadastrar despesa 50/50 em um clique.

### Incremental

4. US2 (T008–T011): edição reconhece 50% como "Metade".
5. Polish (T012–T013): conta fixa intacta + suíte verde.

---

## Notes

- Feature só de frontend; sem backend, API, migration ou testes de backend.
- `[P]` = arquivos diferentes, sem dependência pendente.
- Commit por tarefa ou grupo lógico; `main` sempre com testes passando.
