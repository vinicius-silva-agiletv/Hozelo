# Implementation Plan: Tipo de despesa (natureza do gasto)

**Branch**: `011-expense-type` | **Date**: 2026-12-06 | **Spec**: [spec.md](spec.md)

**Input**: Feature specification from `/specs/011-expense-type/spec.md`

## Summary

Adicionar um segundo eixo de classificação, opcional, às despesas e contas fixas: o **tipo de
despesa** (natureza: carro, lazer, mercado...), independente da categoria/fonte atual. A abordagem
**reaproveita a entidade `Category`**, introduzindo um novo valor de `CategoryType`
(`ExpenseType = 3`). Despesas e contas fixas ganham um FK **opcional** `expense_type_id → categories.id`
com `ON DELETE SET NULL` (remover um tipo deixa os lançamentos "sem tipo", sem bloquear). O resumo
mensal ganha uma seção "Gastos por tipo" (somando despesas e contas fixas) e a lista de despesas ganha
filtro por tipo.

## Technical Context

**Language/Version**: C# / .NET 10 (`net10.0`); frontend React 19 + TypeScript + Vite

**Primary Dependencies**: ASP.NET Core, EF Core (Npgsql), FluentMigrator, FluentValidation; no front:
TanStack Query, React Hook Form, Zod, shadcn/ui

**Storage**: PostgreSQL (Neon em produção). Esquema versionado com FluentMigrator.

**Testing**: xUnit + Shouldly + Testcontainers (backend); Vitest + Testing Library (frontend)

**Target Platform**: API REST em container (Render) + SPA estática (Cloudflare)

**Project Type**: Web (backend .NET em camadas + frontend React por features)

**Performance Goals**: uso familiar (poucos usuários); sem metas especiais além das já existentes

**Constraints**: mensagens ao usuário em pt-BR centralizadas em resources; dinheiro em `decimal`/`numeric`;
datas em UTC; migrations sequenciais e imutáveis depois de aplicadas

**Scale/Scope**: dezenas de categorias/tipos por família; milhares de despesas

## Constitution Check

*GATE: Must pass before Phase 0 research. Re-check after Phase 1 design.*

| Princípio | Conformidade |
|---|---|
| I. DDD / camadas | ✅ Regras no use case/entidade; controllers finos; reaproveita `Category` do Domain. |
| II. Idioma | ✅ Código em inglês; mensagens novas em pt-BR no resource; textos de UI em pt-BR. |
| III. Testes | ✅ Validators.Tests (tipo opcional/validação), UseCases.Tests (associar tipo, remover tipo → SET NULL, resumo por tipo), WebApi.Tests (CRUD do novo tipo, FK opcional, agregação); Vitest no front. |
| IV. Segurança/Integridade | ✅ Tudo isolado por usuário; tipo só do mesmo dono; sem dado sensível novo. |
| V. Simplicidade/YAGNI | ✅ Reaproveita categorias; nenhum pacote novo; um tipo por despesa (sem tags). |

**Resultado**: PASS — sem violações; seção de complexidade não se aplica.

## Project Structure

### Documentation (this feature)

```text
specs/011-expense-type/
├── plan.md
├── research.md
├── data-model.md
├── quickstart.md
├── contracts/
│   └── api.md
└── checklists/
    └── requirements.md
```

### Source Code (repository root)

```text
backend/src/Backend/
├── Hozelo.Domain/
│   ├── Enums/CategoryType.cs                      # + ExpenseType = 3
│   └── Entities/{Expense,RecurringEntry}.cs        # + ExpenseTypeId/ExpenseType
├── Hozelo.Application/UseCases/
│   ├── Category/Delete/DeleteCategoryUseCase.cs    # ExpenseType: permite remover (SET NULL)
│   ├── Expense/**                                   # aceitar/validar expenseTypeId
│   ├── Recurrence/**                               # aceitar/validar expenseTypeId
│   └── Summary/**                                  # agregação "gastos por tipo"
├── Hozelo.Infrastructure/
│   ├── Migrations/Versions/Version0000015.cs       # nova migration
│   └── DataAccess/**                              # mapeamento + consultas por tipo
└── Hozelo.Communication/                           # Request/Response: campo expenseType
backend/src/Shared/Hozelo.Exception/                # mensagens novas (se houver)

frontend/src/features/
├── categories/                                     # gerência do novo tipo (reusa a tela) + sugestões
├── expenses/                                       # seletor de tipo no form + filtro na lista
├── fixed-bills/ (recurrences)                      # seletor de tipo no form
└── summary/                                        # seção "Gastos por tipo"
```

**Structure Decision**: mantém a arquitetura em camadas do backend e a organização por feature do
frontend. Nenhuma pasta nova; as mudanças são extensões de features existentes (categories, expenses,
recurrences, summary).

## Complexity Tracking

> Não se aplica — Constitution Check passou sem violações.
