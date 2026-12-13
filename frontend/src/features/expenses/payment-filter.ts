/**
 * Filtro por forma de pagamento: à vista, parcelado, conta fixa ou todos.
 * No endereço vira `pagamento=avista|parcelado|fixo`; é aplicado na própria tela.
 */
export type PaymentFilter = 'avista' | 'parcelado' | 'fixo' | null

export function parsePaymentParam(value: string | null): PaymentFilter {
  return value === 'avista' || value === 'parcelado' || value === 'fixo' ? value : null
}

/** Despesa (ou parcela) passa no filtro pela quantidade de parcelas; conta fixa só com "Fixo" ou todos. */
export const matchesExpense = (filter: PaymentFilter, installmentsCount: number) =>
  filter === null || (filter === 'parcelado' ? installmentsCount > 1 : filter === 'avista' && installmentsCount <= 1)

export const matchesFixedBill = (filter: PaymentFilter) => filter === null || filter === 'fixo'

/** "1 registro" / "N registros". */
export const recordsLabel = (count: number) => `${count} ${count === 1 ? 'registro' : 'registros'}`
