import { Plus } from 'lucide-react'
import { useState } from 'react'

import { PageHeader } from '@/components/shared/page-header'
import { Button } from '@/components/ui/button'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { RecurrenceDetailDialog } from '@/features/recurrences/components/recurrence-detail-dialog'
import { ValueDialog, type ValueDialogTarget } from '@/features/recurrences/components/settle-dialogs'
import { useDocumentTitle } from '@/lib/use-document-title'
import { useSortUrl } from '@/lib/use-sort-url'

import { AllExpensesView } from '../components/all-expenses-view'
import { ExpenseDetailDialog } from '../components/expense-detail-dialog'
import { ExpenseFormDialog, type ExpenseFormMode } from '../components/expense-form-dialog'
import { MonthView } from '../components/month-view'
import { useValidCategoryId, useValidExpenseType } from '../hooks'
import { useExpensesUrl, type ExpensesTab } from '../use-expenses-url'

/**
 * Despesas (/despesas): abas Mês e Todas, detalhe e formulários (clarify Q2). As contas fixas são
 * despesas como as outras: aparecem no mês e em "Todas", e abrem o detalhe delas (`recorrencia`).
 */
export function ExpensesPage() {
  useDocumentTitle('Despesas')
  const url = useExpensesUrl()
  const { sortOrder, setSortOrder } = useSortUrl()
  const categoryId = useValidCategoryId(url.categoryId)
  const expenseType = useValidExpenseType(url.expenseType)
  const [form, setForm] = useState<ExpenseFormMode | null>(null)
  const [valueDialog, setValueDialog] = useState<ValueDialogTarget | null>(null)

  const openCreate = () => setForm({ kind: 'create', viewMonth: url.tab === 'mes' ? url.month : null })

  return (
    <div className="space-y-6">
      <PageHeader
        title="Despesas"
        description="Contas, compras, parcelas e contas fixas da família."
        actions={
          <Button onClick={openCreate}>
            <Plus aria-hidden />
            Nova despesa
          </Button>
        }
      />

      <Tabs value={url.tab} onValueChange={(value) => url.setTab(value as ExpensesTab)}>
        <TabsList>
          <TabsTrigger value="mes">Mês</TabsTrigger>
          <TabsTrigger value="todas">Todas</TabsTrigger>
        </TabsList>
        <TabsContent value="mes" className="pt-2">
          <MonthView
            month={url.month}
            categoryId={categoryId}
            onMonthChange={url.setMonth}
            onCategoryChange={url.setCategoryId}
            expenseType={expenseType}
            onExpenseTypeChange={url.setExpenseType}
            payment={url.payment}
            onPaymentChange={url.setPayment}
            sortOrder={sortOrder}
            onSortOrderChange={setSortOrder}
            onOpenExpense={url.openExpense}
            onOpenRecurrence={url.openRecurrence}
            onOpenDialog={setValueDialog}
            onCreate={openCreate}
          />
        </TabsContent>
        <TabsContent value="todas" className="pt-2">
          <AllExpensesView
            categoryId={categoryId}
            onCategoryChange={url.setCategoryId}
            expenseType={expenseType}
            onExpenseTypeChange={url.setExpenseType}
            payment={url.payment}
            onPaymentChange={url.setPayment}
            sortOrder={sortOrder}
            onSortOrderChange={setSortOrder}
            onOpenExpense={url.openExpense}
            onOpenRecurrence={url.openRecurrence}
            onCreate={openCreate}
          />
        </TabsContent>
      </Tabs>

      <ExpenseFormDialog mode={form} onClose={() => setForm(null)} />
      <ExpenseDetailDialog expenseId={url.expenseId} onClose={url.closeExpense} />
      <RecurrenceDetailDialog recurrenceId={url.recurrenceId} viewMonth={url.month} onClose={url.closeRecurrence} />
      <ValueDialog target={valueDialog} onClose={() => setValueDialog(null)} />
    </div>
  )
}
