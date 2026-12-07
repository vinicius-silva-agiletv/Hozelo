# Research: Tipo de despesa (natureza do gasto)

**Feature**: `011-expense-type` | **Date**: 2026-12-06

Decisões técnicas que resolvem os pontos em aberto do plano. As decisões de produto já estão na
[spec](spec.md) (seção Clarifications).

## §1 — Reaproveitar `Category` em vez de entidade nova

- **Decisão**: o "tipo de despesa" é uma nova modalidade de `Category`, via novo valor de enum
  `CategoryType.ExpenseType = 3`. Não criar tabela/entidade separada.
- **Rationale**: o subsistema de categorias já tem CRUD, unicidade por `(user_id, type, lower(name))`,
  filtro por `type` no `GET /categories`, contagem de uso e sugestões no front. Reaproveitar atende o
  YAGNI da constitution (V) e dá consistência de UI. Decisão confirmada com o usuário.
- **Alternativas**: entidade `ExpenseType` dedicada (mais limpa conceitualmente, muito mais código:
  tabela, repo, use cases, controller, página) — rejeitada por custo sem ganho concreto.

## §2 — Segundo FK opcional nas despesas e contas fixas

- **Decisão**: adicionar `expense_type_id bigint NULL` em `expenses` e `recurring_entries`, FK →
  `categories.id` com **`ON DELETE SET NULL`**. `category_id` (a fonte) continua como está
  (`NOT NULL`, `ON DELETE RESTRICT`).
- **Rationale**: opcionalidade = coluna anulável; "remover um tipo deixa os lançamentos sem tipo" =
  `SET NULL` (o banco zera as referências sozinho, sem apagar nem bloquear). Despesas/contas fixas
  existentes continuam válidas (coluna nasce `NULL`).
- **Alternativas**: tabela de ligação N:N (rejeitada — a spec define no máximo um tipo); `ON DELETE
  RESTRICT` também para o tipo (rejeitada — contradiz FR-008).

## §3 — Garantir o tipo correto (mesmo dono e `type = ExpenseType`)

- **Decisão**: validar na camada Application, no use case de despesa/conta fixa: quando `expenseTypeId`
  vier preenchido, carregar a categoria do **dono autenticado** e exigir `type == ExpenseType`; senão
  404 "Tipo de despesa não encontrado." A FK no banco só garante integridade referencial, não o tipo.
- **Rationale**: a mesma tabela guarda fontes e tipos; o FK sozinho não distingue. A regra de domínio
  (eixos não se misturam, FR-007) e o isolamento por usuário (constitution IV) vivem no use case.
- **Alternativas**: trigger/CHECK no banco cruzando `type` (rejeitado — regra de negócio pertence ao
  Application; complexidade desnecessária).

## §4 — Remoção de categoria depende do tipo

- **Decisão**: no `DeleteCategoryUseCase`, ramificar por tipo:
  - `Expense`/`Income` (fonte): comportamento atual — bloqueia (409) se houver lançamentos usando como
    categoria principal.
  - `ExpenseType`: **sempre permite** remover; as referências em `expense_type_id` são zeradas pelo
    `ON DELETE SET NULL`.
- **Rationale**: atende FR-008 sem mudar o comportamento já testado das categorias de fonte.
- **Alternativas**: unificar tudo em SET NULL (rejeitado — mudaria a regra existente de fonte, fora de
  escopo).

## §5 — Atualizar o CHECK de `type`

- **Decisão**: migration `Version0000015` altera `ck_categories_type` para aceitar `(1, 2, 3)` e
  adiciona as colunas `expense_type_id` + FKs. Migration nova (as aplicadas são imutáveis).
- **Rationale**: o CHECK atual (`type IN (1, 2)`) recusaria o novo valor. FluentMigrator, sequencial,
  roda no startup (constitution / Stack).

## §6 — Agregação "Gastos por tipo" no resumo

- **Decisão**: o total por tipo no mês soma **parcelas de despesas** (que vencem no mês) e
  **ocorrências de contas fixas** do mês, agrupando por `expense_type_id`; lançamentos com tipo nulo
  entram no grupo "sem tipo". Reutiliza a lógica de valores mensais já existente no módulo de resumo.
- **Rationale**: decisão do usuário (Clarifications Q4): visão completa do gasto por natureza.
- **Alternativas**: só despesas avulsas/parceladas (rejeitada pelo usuário).

## §7 — Sugestões padrão de tipos (frontend)

- **Decisão**: adicionar uma lista de sugestões para `ExpenseType` no mesmo mecanismo de sugestões de
  categorias do front: Carro, Casa, Mercado, Saúde, Lazer, Educação, Transporte, Vestuário,
  Assinaturas. A família escolhe quais criar (nenhum é criado automaticamente).
- **Rationale**: acelera a adoção sem impor categorias (constitution V); espelha o que já existe para
  categorias de despesa/receita.
