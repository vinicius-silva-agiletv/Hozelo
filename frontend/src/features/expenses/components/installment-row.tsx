import { Badge } from '@/components/ui/badge'
import { formatCurrency, formatDate } from '@/lib/format'
import type { ResponseMonthlyInstallment } from '@/types/api'

interface InstallmentRowProps {
  item: ResponseMonthlyInstallment
  onOpen: () => void
}

/** Parcela na visão do mês: dados e marcas; tocar abre o detalhe da despesa. */
export function InstallmentRow({ item, onOpen }: InstallmentRowProps) {
  const date = item.paidInAdvance && item.paidOn ? item.paidOn : item.dueDate
  // Com valor pago registrado (ex.: amortizada com desconto) mostra o pago; senão, o da parcela.
  const shownAmount = item.isPaid && item.paidAmount !== null ? item.paidAmount : item.amount

  return (
    <li className="flex items-center gap-3 px-3 py-2">
      <button
        type="button"
        onClick={onOpen}
        className="flex min-w-0 flex-1 items-center gap-3 rounded-md py-1 text-left outline-none focus-visible:ring-3 focus-visible:ring-ring/50"
        aria-label={`Abrir ${item.expenseName}`}
      >
        <span className="w-11 shrink-0 text-sm text-muted-foreground tabular-nums">{formatDate(date).slice(0, 5)}</span>
        <span className="min-w-0 flex-1">
          <span className="block truncate font-medium">{item.expenseName}</span>
          <span className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-muted-foreground">
            <span>{item.category.name}</span>
            {item.installmentsCount > 1 && <span>{`${item.number}/${item.installmentsCount}`}</span>}
            {item.paidInAdvance && <Badge variant="secondary">antecipada</Badge>}
            {item.prepaid && <Badge variant="outline">amortizada</Badge>}
          </span>
        </span>
        <span className="shrink-0 font-medium tabular-nums">{formatCurrency(shownAmount)}</span>
      </button>
    </li>
  )
}
