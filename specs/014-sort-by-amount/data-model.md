# Data Model: Ordenar as listas por valor

Nenhuma entidade persistida nova. Só estado de tela.

## SortOrder (frontend)

| Valor (código) | No endereço `ordem` | Rótulo        | Efeito                                   |
|----------------|---------------------|---------------|------------------------------------------|
| `date`         | ausente             | Data          | ordem atual da lista (padrão)            |
| `desc`         | `maior`             | Maior valor   | sort estável por valor, maior → menor    |
| `asc`          | `menor`             | Menor valor   | sort estável por valor, menor → maior    |

Regras:

- Qualquer outro valor de `ordem` → `date` (FR-008).
- Escolher `date` remove `ordem` do endereço.
- Trocar a ordem usa `replace` (sem entrada nova no histórico) e preserva os outros parâmetros.

## Valor de ordenação por lista

Ver [research.md §3](./research.md). Valores sempre vindos da API, nunca recalculados.
