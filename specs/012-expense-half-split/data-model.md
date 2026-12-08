# Data Model: Atalho "Metade (50%)" no rateio de despesa

**Feature**: `012-expense-half-split` | **Date**: 2026-12-08

## Sem mudança de dados persistidos

Esta feature **não altera** o banco, as entidades do domínio nem o contrato da API. A parte da pessoa
continua sendo `personPercent` (inteiro de 1 a 100) em `expenses` e `recurring_entries`, como já existe
(feature 004). "Metade" grava o valor **50**.

## Modelo de formulário (frontend)

Único ajuste de "modelo": o tipo do rateio no formulário.

| Campo (form) | Antes | Depois |
|---|---|---|
| `shareMode` (`PersonSplitValues`) | `'full' \| 'percent'` | `'full' \| 'half' \| 'percent'` |

Mapeamentos:

- **Envio** (`personSplitToRequest`): `full → 100`, `half → 50`, `percent → personPercent` digitado.
- **Carga na edição** (`personSplitFromApi(person, percent, allowHalf)`):
  - `percent === 100` ou nulo → `full`
  - `percent === 50` e `allowHalf` → `half`
  - demais (1–99) → `percent` com o valor
- **Validação** (`checkPersonSplit`): apenas `percent` valida 1–100; `full` e `half` não exigem entrada.

Nenhum novo campo é enviado à API além do `personPercent` já existente.
