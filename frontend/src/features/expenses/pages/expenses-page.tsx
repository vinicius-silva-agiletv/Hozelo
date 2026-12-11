import { Plus } from 'lucide-react'
import { useState } from 'react'

import { PageHeader } from '@/components/shared/page-header'
import { Button } from '@/components/ui/button'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { FixedBillsView } from '@/features/fixed-bills/components/fixed-bills-view'
import { useDocumentTitle } from '@/lib/use-document-title'

import { AllExpensesView } from '../components/all-expenses-view'
import { ExpenseDetailDialog } from '../components/expense-detail-dialog'
import { ExpenseFormDialog, type ExpenseFormMode } from '../components/expense-form-dialog'
import { MonthView } from '../components/month-view'
import { useValidCategoryId, useValidExpenseType } from '../hooks'
import { useExpensesUrl, type ExpensesTab } from '../use-expenses-url'

/** Despesas (/despesas): abas Mês, Todas e Contas fixas, detalhe e formulários (clarify Q2). */
export function ExpensesPage() {
  const url = useExpensesUrl()
  const isFixedBills = url.tab === 'contas-fixas'
  useDocumentTitle(isFixedBills ? 'Contas fixas' : 'Despesas')
  const categoryId = useValidCategoryId(url.categoryId)
  const expenseType = useValidExpenseType(url.expenseType)
  const [form, setForm] = useState<ExpenseFormMode | null>(null)
  const [creatingFixedBill, setCreatingFixedBill] = useState(false)

  const openCreate = () => setForm({ kind: 'create', viewMonth: url.tab === 'mes' ? url.month : null })

  return (
    <div className="space-y-6">
      <PageHeader
        title="Despesas"
        description={isFixedBills ? 'Internet, luz, água e outras contas mensais.' : 'Contas, compras e parcelas da família.'}
        actions={
          isFixedBills ? (
            <Button onClick={() => setCreatingFixedBill(true)}>
              <Plus aria-hidden />
              Nova conta fixa
            </Button>
          ) : (
            <Button onClick={openCreate}>
              <Plus aria-hidden />
              Nova despesa
            </Button>
          )
        }
      />

      <Tabs value={url.tab} onValueChange={(value) => url.setTab(value as ExpensesTab)}>
        <TabsList>
          <TabsTrigger value="mes">Mês</TabsTrigger>
          <TabsTrigger value="todas">Todas</TabsTrigger>
          <TabsTrigger value="contas-fixas">Contas fixas</TabsTrigger>
        </TabsList>
        <TabsContent value="mes" className="pt-2">
          <MonthView
            month={url.month}
            categoryId={categoryId}
            onMonthChange={url.setMonth}
            onCategoryChange={url.setCategoryId}
            expenseType={expenseType}
            onExpenseTypeChange={url.setExpenseType}
            onOpenExpense={url.openExpense}
            onCreate={openCreate}
          />
        </TabsContent>
        <TabsContent value="todas" className="pt-2">
          <AllExpensesView
            categoryId={categoryId}
            onCategoryChange={url.setCategoryId}
            expenseType={expenseType}
            onExpenseTypeChange={url.setExpenseType}
            onOpenExpense={url.openExpense}
            onCreate={openCreate}
          />
        </TabsContent>
        <TabsContent value="contas-fixas" className="pt-2">
          <FixedBillsView creating={creatingFixedBill} onCreatingChange={setCreatingFixedBill} />
        </TabsContent>
      </Tabs>

      <ExpenseFormDialog mode={form} onClose={() => setForm(null)} />
      <ExpenseDetailDialog expenseId={url.expenseId} onClose={url.closeExpense} />
    </div>
  )
}
