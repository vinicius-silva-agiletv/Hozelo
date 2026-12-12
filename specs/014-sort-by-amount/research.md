# Research: Ordenar as listas por valor

## 1. Onde ordenar: frontend ou API

- **Decision**: no frontend, sobre a lista já recebida.
- **Rationale**: as listas cobertas já chegam inteiras (sem paginação) e a ordem é preferência de exibição, não regra financeira; a Constituição proíbe recalcular valores, não reordenar. Evita mudar 5 endpoints e seus testes, e trocar a ordem não refaz consultas.
- **Alternatives considered**: parâmetro `sort` nos endpoints (mais contrato, mais testes, nova consulta a cada troca, nenhum ganho com listas pequenas).

## 2. Empates e ordem "Data"

- **Decision**: "Data" não toca na lista (mantém a ordem de hoje: a da API ou a de `monthRows`). "Maior/Menor valor" aplicam um sort estável por valor sobre essa lista.
- **Rationale**: `Array.prototype.sort` é estável (ES2019); empates ficam na ordem por data/nome, cumprindo FR-004 sem repetir a regra de data de cada lista.
- **Alternatives considered**: comparador composto valor→data→nome por lista (repete a regra de data de cada tela).

## 3. Qual valor ordena

- **Decision**: o valor em destaque na linha.
  - Despesas › Mês: parcela `amount`; conta fixa `amount` (também se pulada).
  - Despesas › Todas: `paidAmount + remainingAmount` (o total exibido); contas fixas `currentAmount`.
  - Receitas e Resumo: valor exibido do lançamento (`settledAmount` quando quitado, senão `amount`) — mesmo critério de `ledgerShownAmount`.
  - Extrato: cobrança `amount`; pagamento `amount`.
- **Rationale**: o que a pessoa vê é o que ela espera ver ordenado (spec FR-003).

## 4. Estado no endereço

- **Decision**: parâmetro `ordem` com `maior` / `menor`; ausente (ou inválido) = data. Troca com `replace` (como mês e filtros). Um hook `useSortUrl` em `lib/`, independente de `useExpensesUrl`/`useMonthUrl`, porque o Resumo e a pessoa já leem outros parâmetros por conta própria.
- **Rationale**: mesmo padrão dos filtros (`tipo`, `categoria`); links compartilháveis; não polui o histórico.
- **Alternatives considered**: estender `useMonthUrl` e `useExpensesUrl` (duas implementações iguais); `localStorage` (não compartilhável, diverge do padrão).

## 5. Controle

- **Decision**: `NativeSelect` com `<label>` "Ordenar", como os filtros "Categoria" e "Tipo".
- **Rationale**: acessível por padrão (teclado, leitor de tela, seletor nativo no celular) e visualmente coerente com os filtros vizinhos.
- **Alternatives considered**: botão alternando seta ↑↓ (três estados num botão é menos claro); cabeçalho de tabela clicável (as listas não são tabelas).
