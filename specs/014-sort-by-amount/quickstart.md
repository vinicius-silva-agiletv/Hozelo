# Quickstart: Ordenar as listas por valor

## Testes automatizados (a partir de `frontend/`)

```powershell
node node_modules/vitest/vitest.mjs run
```

```powershell
node node_modules/eslint/bin/eslint.js .
```

```powershell
node node_modules/typescript/bin/tsc -b
```

```powershell
node node_modules/vite/bin/vite.js build
```

## Validação manual

1. Despesas › Mês com valores diferentes: "Ordenar" → "Maior valor" → maior no topo; total igual; endereço com `ordem=maior`.
2. Trocar o mês e a aba para "Todas": a ordem continua; a seção Contas fixas também segue a ordem.
3. Recarregar a página: a ordem continua.
4. Receitas, Resumo (Entradas e Saídas) e extrato de uma pessoa: repetir 1.
5. `?ordem=xyz`: lista por data, sem erro.
6. Só teclado: Tab até "Ordenar", setas trocam a opção.
7. Celular (375 px): filtros quebram linha, sem rolagem horizontal.
