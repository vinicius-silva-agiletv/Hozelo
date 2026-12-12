/**
 * Ordem de exibição das listas (feature 014): por data (a ordem que a lista já tem) ou por valor.
 * No endereço vira `ordem=maior` / `ordem=menor`; sem o parâmetro, por data.
 */
export type SortOrder = 'date' | 'desc' | 'asc'

const PARAMS: Record<Exclude<SortOrder, 'date'>, string> = { desc: 'maior', asc: 'menor' }

export function parseSortParam(value: string | null): SortOrder {
  if (value === PARAMS.desc) return 'desc'
  if (value === PARAMS.asc) return 'asc'
  return 'date'
}

export const sortParam = (order: SortOrder) => (order === 'date' ? null : PARAMS[order])

/**
 * Ordena por valor sem mexer na lista recebida. O sort é estável, então itens de mesmo valor
 * mantêm a ordem por data em que já vieram (research.md §2).
 */
export function sortByAmount<T>(items: readonly T[], order: SortOrder, amountOf: (item: T) => number): T[] {
  if (order === 'date') return [...items]
  const direction = order === 'desc' ? -1 : 1
  return [...items].sort((a, b) => direction * (amountOf(a) - amountOf(b)))
}
