import { screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it } from 'vitest'

import { currentMonth } from '@/lib/month'
import { CASA, MORADIA, renderExpenses, TRANSPORTE } from '@/test/expenses-setup'
import { currentLocation } from '@/test/render'

const month = currentMonth()
// Tipos de despesa (natureza): Carro = 4, Casa própria = 5.
const CARRO = 4

const seed = [
  { name: 'Aluguel', categoryId: MORADIA, amount: 1200, firstDueDate: `${month}-05` },
  { name: 'Seguro', categoryId: TRANSPORTE, amount: 300, firstDueDate: `${month}-10`, expenseTypeId: CARRO },
  { name: 'Mercado', categoryId: CASA, amount: 800, firstDueDate: `${month}-12` },
]
const options = { expenses: seed, expenseTypes: ['Carro', 'Casa própria'] }

const names = (list: HTMLElement) => within(list).getAllByRole('listitem').map((item) => item.textContent ?? '')

describe('Despesas - filtro por tipo de despesa', () => {
  it('no mês: filtra por um tipo e por "Sem tipo", guardando no endereço', async () => {
    const { calls } = await renderExpenses('/despesas', options)
    const list = await screen.findByRole('list', { name: /^Parcelas de/ })
    expect(names(list)).toHaveLength(3)

    const filter = screen.getByLabelText('Tipo')
    await waitFor(() =>
      expect(within(filter).getAllByRole('option').map((o) => o.textContent)).toEqual(['Todos', 'Sem tipo', 'Carro', 'Casa própria']),
    )

    await userEvent.selectOptions(filter, 'Carro')
    await waitFor(() => expect(names(screen.getByRole('list', { name: /^Parcelas de/ }))).toHaveLength(1))
    expect(names(screen.getByRole('list', { name: /^Parcelas de/ }))[0]).toContain('Seguro')
    expect(currentLocation()).toContain(`tipo=${CARRO}`)
    expect(calls.some((call) => call.key.startsWith('GET /installments?') && call.key.includes(`expenseTypeId=${CARRO}`))).toBe(true)

    await userEvent.selectOptions(screen.getByLabelText('Tipo'), 'Sem tipo')
    await waitFor(() => expect(names(screen.getByRole('list', { name: /^Parcelas de/ }))).toHaveLength(2))
    expect(currentLocation()).toContain('tipo=sem')
    expect(calls.some((call) => call.key.startsWith('GET /installments?') && call.key.includes('withoutExpenseType=true'))).toBe(true)
  })

  it('em "Todas": abre com "Sem tipo" vindo do endereço e mostra só as sem tipo', async () => {
    const { calls } = await renderExpenses('/despesas?aba=todas&tipo=sem', options)
    const list = await screen.findByRole('list', { name: 'Despesas' })
    await waitFor(() => expect(names(list)).toHaveLength(2))
    expect(names(list).join(' ')).not.toContain('Seguro')
    expect(screen.getByLabelText('Tipo')).toHaveValue('sem')
    expect(calls.some((call) => call.key.startsWith('GET /expenses?') && call.key.includes('withoutExpenseType=true'))).toBe(true)
  })

  it('tipo desconhecido no endereço volta para "Todos"', async () => {
    await renderExpenses('/despesas?tipo=999', options)
    const list = await screen.findByRole('list', { name: /^Parcelas de/ })
    await waitFor(() => expect(names(list)).toHaveLength(3))
    await waitFor(() => expect(screen.getByLabelText('Tipo')).toHaveValue(''))
  })
})
