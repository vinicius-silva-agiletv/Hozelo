import { screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it } from 'vitest'

import { formatCurrency } from '@/lib/format'
import { addMonths, currentMonth, formatMonth } from '@/lib/month'
import { EDUCACAO, INTERNET, LUZ, renderFinance } from '@/test/finance-setup'
import { bodyOf } from '@/test/mock-api'
import { currentLocation } from '@/test/render'

const month = currentMonth()
const next = addMonths(month, 1)
const money = (value: number) => formatCurrency(value).replace(/\s/g, ' ')
const totals = () => screen.getByLabelText('Totais do mês').textContent!.replace(/\s/g, ' ')
const rows = () => within(screen.getByRole('list', { name: /^Despesas de/ })).getAllByRole('listitem')

const bill = (name: string, categoryId: number, amount: number, dayOfMonth: number, extra = {}) => ({
  kind: 'Expense' as const,
  name,
  categoryId,
  amount,
  dayOfMonth,
  startMonth: addMonths(month, -3),
  ...extra,
})

describe('Contas fixas como despesas', () => {
  it('aparecem na aba Mês por data, com a marca "fixa", e entram no total', async () => {
    await renderFinance('/despesas', { recurrences: [bill('Luz', LUZ, 250, 15), bill('Internet', INTERNET, 120, 10)] })

    await screen.findByRole('list', { name: `Despesas de ${formatMonth(month)}` })
    expect(screen.getAllByRole('tab').map((tab) => tab.textContent)).toEqual(['Mês', 'Todas'])
    expect(rows().map((row) => within(row).getByRole('button', { name: /^Abrir/ }).getAttribute('aria-label'))).toEqual(['Abrir Internet', 'Abrir Luz'])
    expect(rows()[0]).toHaveTextContent('10/')
    expect(rows()[0]).toHaveTextContent('fixa')
    expect(totals()).toContain(`Total do mês${money(370)}`)
  })

  it('menu da conta fixa no mês: ajustar e pular; pulada fica marcada e fora do total', async () => {
    await renderFinance('/despesas', { recurrences: [bill('Internet', INTERNET, 120, 10), bill('Luz', LUZ, 250, 15)] })

    await screen.findByRole('list', { name: `Despesas de ${formatMonth(month)}` })
    await userEvent.click(screen.getByRole('button', { name: 'Ações de Internet' }))
    expect((await screen.findAllByRole('menuitem')).map((item) => item.textContent)).toEqual(['Ajustar este mês', 'Pular este mês'])
    await userEvent.click(screen.getByRole('menuitem', { name: 'Pular este mês' }))

    expect(await screen.findByText('Mês pulado.')).toBeInTheDocument()
    await waitFor(() => expect(rows()[0]).toHaveTextContent('pulada'))
    expect(totals()).toContain(`Total do mês${money(250)}`)
  })

  it('tocar na conta fixa abre o detalhe dela pelo endereço', async () => {
    await renderFinance('/despesas', { recurrences: [bill('Internet', INTERNET, 120, 10)] })

    await userEvent.click(await screen.findByRole('button', { name: 'Abrir Internet' }))
    expect(await screen.findByRole('dialog', { name: 'Internet' })).toBeInTheDocument()
    expect(currentLocation()).toBe('/despesas?recorrencia=1')
  })

  it('cadastrada com início futuro pelo "Nova despesa" → "Fixo": aparece só a partir dele', async () => {
    const { calls } = await renderFinance('/despesas')
    await userEvent.click((await screen.findAllByRole('button', { name: 'Nova despesa' }))[0])
    const dialog = await screen.findByRole('dialog', { name: 'Nova despesa' })

    await userEvent.click(within(dialog).getByRole('radio', { name: 'Fixo' }))
    await userEvent.type(within(dialog).getByLabelText('Nome'), 'Escola')
    await userEvent.selectOptions(within(dialog).getByLabelText('Categoria'), 'Educação')
    await userEvent.type(within(dialog).getByRole('textbox', { name: 'Valor por mês' }), '90000')
    await userEvent.clear(within(dialog).getByLabelText('Dia do vencimento'))
    await userEvent.type(within(dialog).getByLabelText('Dia do vencimento'), '8')
    await userEvent.click(within(within(dialog).getByRole('group', { name: 'Mês de início' })).getByRole('button', { name: 'Próximo mês' }))
    await userEvent.click(within(dialog).getByRole('button', { name: 'Cadastrar' }))

    expect(await screen.findByText('Conta fixa cadastrada.')).toBeInTheDocument()
    expect(bodyOf(calls.find((call) => call.key === 'POST /recurrences')!.init)).toMatchObject({
      kind: 'Expense',
      categoryId: EDUCACAO,
      amount: 900,
      dayOfMonth: 8,
      startMonth: next,
    })
    expect(calls.some((call) => call.key === 'POST /expenses')).toBe(false)
    expect(await screen.findByText('Nenhuma despesa neste mês')).toBeInTheDocument()
    await userEvent.click(screen.getByRole('button', { name: 'Próximo mês' }))
    expect(await screen.findByRole('button', { name: 'Abrir Escola' })).toBeInTheDocument()
  })

  it('aba Todas lista as contas fixas, inclusive encerradas', async () => {
    await renderFinance('/despesas?aba=todas', {
      recurrences: [bill('Academia', LUZ, 99, 20, { endMonth: addMonths(month, -1) }), bill('Internet', INTERNET, 120, 10)],
    })

    const list = await screen.findByRole('list', { name: 'Contas fixas' })
    const items = within(list).getAllByRole('listitem')
    expect(items).toHaveLength(2)
    expect(items[0]).toHaveTextContent('Academia')
    expect(items[0]).toHaveTextContent(`encerrada em ${formatMonth(addMonths(month, -1))}`)
    expect(items[1]).toHaveTextContent(`${money(120)}/mês`)
    expect(items[1]).toHaveTextContent('todo dia 10')
  })

  it('seguem a ordem escolhida no mês e na aba Todas', async () => {
    await renderFinance('/despesas?ordem=maior', { recurrences: [bill('Internet', INTERNET, 120, 10), bill('Luz', LUZ, 250, 15), bill('Escola', EDUCACAO, 900, 20)] })
    await screen.findByRole('list', { name: `Despesas de ${formatMonth(month)}` })
    const labels = (items: HTMLElement[]) => items.map((item) => within(item).getByRole('button', { name: /^Abrir/ }).getAttribute('aria-label'))
    expect(labels(rows())).toEqual(['Abrir Escola', 'Abrir Luz', 'Abrir Internet'])

    await userEvent.click(screen.getByRole('tab', { name: 'Todas' }))
    const list = await screen.findByRole('list', { name: 'Contas fixas' })
    expect(labels(within(list).getAllByRole('listitem'))).toEqual(['Abrir Escola', 'Abrir Luz', 'Abrir Internet'])
    await userEvent.selectOptions(screen.getByRole('combobox', { name: 'Ordenar' }), 'Menor valor')
    expect(labels(within(screen.getByRole('list', { name: 'Contas fixas' })).getAllByRole('listitem'))).toEqual(['Abrir Internet', 'Abrir Luz', 'Abrir Escola'])
  })

  it('encerrada não aparece no mês', async () => {
    await renderFinance('/despesas', {
      recurrences: [bill('Academia', LUZ, 99, 20, { endMonth: addMonths(month, -1) }), bill('Internet', INTERNET, 120, 10)],
    })

    await screen.findByRole('list', { name: `Despesas de ${formatMonth(month)}` })
    expect(rows()).toHaveLength(1)
    expect(rows()[0]).toHaveTextContent('Internet')
  })

  it('endereço antigo /contas-fixas leva a Despesas, mantendo mês e conta aberta', async () => {
    await renderFinance(`/contas-fixas?mes=${next}&recorrencia=1`, { recurrences: [bill('Internet', INTERNET, 120, 10)] })

    await waitFor(() => expect(currentLocation()).toBe(`/despesas?mes=${next}&recorrencia=1`))
    expect(await screen.findByRole('dialog', { name: 'Internet' })).toBeInTheDocument()
  })
})
