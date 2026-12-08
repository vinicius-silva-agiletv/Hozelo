# Quickstart / Validação: Atalho "Metade (50%)" no rateio de despesa

**Feature**: `012-expense-half-split` | **Date**: 2026-12-08

Guia para validar a feature. Detalhes em [data-model.md](data-model.md) e [research.md](research.md).
Sem mudança de API/contrato — não há contracts/.

## Pré-requisitos

- Frontend: `cd frontend && npm test && npm run lint && npm run build` — tudo verde.
- (Sem testes de backend novos: a feature é só de frontend.)

## Cenários de aceitação (mapeados às histórias)

### US1 — Dividir meio a meio em um clique (P1)

1. No cadastro de uma **despesa**, ligar "Dividir com uma pessoa" e escolher uma pessoa.
2. Em "Parte da pessoa", conferir as três opções na ordem: **Integral | Metade (50%) | Percentual**.
3. Selecionar **"Metade (50%)"** → o campo de percentual não aparece; a prévia mostra 50% do valor do
   período.
4. Salvar → a despesa é gravada com a parte da pessoa = **50%** (`personPercent: 50` no envio).

### US2 — Edição reconhece 50% como "Metade" (P2)

5. Reabrir a despesa do passo 4 para edição → **"Metade (50%)"** vem pré-selecionada.
6. Criar/editar uma despesa com 30% → ao reabrir, **"Percentual"** com 30; com 100% → **"Integral"**.

### Escopo — contas fixas inalteradas

7. No formulário de **conta fixa** (despesa recorrente), "Parte da pessoa" mostra **apenas** Integral e
   Percentual (sem "Metade").
8. Uma conta fixa com parte 50% continua exibida como **Percentual** 50 na edição.

## Checagem de regressão

- Integral (100%) e Percentual (valor digitado) seguem funcionando em despesa e conta fixa.
- Despesas/contas fixas existentes abrem e salvam sem mudança de comportamento.
- `npm test`, `npm run lint`, `npm run build` passam.
