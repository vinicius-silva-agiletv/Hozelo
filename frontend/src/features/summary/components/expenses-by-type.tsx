import { formatCurrency } from '@/lib/format'
import type { ExpenseTypeTotal } from '@/types/api'

/** "Gastos por tipo": total do mês por tipo de despesa (despesas + contas fixas), com grupo "Sem tipo". */
export function ExpensesByType({ items }: { items: ExpenseTypeTotal[] }) {
  if (items.length === 0) return null

  return (
    <section aria-labelledby="expenses-by-type-title" className="space-y-2 rounded-lg border p-4">
      <h2 id="expenses-by-type-title" className="text-sm font-medium text-muted-foreground">
        Gastos por tipo
      </h2>
      <ul className="space-y-1">
        {items.map((item) => (
          <li key={item.expenseType?.id ?? 'none'} className="flex items-center justify-between text-sm">
            <span className={item.expenseType ? '' : 'text-muted-foreground'}>
              {item.expenseType?.name ?? 'Sem tipo'}
            </span>
            <span className="font-medium tabular-nums">{formatCurrency(item.total)}</span>
          </li>
        ))}
      </ul>
    </section>
  )
}
