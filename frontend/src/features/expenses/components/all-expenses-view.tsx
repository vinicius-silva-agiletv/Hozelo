import { ListChecks } from 'lucide-react'

import { ApiErrorAlert } from '@/components/shared/api-error-alert'
import { EmptyState } from '@/components/shared/empty-state'
import { SortSelect } from '@/components/shared/sort-select'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Skeleton } from '@/components/ui/skeleton'
import { errorMessages } from '@/lib/api'
import { formatCurrency, formatDate } from '@/lib/format'
import { sortByAmount, type SortOrder } from '@/lib/sort-order'

import type { ExpenseTypeFilter } from '../expense-type-filter'
import { matchesExpense, matchesFixedBill, recordsLabel, type PaymentFilter } from '../payment-filter'
import { useExpenses } from '../hooks'
import { personText } from '../labels'
import { ExpenseTypeFilterSelect } from './expense-type-filter'
import { PaymentFilterSelect } from './payment-filter-select'
import { CategoryFilter } from '@/components/shared/category-filter'
import { FixedBillsSection } from '@/features/fixed-bills/components/fixed-bills-section'
import { useFixedBills } from '@/features/fixed-bills/use-fixed-bills'

interface AllExpensesViewProps {
  categoryId: number | null
  onCategoryChange: (categoryId: number | null) => void
  expenseType: ExpenseTypeFilter
  onExpenseTypeChange: (value: ExpenseTypeFilter) => void
  payment: PaymentFilter
  onPaymentChange: (value: PaymentFilter) => void
  sortOrder: SortOrder
  onSortOrderChange: (value: SortOrder) => void
  onOpenExpense: (id: number) => void
  onOpenRecurrence: (id: number) => void
  onCreate: () => void
}

