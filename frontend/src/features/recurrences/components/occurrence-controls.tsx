import { EllipsisVertical, PencilLine, SkipForward, Undo2 } from 'lucide-react'
import { toast } from 'sonner'

import { Button } from '@/components/ui/button'
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from '@/components/ui/dropdown-menu'
import { errorMessages } from '@/lib/api'
import { formatMonth } from '@/lib/month'

import { useRecurrenceAction } from '../hooks'
import type { Occurrence } from '../occurrence'
import type { ValueDialogTarget } from './settle-dialogs'

interface OccurrenceProps {
  recurrenceId: number
  name: string
  month: string
  occurrence: Occurrence
}

/**
 * Menu da ocorrência (FR-009): ajustar e pular (em aberto) e desfazer ajuste (ajustada ou pulada).
 * Sem ações possíveis, não aparece. Não há marcação de pago/recebido.
 */
export function OccurrenceMenu({ recurrenceId, name, month, occurrence, onOpenDialog }: OccurrenceProps & { onOpenDialog: (target: ValueDialogTarget) => void }) {
  const action = useRecurrenceAction(recurrenceId)
  const isOpen = occurrence.status === 'open'
  const canUndo = occurrence.status === 'skipped' || occurrence.adjusted
  if (!isOpen && !canUndo) return <span className="size-9 shrink-0" aria-hidden />

  const description = `${name} · ${formatMonth(month)}`
  const quick = (run: () => Promise<unknown>, success: string) =>
    run().then(
      () => toast.success(success),
      (error) => toast.error(errorMessages(error).join(' ')),
    )

  return (
    <DropdownMenu modal={false}>
      <DropdownMenuTrigger asChild>
        <Button variant="ghost" size="icon" aria-label={`Ações de ${name}`}>
          <EllipsisVertical aria-hidden />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end">
        {isOpen && (
          <>
            <DropdownMenuItem
              onSelect={() =>
                onOpenDialog({
                  title: 'Ajustar este mês',
                  description,
                  amount: { label: 'Valor deste mês', initial: occurrence.amount },
                  confirmLabel: 'Ajustar',
                  successMessage: 'Valor do mês ajustado.',
                  onConfirm: ({ amount }) => action.mutateAsync({ type: 'adjust', month, amount: amount! }),
                })
              }
            >
              <PencilLine aria-hidden />
              Ajustar este mês
            </DropdownMenuItem>
            <DropdownMenuItem onSelect={() => void quick(() => action.mutateAsync({ type: 'skip', month }), 'Mês pulado.')}>
              <SkipForward aria-hidden />
              Pular este mês
            </DropdownMenuItem>
          </>
        )}
        {canUndo && (
          <DropdownMenuItem onSelect={() => void quick(() => action.mutateAsync({ type: 'undoAdjustment', month }), 'Ajuste desfeito.')}>
            <Undo2 aria-hidden />
            Desfazer ajuste
          </DropdownMenuItem>
        )}
      </DropdownMenuContent>
    </DropdownMenu>
  )
}
