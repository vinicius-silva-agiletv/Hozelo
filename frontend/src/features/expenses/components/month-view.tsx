import { Receipt } from 'lucide-react'

import { ApiErrorAlert } from '@/components/shared/api-error-alert'
import { EmptyState } from '@/components/shared/empty-state'
import { MonthPicker } from '@/components/shared/month-picker'
import { SortSelect } from '@/components/shared/sort-select'
import { Button } from '@/components/ui/button'
import { Skeleton } from '@/components/ui/skeleton'
import { errorMessages } from '@/lib/api'
import { formatCurrency } from '@/lib/format'
import { formatMonth } from '@/lib/month'
import { sortByAmount, type SortOrder } from '@/lib/sort-order'
import type { ResponseMonthlyFixedBill, ResponseMonthlyInstallment, ResponseMonthlyInstallments } from '@/types/api'

import type { ExpenseTypeFilter } from '../expense-type-filter'
import { matchesExpense, matchesFixedBill, recordsLabel, type PaymentFilter } from '../payment-filter'
import { useMonthlyInstallments } from '../hooks'
import { CategoryFilter } from '@/components/shared/category-filter'
import { FixedBillRow } from '@/features/fixed-bills/components/fixed-bill-row'
import type { ValueDialogTarget } from '@/features/recurrences/components/settle-dialogs'
import { ExpenseTypeFilterSelect } from './expense-type-filter'
import { InstallmentRow } from './installment-row'
import { PaymentFilterSelect } from './payment-filter-select'

interface MonthViewProps {
  month: string
  categoryId: number | null
  onMonthChange: (month: string) => void
  onCategoryChange: (categoryId: number | null) => void
  expenseType: ExpenseTypeFilter
  onExpenseTypeChange: (value: ExpenseTypeFilter) => void
  payment: PaymentFilter
  onPaymentChange: (value: PaymentFilter) => void
  sortOrder: SortOrder
  onSortOrderChange: (value: SortOrder) => void
  onOpenExpense: (id: number) => void
  onOpenRecurrence: (id: number) => void
  onOpenDialog: (target: ValueDialogTarget) => void
  onCreate: () => void
}

/** Visão do mês (US1): parcelas e contas fixas do mês, por data ou valor (feature 014), e total da API (sem marcação de pago). */
export function MonthView({
  month,
  categoryId,
  onMonthChange,
  onCategoryChange,
  expenseType,
  onExpenseTypeChange,
  payment,
  onPaymentChange,
  sortOrder,
  onSortOrderChange,
  onOpenExpense,
  onOpenRecurrence,
  onOpenDialog,
  onCreate,
}: MonthViewProps) {
  const installments = useMonthlyInstallments(month, categoryId, expenseType)

  let content
  if (installments.isPending) {
    content = (
      <div className="space-y-2" aria-busy="true" aria-label="Carregando parcelas">
        {[0, 1, 2].map((i) => <Skeleton key={i} className="h-14 w-full" />)}
      </div>
    )
  } else if (installments.isError) {
    content = (
      <ApiErrorAlert messages={errorMessages(installments.error)}>
        <Button variant="outline" size="sm" onClick={() => installments.refetch()}>Tentar novamente</Button>
      </ApiErrorAlert>
    )
  } else {
    const data = installments.data
    const filtered = monthRows(data).filter((row) =>
      row.kind === 'installment' ? matchesExpense(payment, row.item.installmentsCount) : matchesFixedBill(payment),
    )
    // Com o filtro de pagamento (feito aqui), o total soma só o que aparece, com a regra da API.
    const total = payment === null ? data.totalAmount : filtered.reduce((sum, row) => sum + rowTotal(row), 0)
    const rows = sortByAmount(filtered, sortOrder, (row) => (row.kind === 'installment' ? row.item.amount : row.bill.amount))
    content = (
      <div className="space-y-4">
        <dl aria-label="Totais do mês">
          <div className="rounded-xl border px-3 py-2">
            <dt className="text-xs text-muted-foreground">Total do mês</dt>
            <dd className="font-heading text-lg font-semibold tabular-nums">{formatCurrency(total)}</dd>
          </div>
        </dl>

        {rows.length === 0 ? (
          <EmptyState
            icon={Receipt}
            title="Nenhuma despesa neste mês"
            description={categoryId || expenseType !== null || payment !== null ? 'Nada com os filtros escolhidos no mês.' : 'Cadastre as contas e compras da família.'}
            action={<Button onClick={onCreate}>Nova despesa</Button>}
          />
        ) : (
          <ul aria-label={`Despesas de ${formatMonth(month)}`} className="divide-y rounded-xl border">
            {rows.map((row) =>
              row.kind === 'installment' ? (
                <InstallmentRow
                  key={`expense-${row.item.expenseId}-${row.item.number}`}
                  item={row.item}
                  onOpen={() => onOpenExpense(row.item.expenseId)}
                />
              ) : (
                <FixedBillRow
                  key={`fixed-${row.bill.recurrenceId}`}
                  bill={row.bill}
                  month={month}
                  onOpen={() => onOpenRecurrence(row.bill.recurrenceId)}
                  onOpenDialog={onOpenDialog}
                />
              ),
            )}
          </ul>
        )}
        {rows.length > 0 && <p className="text-center text-sm text-muted-foreground">{recordsLabel(rows.length)}</p>}
      </div>
    )
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <MonthPicker value={month} onChange={onMonthChange} />
        <div className="flex flex-wrap items-center gap-3">
          <CategoryFilter id="month-category" value={categoryId} onChange={onCategoryChange} />
          <ExpenseTypeFilterSelect id="month-expense-type" value={expenseType} onChange={onExpenseTypeChange} />
          <PaymentFilterSelect id="month-payment" value={payment} onChange={onPaymentChange} />
          <SortSelect id="month-sort" value={sortOrder} onChange={onSortOrderChange} />
        </div>
      </div>
      {content}
    </div>
  )
}

type MonthRow =
  | { kind: 'installment'; date: string; name: string; item: ResponseMonthlyInstallment }
  | { kind: 'fixed'; date: string; name: string; bill: ResponseMonthlyFixedBill }

/** Parcelas e contas fixas numa lista só, por data e nome (a parcela antecipada fica na data do pagamento). */
function monthRows(data: ResponseMonthlyInstallments): MonthRow[] {
  const rows: MonthRow[] = [
    ...data.installments.map((item): MonthRow => ({
      kind: 'installment',
      date: item.paidInAdvance && item.paidOn ? item.paidOn : item.dueDate,
      name: item.expenseName,
      item,
    })),
    ...(data.fixedBills ?? []).map((bill): MonthRow => ({ kind: 'fixed', date: bill.dueDate, name: bill.name, bill })),
  ]
  return rows.sort((a, b) => a.date.localeCompare(b.date) || a.name.localeCompare(b.name))
}

/** Valor da linha no total do mês, como na API: parcela paga pelo valor pago; conta fixa pulada não soma. */
function rowTotal(row: MonthRow) {
  if (row.kind === 'installment') return row.item.isPaid ? (row.item.paidAmount ?? row.item.amount) : row.item.amount
  return row.bill.isSkipped ? 0 : row.bill.amount
}
