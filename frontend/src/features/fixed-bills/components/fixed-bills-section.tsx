import { Badge } from '@/components/ui/badge'
import { useRecurrences } from '@/features/recurrences/hooks'
import { formatCurrency } from '@/lib/format'
import { formatMonth } from '@/lib/month'
import { sortByAmount, type SortOrder } from '@/lib/sort-order'
import type { ResponseShortRecurrence } from '@/types/api'

interface FixedBillsSectionProps {
  categoryId: number | null
  /** Filtro por tipo de despesa: um tipo, "sem tipo" ('none') ou todos (null). */
  expenseType: number | 'none' | null
  /** Ordem da lista (feature 014): a da API ou pelo valor por mês. */
  sortOrder?: SortOrder
  onOpen: (id: number) => void
}

const matches = (recurrence: ResponseShortRecurrence, categoryId: number | null, expenseType: number | 'none' | null) =>
  (categoryId === null || recurrence.category.id === categoryId) &&
  (expenseType === null || (expenseType === 'none' ? !recurrence.expenseType : recurrence.expenseType?.id === expenseType))

/** Contas fixas na visão "Todas" de Despesas: em vigor e encerradas, com o valor por mês; tocar abre o detalhe. */
export function FixedBillsSection({ categoryId, expenseType, sortOrder = 'date', onOpen }: FixedBillsSectionProps) {
  const recurrences = useRecurrences('Expense')
  const items = sortByAmount(
    (recurrences.data ?? []).filter((r) => matches(r, categoryId, expenseType)),
    sortOrder,
    (r) => r.currentAmount,
  )
  if (items.length === 0) return null

  return (
    <section aria-labelledby="fixed-bills-title" className="space-y-2">
      <h2 id="fixed-bills-title" className="text-sm font-medium text-muted-foreground">
        Contas fixas
      </h2>
      <ul aria-label="Contas fixas" className="grid gap-2 md:grid-cols-2">
        {items.map((recurrence) => {
          const ended = recurrence.endMonth !== null && !recurrence.isActive
          return (
            <li key={recurrence.id}>
              <button
                type="button"
                onClick={() => onOpen(recurrence.id)}
                aria-label={`Abrir ${recurrence.name}`}
                className="flex w-full flex-col gap-2 rounded-xl border px-4 py-3 text-left outline-none hover:bg-muted/40 focus-visible:ring-3 focus-visible:ring-ring/50"
              >
                <span className="flex items-start justify-between gap-2">
                  <span className="min-w-0">
                    <span className="block truncate font-medium">{recurrence.name}</span>
                    <span className="text-xs text-muted-foreground">{recurrence.category.name}</span>
                  </span>
                  <span className="shrink-0 font-medium tabular-nums">{`${formatCurrency(recurrence.currentAmount)}/mês`}</span>
                </span>
                <span className="flex flex-wrap items-center gap-x-4 gap-y-1 text-sm">
                  <span>{`Fixa · todo dia ${recurrence.dayOfMonth}`}</span>
                  {ended && <Badge variant="outline">{`encerrada em ${formatMonth(recurrence.endMonth!)}`}</Badge>}
                </span>
              </button>
            </li>
          )
        })}
      </ul>
    </section>
  )
}
