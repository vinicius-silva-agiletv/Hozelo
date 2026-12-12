/** Derivações de exibição do resumo (data-model.md); tudo a partir dos valores da API. */
import { formatCurrency } from '@/lib/format'
import { addMonths } from '@/lib/month'
import type { ResponseLedgerItem, ResponseMonthlySummary } from '@/types/api'

/** Detalhe do item na tela dele (FR-008). */
export function ledgerLink(item: Pick<ResponseLedgerItem, 'source' | 'sourceId' | 'direction' | 'month'>) {
  switch (item.source) {
    case 'Installment':
      return `/despesas?despesa=${item.sourceId}`
    case 'Income':
      return `/receitas?receita=${item.sourceId}`
    case 'Recurrence':
      return item.direction === 'Income' ? `/receitas?recorrencia=${item.sourceId}` : `/despesas?recorrencia=${item.sourceId}`
    case 'Reimbursement':
      return `/pessoas/${item.sourceId}?mes=${item.month}`
  }
}

export const ledgerLabel = (item: Pick<ResponseLedgerItem, 'name' | 'number' | 'installmentsCount'>) =>
  item.installmentsCount && item.installmentsCount > 1 && item.number ? `${item.name} · ${item.number}/${item.installmentsCount}` : item.name

/** Valor em destaque na linha: o pago quando quitado, senão o previsto (também ordena a lista, feature 014). */
export const ledgerShownValue = (item: Pick<ResponseLedgerItem, 'amount' | 'isSettled' | 'settledAmount'>) =>
  item.isSettled && item.settledAmount !== null ? item.settledAmount : item.amount

/** Valor exibido: o pago quando quitado; parcial mostra também o total ("de R$ Y"). */
export function ledgerShownAmount(item: Pick<ResponseLedgerItem, 'amount' | 'isSettled' | 'settledAmount'>) {
  const partial = item.isSettled && item.settledAmount !== null && item.settledAmount < item.amount
  return { value: formatCurrency(ledgerShownValue(item)), of: partial ? `de ${formatCurrency(item.amount)}` : null }
}

export type HeroReason = 'missing' | 'filtered' | 'beforeStart'

export type Hero =
  | {
      kind: 'accumulated'
      value: number
      previous: number
      previousMonth: string
      monthBalance: number
    }
  | { kind: 'forecast'; value: number; reason: HeroReason }

/** Destaque principal (clarify Q1, research.md §3). */
export function heroOf(
  summary: Pick<ResponseMonthlySummary, 'accumulated' | 'forecast' | 'openingBalanceMissing'>,
  month: string,
  categoryId: number | null,
): Hero {
  if (summary.accumulated) {
    return {
      kind: 'accumulated',
      value: summary.accumulated.endBalance,
      previous: summary.accumulated.previousBalance,
      previousMonth: addMonths(month, -1),
      monthBalance: summary.forecast.balance,
    }
  }
  const reason: HeroReason = summary.openingBalanceMissing ? 'missing' : categoryId !== null ? 'filtered' : 'beforeStart'
  return { kind: 'forecast', value: summary.forecast.balance, reason }
}
