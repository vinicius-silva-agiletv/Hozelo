# Contract: endereço e controle "Ordenar"

## Endereço

`ordem` ∈ {`maior`, `menor`} — ausente = Data. Vale em `/despesas` (abas Mês e Todas), `/receitas`, `/` (Resumo, Entradas e Saídas) e `/pessoas/:id` (aba Extrato). Combina com os demais (`mes`, `categoria`, `tipo`, `aba`, `lista`).

Exemplos: `/despesas?ordem=maior`, `/receitas?mes=2026-11&ordem=menor`, `/?lista=saidas&ordem=maior`.

## Controle

- `<label>` visível "Ordenar" ligado a um seletor nativo.
- Opções, nessa ordem: "Data", "Maior valor", "Menor valor".
- Fica junto dos filtros de cada tela; quebra linha em telas estreitas.

## API

Sem mudança.
