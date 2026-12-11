import { useState } from 'react'

import { MonthPicker } from '@/components/shared/month-picker'
import { RecurrenceDetailDialog } from '@/features/recurrences/components/recurrence-detail-dialog'
import { RecurrenceFormDialog } from '@/features/recurrences/components/recurrence-form-dialog'
import { ValueDialog, type ValueDialogTarget } from '@/features/recurrences/components/settle-dialogs'
import { useMonthUrl } from '@/lib/use-month-url'

import { FixedBillMonthList } from './fixed-bill-month-list'

interface FixedBillsViewProps {
  /** Formulário de nova conta fixa aberto (o botão fica no cabeçalho da tela de Despesas). */
  creating: boolean
  onCreatingChange: (creating: boolean) => void
}

/**
 * Contas fixas (aba da tela de Despesas, `/despesas?aba=contas-fixas`): despesas que se repetem
 * todo mês (US4, US5, US7). Mês e conta aberta (`recorrencia`) ficam no endereço.
 */
export function FixedBillsView({ creating, onCreatingChange }: FixedBillsViewProps) {
  const url = useMonthUrl()
  const [valueDialog, setValueDialog] = useState<ValueDialogTarget | null>(null)

  return (
    <div className="space-y-6">
      <MonthPicker value={url.month} onChange={url.setMonth} />
      <FixedBillMonthList
        month={url.month}
        onOpenRecurrence={(id) => url.open('recorrencia', id)}
        onOpenDialog={setValueDialog}
        onCreate={() => onCreatingChange(true)}
      />
      <RecurrenceFormDialog
        mode={creating ? { kind: 'create', entryKind: 'Expense', viewMonth: url.month } : null}
        onClose={() => onCreatingChange(false)}
      />
      <ValueDialog target={valueDialog} onClose={() => setValueDialog(null)} />
      <RecurrenceDetailDialog recurrenceId={url.opened('recorrencia')} viewMonth={url.month} onClose={() => url.close('recorrencia')} />
    </div>
  )
}
