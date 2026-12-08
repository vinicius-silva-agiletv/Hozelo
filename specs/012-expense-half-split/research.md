# Research: Atalho "Metade (50%)" no rateio de despesa

**Feature**: `012-expense-half-split` | **Date**: 2026-12-08

Decisões técnicas. As de produto já estão na [spec](spec.md) (Clarifications).

## §1 — Representar "Metade" como um `shareMode`, não um novo dado

- **Decisão**: adicionar o valor `'half'` ao `shareMode` de `PersonSplitValues` (hoje `'full' | 'percent'`),
  e converter para `personPercent = 50` no envio. O dado persistido continua sendo o percentual.
- **Rationale**: o backend já aceita qualquer percentual de 1 a 100; "Metade" é só uma forma de informar
  50%. Evita mudança de API, de banco e de regra de servidor (constitution V).
- **Alternativas**: enviar um flag "half" à API (rejeitado — mudaria o contrato sem ganho); dividir pelo
  número de pessoas (rejeitado — o rateio é com uma única pessoa, então "metade" = 50% fixo).

## §2 — Habilitar a opção só na despesa, com componente compartilhado

- **Decisão**: `PersonSplitFields` (shared, usado por despesa e conta fixa) ganha uma prop opcional
  `allowHalf` (padrão `false`). O form de despesa passa `allowHalf`; o de conta fixa não.
- **Rationale**: atende "só despesas" (spec FR-004) sem duplicar o componente nem mexer na conta fixa.
- **Alternativas**: duplicar o componente (rejeitado — repetição); adicionar `'half'` também na conta
  fixa (rejeitado — fora do escopo pedido).

## §3 — Edição: reconhecer 50% como "Metade" só onde a opção existe

- **Decisão**: `personSplitFromApi(person, percent, allowHalf = false)` mapeia `percent === 50` para
  `'half'` **apenas** quando `allowHalf` é verdadeiro (despesa). Caso contrário, 50% continua como
  `'percent'` (conta fixa) e 100%/nulo como `'full'`.
- **Rationale**: a conta fixa não tem a opção "Metade", então um 50% lá deve seguir como "Percentual"
  (senão o seletor ficaria com um valor sem opção correspondente). A despesa pré-seleciona "Metade".
- **Alternativas**: mapear 50→half sempre (rejeitado — quebraria o seletor da conta fixa, que não tem
  a opção).

## §4 — Validação

- **Decisão**: em `checkPersonSplit`, `'half'` não exige o campo de percentual (como `'full'`); só
  `'percent'` valida 1–100. Os schemas de despesa incluem `'half'` no enum de `shareMode`.
- **Rationale**: "Metade" é um valor fixo (50), sem entrada do usuário a validar.

## §5 — Testes

- **Decisão**: cobrir com Vitest: `personSplitToRequest('half') → personPercent 50`;
  `personSplitFromApi(50, true) → 'half'` e `personSplitFromApi(50, false) → 'percent'`;
  o schema de despesa aceita `shareMode: 'half'`; o formulário de despesa mostra a opção "Metade (50%)"
  e envia 50; a conta fixa não mostra a opção.
