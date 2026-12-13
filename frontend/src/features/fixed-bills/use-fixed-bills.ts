import { useRecurrences } from '@/features/recurrences/hooks'
import { sortByAmount, type SortOrder } from '@/lib/sort-order'
import type { ResponseShortRecurrence } from '@/types/api'

const matches = (recurrence: ResponseShortRecurrence, categoryId: number | null, expenseType: number | 'none' | null) =>
  (categoryId === null || recurrence.category.id === categoryId) &&
  (expenseType === null || (expenseType === 'none' ? !recurrence.expenseType : recurrence.expenseType?.id === expenseType))

/**
 * Contas fixas da visão "Todas", com os filtros de categoria e tipo (um tipo, "sem tipo" ou todos) e
 * a ordem da lista (feature 014): a da API ou pelo valor por mês.
 */
export function useFixedBills(categoryId: number | null, expenseType: number | 'none' | null, sortOrder: SortOrder = 'date') {
  const recurrences = useRecurrences('Expense')
  const items = sortByAmount(
    (recurrences.data ?? []).filter((r) => matches(r, categoryId, expenseType)),
    sortOrder,
    (r) => r.currentAmount,
  )
  return { items, isPending: recurrences.isPending }
}

