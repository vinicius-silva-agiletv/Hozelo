import { screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it } from 'vitest'

import { formatCurrency } from '@/lib/format'
import { addMonths, currentMonth, formatMonth } from '@/lib/month'
import { CASA, MORADIA, renderExpenses } from '@/test/expenses-setup'
import { INTERNET, renderFinance } from '@/test/finance-setup'
import { bodyOf } from '@/test/mock-api'
import { currentLocation } from '@/test/render'

const month = currentMonth()
const money = (value: number) => formatCurrency(value).replace(/\s/g, ' ')
const totals = () => screen.getByLabelText('Totais do mês').textContent!.replace(/\s/g, ' ')
const rows = () => within(screen.getByRole('list', { name: /^Despesas de/ })).getAllByRole('listitem')

const seed = [
  { name: 'Aluguel', categoryId: MORADIA, amount: 1200, firstDueDate: `${month}-05` },
  { name: 'Geladeira', categoryId: CASA, amount: 3500, installmentsCount: 10, firstDueDate: `${month}-10` },
]

describe('Despesas - filtro de pagamento e contador', () => {
  it('no mês filtra à vista e parcelado, ajusta o total, guarda no endereço e conta os registros', async () => {
    await renderExpenses('/despesas', { expenses: seed })
    await screen.findByRole('list', { name: `Despesas de ${formatMonth(month)}` })
    expect(screen.getByText('2 registros')).toBeInTheDocument()

    await userEvent.selectOptions(screen.getByLabelText('Pagamento'), 'À vista')
    expect(currentLocation()).toContain('pagamento=avista')
    expect(rows()).toHaveLength(1)
    expect(rows()[0]).toHaveTextContent('Aluguel')
    expect(totals()).toContain(`Total do mês${money(1200)}`)
    expect(screen.getByText('1 registro')).toBeInTheDocument()

    await userEvent.selectOptions(screen.getByLabelText('Pagamento'), 'Parcelado')
    expect(rows()).toHaveLength(1)
    expect(rows()[0]).toHaveTextContent('Geladeira')
    expect(totals()).toContain(`Total do mês${money(350)}`)

    await userEvent.selectOptions(screen.getByLabelText('Pagamento'), 'Conta fixa')
    expect(screen.getByText('Nenhuma despesa neste mês')).toBeInTheDocument()
    expect(screen.queryByText(/registro/)).not.toBeInTheDocument()
  })

  it('em "Todas", "Conta fixa" mostra só as contas fixas e o contador soma despesas e contas fixas', async () => {
    const bill = { kind: 'Expense' as const, name: 'Internet', categoryId: INTERNET, amount: 120, dayOfMonth: 10, startMonth: addMonths(month, -3) }
    await renderFinance('/despesas?aba=todas', {
      recurrences: [bill],
      routes: { 'GET /expenses': { status: 200, body: { expenses: [], totalPaidAmount: 0, totalRemainingAmount: 0, totalDiscountAmount: 0 } } },
    })

    expect(await screen.findByRole('list', { name: 'Contas fixas' })).toBeInTheDocument()
    await waitFor(() => expect(screen.getByText('1 registro')).toBeInTheDocument())

    await userEvent.selectOptions(screen.getByLabelText('Pagamento'), 'À vista')
    expect(screen.queryByRole('list', { name: 'Contas fixas' })).not.toBeInTheDocument()

    await userEvent.selectOptions(screen.getByLabelText('Pagamento'), 'Conta fixa')
    expect(screen.getByRole('list', { name: 'Contas fixas' })).toBeInTheDocument()
    expect(screen.queryByLabelText('Totais das despesas')).not.toBeInTheDocument()
    expect(screen.getByText('1 registro')).toBeInTheDocument()
  })
})

describe('Editar despesa - transformar em conta fixa', () => {
  it('cria a conta fixa com os dados da despesa e remove a despesa', async () => {
    const { calls } = await renderExpenses('/despesas?aba=todas&despesa=1', {
      expenses: seed,
      routes: { 'POST /recurrences': { status: 201, body: { id: 9 } } },
    })

    const detail = await screen.findByRole('dialog', { name: 'Aluguel' })
    await userEvent.click(await within(detail).findByRole('button', { name: 'Editar' }))
    const form = await screen.findByRole('dialog', { name: 'Editar despesa' })
    const payment = within(form).getByRole('group', { name: 'Pagamento' })
    expect(within(payment).getByRole('radio', { name: 'À vista' })).toBeChecked()

    await userEvent.click(within(payment).getByRole('radio', { name: 'Fixo' }))
    expect(within(form).getByText(/A despesa vira uma conta fixa/)).toBeInTheDocument()
    expect(within(form).getByLabelText('Nome')).toHaveValue('Aluguel')
    expect(within(form).getByLabelText('Dia do vencimento')).toHaveValue(5)

    await userEvent.click(within(form).getByRole('button', { name: 'Transformar em conta fixa' }))
    expect(await screen.findByText('Despesa transformada em conta fixa.')).toBeInTheDocument()

    expect(bodyOf(calls.find((call) => call.key === 'POST /recurrences')!.init)).toMatchObject({
      kind: 'Expense',
      name: 'Aluguel',
      categoryId: MORADIA,
      amount: 1200,
      dayOfMonth: 5,
      startMonth: month,
      endMonth: null,
    })
    expect(calls.some((call) => call.key === 'DELETE /expenses/1')).toBe(true)
  })
})
