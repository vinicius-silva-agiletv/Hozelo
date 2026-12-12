import { Badge } from '@/components/ui/badge'
import { OccurrenceMenu } from '@/features/recurrences/components/occurrence-controls'
import type { ValueDialogTarget } from '@/features/recurrences/components/settle-dialogs'
import type { Occurrence } from '@/features/recurrences/occurrence'
import { formatCurrency, formatDate } from '@/lib/format'
import { cn } from '@/lib/utils'
import type { ResponseMonthlyFixedBill } from '@/types/api'

interface FixedBillRowProps {
  bill: ResponseMonthlyFixedBill
  month: string
  onOpen: () => void
  onOpenDialog: (target: ValueDialogTarget) => void
}

const occurrenceOf = (bill: ResponseMonthlyFixedBill): Occurrence => ({
  status: bill.isSkipped ? 'skipped' : 'open',
  amount: bill.amount,
  normal: bill.normalAmount,
  adjusted: bill.isAdjusted,
  settledAmount: null,
  settledOn: null,
  date: bill.dueDate,
})

/** Conta fixa na visão do mês de Despesas: marca "fixa", ajustada/pulada e o menu de ajustar/pular o mês. */
export function FixedBillRow({ bill, month, onOpen, onOpenDialog }: FixedBillRowProps) {
  return (
    <li className="flex items-center gap-3 py-2 pr-1 pl-3">
      <button
        type="button"
        onClick={onOpen}
        aria-label={`Abrir ${bill.name}`}
        className="flex min-w-0 flex-1 items-center gap-3 rounded-md py-1 text-left outline-none focus-visible:ring-3 focus-visible:ring-ring/50"
      >
        <span className="w-11 shrink-0 text-sm text-muted-foreground tabular-nums">{formatDate(bill.dueDate).slice(0, 5)}</span>
        <span className="min-w-0 flex-1">
          <span className={cn('block truncate font-medium', bill.isSkipped && 'text-muted-foreground')}>{bill.name}</span>
          <span className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-muted-foreground">
            <span>{bill.category.name}</span>
            <Badge variant="outline">fixa</Badge>
            {bill.isSkipped && <Badge variant="outline">pulada</Badge>}
            {bill.isAdjusted && <Badge variant="secondary">{`ajustado (normal ${formatCurrency(bill.normalAmount)})`}</Badge>}
            {bill.person && <span>{`${bill.person.name} · ${bill.personPercent ?? 100}%`}</span>}
          </span>
        </span>
        <span className={cn('shrink-0 font-medium tabular-nums', bill.isSkipped && 'text-muted-foreground line-through')}>
          {formatCurrency(bill.amount)}
        </span>
      </button>
      <OccurrenceMenu recurrenceId={bill.recurrenceId} name={bill.name} month={month} occurrence={occurrenceOf(bill)} onOpenDialog={onOpenDialog} />
    </li>
  )
}
