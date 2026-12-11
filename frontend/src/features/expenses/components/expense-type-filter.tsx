import { NativeSelect } from '@/components/shared/native-select'
import { useCategories } from '@/features/categories/hooks'

import { WITHOUT_TYPE_PARAM, expenseTypeParam, parseExpenseTypeParam, type ExpenseTypeFilter } from '../expense-type-filter'

interface ExpenseTypeFilterSelectProps {
  id: string
  value: ExpenseTypeFilter
  onChange: (value: ExpenseTypeFilter) => void
}

/** Filtro "Tipo" (natureza da despesa): todos, sem tipo ou um tipo cadastrado. */
export function ExpenseTypeFilterSelect({ id, value, onChange }: ExpenseTypeFilterSelectProps) {
  const types = useCategories('ExpenseType')
  return (
    <div className="flex items-center gap-2">
      <label htmlFor={id} className="text-sm text-muted-foreground">
        Tipo
      </label>
      <NativeSelect
        id={id}
        className="w-40"
        value={expenseTypeParam(value) ?? ''}
        onChange={(event) => onChange(parseExpenseTypeParam(event.target.value || null))}
      >
        <option value="">Todos</option>
        <option value={WITHOUT_TYPE_PARAM}>Sem tipo</option>
        {types.data?.map((type) => (
          <option key={type.id} value={type.id}>
            {type.name}
          </option>
        ))}
      </NativeSelect>
    </div>
  )
}
