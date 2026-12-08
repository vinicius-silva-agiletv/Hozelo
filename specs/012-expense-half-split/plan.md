# Implementation Plan: Atalho "Metade (50%)" no rateio de despesa

**Branch**: `012-expense-half-split` | **Date**: 2026-12-08 | **Spec**: [spec.md](spec.md)

**Input**: Feature specification from `/specs/012-expense-half-split/spec.md`

## Summary

Adicionar uma terceira opção de "Parte da pessoa" — **"Metade (50%)"** — no formulário de **despesa**,
que define `personPercent = 50` sem digitação. Mudança **somente de frontend**: estende o modelo de
rateio compartilhado (`shareMode` ganha `'half'`) e habilita a opção apenas no formulário de despesa,
mantendo a conta fixa com Integral/Percentual. Na edição, uma despesa com 50% exato volta como "Metade".

## Technical Context

**Language/Version**: React 19 + TypeScript (frontend); nenhuma mudança no backend .NET.

**Primary Dependencies**: React Hook Form + Zod (formulários/validação), shadcn/ui, TanStack Query.

**Storage**: N/A — não há mudança de dados. A parte da pessoa continua gravada como `personPercent`
(1–100) pela API existente.

**Testing**: Vitest + Testing Library.

**Target Platform**: SPA (Cloudflare).

**Project Type**: Web (frontend por features). Esta feature toca só o frontend.

**Performance/Constraints/Scale**: sem impacto; é uma opção a mais num seletor existente.

## Constitution Check

*GATE: Must pass before Phase 0 research. Re-check after Phase 1 design.*

| Princípio | Conformidade |
|---|---|
| I. DDD / organização por feature | ✅ Mudança isolada em `lib/person-split.ts`, no componente shared de rateio e no form/schema da feature expenses. Sem regra financeira nova no cliente (apenas mapeia 50%). |
| II. Idioma | ✅ Texto de UI em pt-BR ("Metade (50%)"); código em inglês (`shareMode: 'half'`). |
| III. Testes | ✅ Vitest cobrindo: schema de despesa aceita 'half'; `personSplitToRequest('half') → 50`; `personSplitFromApi(50, allowHalf) → 'half'`; opção aparece no form de despesa e não na conta fixa. |
| IV. Segurança/Integridade | ✅ Sem dado sensível; valor 50 já validado pela API (1–100). O backend segue como única fonte de verdade dos valores. |
| V. Simplicidade/YAGNI | ✅ Reaproveita o rateio existente; nenhuma dependência nova; nenhuma mudança de backend/contrato. |

**Resultado**: PASS — sem violações.

## Project Structure

### Documentation (this feature)

```text
specs/012-expense-half-split/
├── plan.md
├── research.md
├── data-model.md
├── quickstart.md
└── checklists/requirements.md
```

### Source Code (repository root) — somente frontend

```text
frontend/src/
├── lib/person-split.ts                     # shareMode += 'half'; toRequest→50; fromApi(allowHalf); checkPersonSplit
├── components/shared/person-split-fields.tsx # prop allowHalf: inclui a opção "Metade (50%)" e prévia 50%
├── features/expenses/
│   ├── schemas.ts                           # shareMode enum += 'half'; expenseToForm usa fromApi(allowHalf=true)
│   └── components/expense-form-dialog.tsx   # passa allowHalf ao PersonSplitFields
└── features/recurrences/                    # inalterado (não passa allowHalf)
```

**Structure Decision**: estende o rateio compartilhado com uma opção ligável por prop, mantendo a
conta fixa intacta. Nenhuma pasta nova.

## Complexity Tracking

> Não se aplica — Constitution Check passou sem violações.