/** Visão "Todas" (US4): despesas com valor, parcelas e período, e as contas fixas. */
export function AllExpensesView({
  categoryId,
  onCategoryChange,
  expenseType,
  onExpenseTypeChange,
  payment,
  onPaymentChange,
  sortOrder,
  onSortOrderChange,
  onOpenExpense,
  onOpenRecurrence,
  onCreate,
}: AllExpensesViewProps) {
  const expenses = useExpenses(categoryId, expenseType)
  const showFixedBills = matchesFixedBill(payment)
  const fixedBills = useFixedBills(categoryId, expenseType, sortOrder)
  const fixedCount = showFixedBills ? fixedBills.items.length : 0
  const expenseCount =
    expenses.data && payment !== 'fixo'
      ? expenses.data.expenses.filter((expense) => matchesExpense(payment, expense.installmentsCount)).length
      : 0

  let content
  if (expenses.isPending) {
    content = (
      <div className="space-y-2" aria-busy="true" aria-label="Carregando despesas">
        {[0, 1, 2].map((i) => <Skeleton key={i} className="h-20 w-full" />)}
      </div>
    )
  } else if (expenses.isError) {
    content = (
      <ApiErrorAlert messages={errorMessages(expenses.error)}>
        <Button variant="outline" size="sm" onClick={() => expenses.refetch()}>Tentar novamente</Button>
      </ApiErrorAlert>
    )
  } else {
    const data = expenses.data
    // "Conta fixa" mostra só a seção de contas fixas; à vista e parcelado filtram aqui as despesas.
    const filtered = payment === 'fixo' ? [] : data.expenses.filter((expense) => matchesExpense(payment, expense.installmentsCount))
    const totals =
      payment === null
        ? { total: data.totalPaidAmount + data.totalRemainingAmount, discount: data.totalDiscountAmount }
        : filtered.reduce(
            (sum, expense) => ({
              total: sum.total + expense.paidAmount + expense.remainingAmount,
              discount: sum.discount + expense.discountAmount,
            }),
            { total: 0, discount: 0 },
          )
    const list = sortByAmount(filtered, sortOrder, (expense) => expense.paidAmount + expense.remainingAmount)
    content = (
      <div className="space-y-4">
        {payment !== 'fixo' && (
          <dl className="grid grid-cols-2 gap-2 sm:grid-cols-3" aria-label="Totais das despesas">
            <div className="rounded-xl border px-2 py-2 sm:px-3">
              <dt className="text-xs text-muted-foreground">Total</dt>
              <dd className="font-heading text-sm font-semibold tabular-nums break-words sm:text-lg">
                {formatCurrency(totals.total)}
              </dd>
            </div>
            {totals.discount > 0 && (
              <div className="rounded-xl border px-2 py-2 sm:px-3">
                <dt className="text-xs text-muted-foreground">Desconto obtido</dt>
                <dd className="font-heading text-sm font-semibold tabular-nums break-words sm:text-lg">{formatCurrency(totals.discount)}</dd>
              </div>
            )}
          </dl>
        )}

        {payment === 'fixo' ? null : filtered.length === 0 ? (
          <EmptyState
            icon={ListChecks}
            title="Nenhuma despesa encontrada"
            description={categoryId || expenseType !== null || payment !== null ? 'Nada com os filtros escolhidos.' : 'Cadastre as contas e compras da família.'}
            action={<Button onClick={onCreate}>Nova despesa</Button>}
          />
        ) : (
          <ul aria-label="Despesas" className="grid gap-2 md:grid-cols-2">
            {list.map((expense) => (
              <li key={expense.id}>
                <button
                  type="button"
                  onClick={() => onOpenExpense(expense.id)}
                  className="flex w-full flex-col gap-2 rounded-xl border px-4 py-3 text-left outline-none hover:bg-muted/40 focus-visible:ring-3 focus-visible:ring-ring/50"
                  aria-label={`Abrir ${expense.name}`}
                >
                  <span className="flex items-start justify-between gap-2">
                    <span className="min-w-0">
                      <span className="block truncate font-medium">{expense.name}</span>
                      <span className="text-xs text-muted-foreground">{expense.category.name}</span>
                    </span>
                    <span className="shrink-0 font-medium tabular-nums">{formatCurrency(expense.paidAmount + expense.remainingAmount)}</span>
                  </span>
                  <span className="flex flex-wrap items-center gap-x-4 gap-y-1 text-sm">
                    <span>
                      {expense.installmentsCount > 1
                        ? `${expense.installmentsCount}x de ${formatCurrency(expense.installmentAmount)}`
                        : 'À vista'}
                    </span>
                    {expense.discountAmount > 0 && <Badge variant="outline">amortizada</Badge>}
                  </span>
                  <span className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-muted-foreground">
                    <span>
                      {expense.installmentsCount > 1
                        ? `${formatDate(expense.firstDueDate)} a ${formatDate(expense.lastDueDate)}`
                        : `Vencimento ${formatDate(expense.firstDueDate)}`}
                    </span>
                    {personText(expense) && <span>{personText(expense)}</span>}
                  </span>
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>
    )
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-3">
        <CategoryFilter id="all-category" value={categoryId} onChange={onCategoryChange} />
        <ExpenseTypeFilterSelect id="all-expense-type" value={expenseType} onChange={onExpenseTypeChange} />
        <PaymentFilterSelect id="all-payment" value={payment} onChange={onPaymentChange} />
        <SortSelect id="all-sort" value={sortOrder} onChange={onSortOrderChange} />
      </div>
      {content}
      {showFixedBills && <FixedBillsSection items={fixedBills.items} onOpen={onOpenRecurrence} />}
      {payment === 'fixo' && fixedCount === 0 && !fixedBills.isPending && (
        <EmptyState
          icon={ListChecks}
          title="Nenhuma conta fixa encontrada"
          description="Cadastre em Nova despesa, com o pagamento Fixo."
          action={<Button onClick={onCreate}>Nova despesa</Button>}
        />
      )}
      {(expenses.isSuccess || payment === 'fixo') && expenseCount + fixedCount > 0 && (
        <p className="text-center text-sm text-muted-foreground">{recordsLabel(expenseCount + fixedCount)}</p>
      )}
    </div>
  )
}
