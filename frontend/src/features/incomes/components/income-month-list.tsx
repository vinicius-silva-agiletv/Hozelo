import { HandCoins } from 'lucide-react'
import { useNavigate } from 'react-router'

import { ApiErrorAlert } from '@/components/shared/api-error-alert'
import { EmptyState } from '@/components/shared/empty-state'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Skeleton } from '@/components/ui/skeleton'
import { OccurrenceMenu } from '@/features/recurrences/components/occurrence-controls'
import type { ValueDialogTarget } from '@/features/recurrences/components/settle-dialogs'
import { useRecurrenceDetails } from '@/features/recurrences/hooks'
import { occurrenceOf } from '@/features/recurrences/occurrence'
import { useMonthlySummary } from '@/features/summary/hooks'
import { errorMessages } from '@/lib/api'
import { formatCurrency, formatDate } from '@/lib/format'
import { formatMonth } from '@/lib/month'
import { sortByAmount, type SortOrder } from '@/lib/sort-order'
import type { ResponseLedgerItem } from '@/types/api'

interface IncomeMonthListProps {
  month: string
  categoryId: number | null
  sortOrder?: SortOrder
  onOpenIncome: (id: number) => void
  onOpenRecurrence: (id: number) => void
  onOpenDialog: (target: ValueDialogTarget) => void
  onCreate: () => void
}

/** Receitas do mês (US1, FR-001): avulsas, ocorrências e reembolsos, com os totais da API; por data ou valor (feature 014). */
export function IncomeMonthList({ month, categoryId, sortOrder = 'date', onOpenIncome, onOpenRecurrence, onOpenDialog, onCreate }: IncomeMonthListProps) {
  const summary = useMonthlySummary(month, categoryId)
  const recurrenceIds = [...new Set(summary.data?.incomes.filter((i) => i.source === 'Recurrence').map((i) => i.sourceId) ?? [])]
  const details = useRecurrenceDetails(recurrenceIds)

  if (summary.isPending) {
    return (
      <div className="space-y-2" aria-busy="true" aria-label="Carregando receitas">
        {[0, 1, 2].map((i) => <Skeleton key={i} className="h-14 w-full" />)}
      </div>
    )
  }
  if (summary.isError) {
    return (
      <ApiErrorAlert messages={errorMessages(summary.error)}>
        <Button variant="outline" size="sm" onClick={() => summary.refetch()}>Tentar novamente</Button>
      </ApiErrorAlert>
    )
  }

  const { incomes, forecast } = summary.data

  return (
    <div className="space-y-4">
      <dl aria-label="Totais do mês">
        <div className="rounded-xl border px-3 py-2">
          <dt className="text-xs text-muted-foreground">Total do mês</dt>
          <dd className="font-heading text-lg font-semibold tabular-nums">{formatCurrency(forecast.incomes)}</dd>
        </div>
      </dl>

      {incomes.length === 0 ? (
        <EmptyState
          icon={HandCoins}
          title="Nenhuma receita neste mês"
          description={categoryId ? 'Nada nesta categoria no mês escolhido.' : 'Cadastre o salário e as outras entradas da família.'}
          action={<Button onClick={onCreate}>Nova receita</Button>}
        />
      ) : (
        <ul aria-label={`Receitas de ${formatMonth(month)}`} className="divide-y rounded-xl border">
          {sortByAmount(incomes, sortOrder, shownValue).map((item) => (
            <li key={`${item.source}-${item.sourceId}`} className="flex items-center gap-3 py-2 pr-1 pl-3">
              {item.source === 'Income' && <IncomeRow item={item} onOpen={() => onOpenIncome(item.sourceId)} />}
              {item.source === 'Recurrence' && (
                <RecurrenceRow
                  item={item}
                  month={month}
                  occurrence={occurrenceOf(details.byId.get(item.sourceId), item, month)!}
                  onOpen={() => onOpenRecurrence(item.sourceId)}
                  onOpenDialog={onOpenDialog}
                />
              )}
              {item.source === 'Reimbursement' && <ReimbursementRow item={item} />}
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}

/** Valor em destaque na linha: o recebido quando quitado, senão o previsto. */
const shownValue = (item: ResponseLedgerItem) => (item.isSettled && item.settledAmount !== null ? item.settledAmount : item.amount)

function RowBody({ item, onOpen, badge, ariaLabel }: { item: ResponseLedgerItem; onOpen: () => void; badge?: string; ariaLabel: string }) {
  const partial = item.isSettled && item.settledAmount !== null && item.settledAmount < item.amount
  const shown = formatCurrency(shownValue(item))
  return (
    <button
      type="button"
      onClick={onOpen}
      aria-label={ariaLabel}
      className="flex min-w-0 flex-1 items-center gap-3 rounded-md py-1 text-left outline-none focus-visible:ring-3 focus-visible:ring-ring/50"
    >
      <span className="w-11 shrink-0 text-sm text-muted-foreground tabular-nums">{formatDate(item.date).slice(0, 5)}</span>
      <span className="min-w-0 flex-1">
        <span className="block truncate font-medium">{item.name}</span>
        <span className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-muted-foreground">
          {item.category && <span>{item.category.name}</span>}
          {badge && <Badge variant="secondary">{badge}</Badge>}
        </span>
      </span>
      <span className="shrink-0 text-right font-medium tabular-nums">
        {shown}
        {partial && <span className="block text-xs font-normal text-muted-foreground">{`de ${formatCurrency(item.amount)}`}</span>}
      </span>
    </button>
  )
}

function IncomeRow({ item, onOpen }: { item: ResponseLedgerItem; onOpen: () => void }) {
  return (
    <>
      <RowBody item={item} onOpen={onOpen} ariaLabel={`Abrir ${item.name}`} />
      <span className="size-9 shrink-0" aria-hidden />
    </>
  )
}

function RecurrenceRow({
  item,
  month,
  occurrence,
  onOpen,
  onOpenDialog,
}: {
  item: ResponseLedgerItem
  month: string
  occurrence: NonNullable<ReturnType<typeof occurrenceOf>>
  onOpen: () => void
  onOpenDialog: (target: ValueDialogTarget) => void
}) {
  const badge = occurrence.adjusted ? `recorrente · ajustado (normal ${formatCurrency(occurrence.normal)})` : 'recorrente'
  return (
    <>
      <RowBody item={item} onOpen={onOpen} badge={badge} ariaLabel={`Abrir ${item.name}`} />
      <OccurrenceMenu recurrenceId={item.sourceId} name={item.name} month={month} occurrence={occurrence} onOpenDialog={onOpenDialog} />
    </>
  )
}

/** Reembolso de pessoa: só leitura; tocar abre a pessoa no mês do reembolso (clarify Q1 da 008, FR-010 da 009). */
function ReimbursementRow({ item }: { item: ResponseLedgerItem }) {
  const navigate = useNavigate()
  return (
    <>
      <RowBody item={item} onOpen={() => navigate(`/pessoas/${item.sourceId}?mes=${item.month}`)} badge="reembolso" ariaLabel={`Abrir ${item.name} em Pessoas`} />
      <span className="size-9 shrink-0" aria-hidden />
    </>
  )
}
