import { Undo2 } from 'lucide-react'
import { useState } from 'react'
import { toast } from 'sonner'

import { ApiErrorAlert } from '@/components/shared/api-error-alert'
import { ConfirmDialog } from '@/components/shared/confirm-dialog'
import { Button } from '@/components/ui/button'
import { errorMessages } from '@/lib/api'

import { useInstallmentPayment } from '../hooks'

interface UndoAmortizationButtonProps {
  expenseId: number
  number: number
  label: string
}

/** Desfaz a amortização de uma parcela (volta ao valor original), com confirmação. */
export function UndoAmortizationButton({ expenseId, number, label }: UndoAmortizationButtonProps) {
  const [open, setOpen] = useState(false)
  const payment = useInstallmentPayment()

  return (
    <>
      <Button variant="ghost" size="icon" aria-label={`Desfazer amortização: ${label}`} onClick={() => setOpen(true)}>
        <Undo2 aria-hidden />
      </Button>
      <ConfirmDialog
        open={open}
        onOpenChange={(next) => {
          if (!next) payment.reset()
          setOpen(next)
        }}
        title="Desfazer amortização?"
        description="A parcela volta ao valor original e o desconto correspondente é removido."
        confirmLabel="Desfazer amortização"
        pending={payment.isPending}
        onConfirm={() =>
          payment.mutate(
            { expenseId, number, paid: false },
            {
              onSuccess: () => {
                toast.success('Amortização desfeita.')
                setOpen(false)
              },
            },
          )
        }
      >
        {payment.isError && <ApiErrorAlert messages={errorMessages(payment.error)} />}
      </ConfirmDialog>
    </>
  )
}
