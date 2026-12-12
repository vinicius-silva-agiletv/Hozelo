# Implementation Plan: Ordenar as listas por valor

**Branch**: `014-sort-by-amount` | **Date**: 2026-12-12 | **Spec**: [spec.md](./spec.md)

**Input**: Feature specification from `specs/014-sort-by-amount/spec.md`

## Summary

Um controle "Ordenar" (Data · Maior valor · Menor valor) nas listas de lançamentos de Despesas (Mês e Todas, com a seção Contas fixas), Receitas, Resumo do mês (Entradas/Saídas) e extrato da pessoa. A escolha vive no endereço (`ordem=maior|menor`, ausente = data). A ordenação é só de exibição, no frontend, sobre a lista que a API já devolve: uma ordenação estável por valor aplicada em cima da ordem atual (por data), de modo que empates mantêm a ordem por data/nome. Sem mudança de backend nem de contrato da API.

## Technical Context

**Language/Version**: TypeScript 5 / React 19 (frontend); backend .NET 10 sem mudanças

**Primary Dependencies**: Vite, Tailwind 4, shadcn/ui, React Router (search params), TanStack Query

**Storage**: N/A (estado no endereço)

**Testing**: Vitest + Testing Library (API simulada como nas features anteriores)

**Target Platform**: navegador (mobile first)

**Project Type**: web application (frontend + backend); só o frontend muda

**Performance Goals**: ordenar listas de dezenas/centenas de itens no render, sem custo perceptível

**Constraints**: não recalcular valores financeiros (Constituição I); textos pt-BR (II); acessível e responsivo

**Scale/Scope**: 5 telas, 8 listas

## Constitution Check

*GATE: Must pass before Phase 0 research. Re-check after Phase 1 design.*

- **I. Arquitetura / frontend por feature**: utilitário de ordenação e hook do endereço em `src/lib/` (usados por 5 features); o seletor em `src/components/shared/` (só props, não conhece a API). Nenhuma feature importa internos de outra por causa desta mudança. Ordenar não recalcula valores: usa o valor exibido que veio da API. ✅
- **II. Idioma**: código em inglês; rótulos "Ordenar", "Data", "Maior valor", "Menor valor" em pt-BR; parâmetro `ordem=maior|menor` em pt-BR como os demais (`aba`, `mes`, `tipo`). ✅
- **III. Testes**: testes unitários do utilitário e do hook, do seletor e das telas afetadas. Sem backend → sem xUnit novo. ✅
- **IV. Segurança**: nada muda. ✅
- **V. Simplicidade**: sem dependência nova; um utilitário, um hook, um componente. ✅

Re-check pós-design: sem violações.

## Project Structure

### Documentation (this feature)

```text
specs/014-sort-by-amount/
├── plan.md
├── research.md
├── data-model.md
├── quickstart.md
├── contracts/
│   └── url-and-ui.md
├── checklists/requirements.md
└── tasks.md
```

### Source Code (repository root)

```text
frontend/src/
├── lib/
│   ├── sort-order.ts            # SortOrder, parse/param do endereço, sortByAmount (estável)
│   ├── sort-order.test.ts
│   ├── use-sort-url.ts          # ordem no endereço (replace)
│   └── use-sort-url.test.tsx
├── components/shared/
│   └── sort-select.tsx          # "Ordenar" (NativeSelect com rótulo)
└── features/
    ├── expenses/                # month-view, all-expenses-view, expenses-page
    ├── fixed-bills/             # fixed-bills-section recebe a ordem
    ├── incomes/                 # incomes-page, income-month-list
    ├── summary/                 # summary-page, ledger-list, ledger.ts (valor exibido numérico)
    └── people/                  # person-page, statement-view
```

**Structure Decision**: web application; só `frontend/` muda.

## Complexity Tracking

Sem violações a justificar.
