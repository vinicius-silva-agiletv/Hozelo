import { NativeSelect } from '@/components/shared/native-select'

import { parsePaymentParam, type PaymentFilter } from '../payment-filter'

interface PaymentFilterSelectProps {
  id: string
  value: PaymentFilter
  onChange: (value: PaymentFilter) => void
}

/** Filtro "Pagamento": todos, à vista, parcelado ou conta fixa. */
export function PaymentFilterSelect({ id, value, onChange }: PaymentFilterSelectProps) {
  return (
    <div className="flex items-center gap-2">
      <label htmlFor={id} className="text-sm text-muted-foreground">
        Pagamento
      </label>
      <NativeSelect
        id={id}
        className="w-36"
        value={value ?? ''}
        onChange={(event) => onChange(parsePaymentParam(event.target.value || null))}
      >
        <option value="">Todos</option>
        <option value="avista">À vista</option>
        <option value="parcelado">Parcelado</option>
        <option value="fixo">Conta fixa</option>
      </NativeSelect>
    </div>
  )
}
