import type { SortOrder } from '@/lib/sort-order'

import { NativeSelect } from './native-select'

interface SortSelectProps {
  id: string
  value: SortOrder
  onChange: (value: SortOrder) => void
}

const OPTIONS: { value: SortOrder; label: string }[] = [
  { value: 'date', label: 'Data' },
  { value: 'desc', label: 'Maior valor' },
  { value: 'asc', label: 'Menor valor' },
]

/** "Ordenar" das listas: por data (padrão) ou por valor, do maior ou do menor. */
export function SortSelect({ id, value, onChange }: SortSelectProps) {
  return (
    <div className="flex items-center gap-2">
      <label htmlFor={id} className="text-sm text-muted-foreground">
        Ordenar
      </label>
      <NativeSelect id={id} className="w-36" value={value} onChange={(event) => onChange(event.target.value as SortOrder)}>
        {OPTIONS.map((option) => (
          <option key={option.value} value={option.value}>
            {option.label}
          </option>
        ))}
      </NativeSelect>
    </div>
  )
}
