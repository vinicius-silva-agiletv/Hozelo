/**
 * Filtro por tipo de despesa (natureza, feature 011): um tipo, "sem tipo" ou todos.
 * No endereço vira `tipo={id}` ou `tipo=sem`; na API, `expenseTypeId` ou `withoutExpenseType=true`.
 */
export type ExpenseTypeFilter = number | 'none' | null

export const WITHOUT_TYPE_PARAM = 'sem'

export function parseExpenseTypeParam(value: string | null): ExpenseTypeFilter {
  if (value === WITHOUT_TYPE_PARAM) return 'none'
  if (!value || !/^\d+$/.test(value)) return null
  const id = Number(value)
  return id > 0 ? id : null
}

export const expenseTypeParam = (filter: ExpenseTypeFilter) =>
  filter === null ? null : filter === 'none' ? WITHOUT_TYPE_PARAM : String(filter)

/** Parâmetros de consulta da API (lista de despesas e visão do mês). */
export const expenseTypeQuery = (filter: ExpenseTypeFilter) => ({
  expenseTypeId: typeof filter === 'number' ? filter : null,
  withoutExpenseType: filter === 'none' ? 'true' : null,
})
