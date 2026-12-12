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
const rows = () => within(screen.getByRole('list', { name: /^Contas fixas de/ })).getAllByRole('listitem')

const bill = (name: string, categoryId: number, amount: number, dayOfMonth: number, extra = {}) => ({
  kind: 'Expense' as const,
  name,
  categoryId,
  amount,
  dayOfMonth,
  startMonth: addMonths(month, -3),
  ...extra,
})

describe('Contas fixas (US4)', () => {
  it('lista as contas do mês por dia com valor e total', async () => {
    await renderFinance('/despesas?aba=contas-fixas', { recurrences: [bill('Luz', LUZ, 250, 15), bill('Internet', INTERNET, 120, 10)] })

    expect(await screen.findByRole('heading', { level: 1, name: 'Despesas' })).toBeInTheDocument()
    expect(screen.getByRole('tab', { name: 'Contas fixas' })).toHaveAttribute('aria-selected', 'true')
    expect(document.title).toBe('Contas fixas · Hozelo')
    await screen.findByRole('list', { name: `Contas fixas de ${formatMonth(month)}` })
    expect(rows().map((row) => within(row).getByRole('button', { name: /^Abrir/ }).getAttribute('aria-label'))).toEqual(['Abrir Internet', 'Abrir Luz'])
    expect(rows()[0]).toHaveTextContent('dia 10')
    expect(rows()[0]).toHaveTextContent('Internet')
    expect(totals()).toContain(`Total do mês${money(370)}`)
    expect(totals()).not.toContain('A pagar')
  })

  it('sem marcação de pago: só ajustar e pular o mês no menu', async () => {
    await renderFinance('/despesas?aba=contas-fixas', { recurrences: [bill('Internet', INTERNET, 120, 10)] })

    await screen.findByRole('list', { name: `Contas fixas de ${formatMonth(month)}` })
    expect(screen.queryByRole('checkbox')).not.toBeInTheDocument()
    await userEvent.click(screen.getByRole('button', { name: 'Ações de Internet' }))
    const items = (await screen.findAllByRole('menuitem')).map((item) => item.textContent)
    expect(items).toEqual(['Ajustar este mês', 'Pular este mês'])
  })

  it('cadastra conta com início futuro: aparece só a partir dele', async () => {
    const { calls } = await renderFinance('/despesas?aba=contas-fixas')
    await userEvent.click((await screen.findAllByRole('button', { name: 'Nova conta fixa' }))[0])
    const dialog = await screen.findByRole('dialog', { name: 'Nova conta fixa' })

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
    expect(await screen.findByText('Nenhuma conta fixa neste mês')).toBeInTheDocument()
    await userEvent.click(screen.getByRole('button', { name: 'Próximo mês' }))
    expect(await screen.findByRole('button', { name: 'Abrir Escola' })).toBeInTheDocument()
  })

  it('encerrada fica fora do mês e aparece em "Encerradas"', async () => {
    await renderFinance('/despesas?aba=contas-fixas', {
      recurrences: [bill('Academia', LUZ, 99, 20, { endMonth: addMonths(month, -1) }), bill('Internet', INTERNET, 120, 10)],
    })

    await screen.findByRole('list', { name: `Contas fixas de ${formatMonth(month)}` })
    expect(rows()).toHaveLength(1)
    const ended = screen.getByRole('list', { name: 'Contas fixas encerradas' })
    expect(ended).toHaveTextContent('Academia')
    expect(ended).toHaveTextContent(`encerrada em ${formatMonth(addMonths(month, -1))}`)
  })

  it('aba "Contas fixas" em Despesas: troca o botão do cabeçalho e fica no endereço', async () => {
    await renderFinance('/despesas', { recurrences: [bill('Internet', INTERNET, 120, 10)] })

    expect(await screen.findByRole('button', { name: 'Nova despesa' })).toBeInTheDocument()
    await userEvent.click(screen.getByRole('tab', { name: 'Contas fixas' }))

    await screen.findByRole('list', { name: `Contas fixas de ${formatMonth(month)}` })
    expect(currentLocation()).toBe('/despesas?aba=contas-fixas')
    expect(screen.queryByRole('button', { name: 'Nova despesa' })).not.toBeInTheDocument()
    await userEvent.click(screen.getAllByRole('button', { name: 'Nova conta fixa' })[0])
    expect(await screen.findByRole('dialog', { name: 'Nova conta fixa' })).toBeInTheDocument()
  })

  it('"Nova despesa" com pagamento "Fixo" cadastra uma conta fixa', async () => {
    const { calls } = await renderFinance('/despesas')
    await userEvent.click((await screen.findAllByRole('button', { name: 'Nova despesa' }))[0])
    const dialog = await screen.findByRole('dialog', { name: 'Nova despesa' })

    expect(within(dialog).getByRole('radio', { name: 'À vista' })).toBeChecked()
    await userEvent.click(within(dialog).getByRole('radio', { name: 'Fixo' }))
    expect(within(dialog).queryByLabelText('Parcelas já pagas')).not.toBeInTheDocument()
    await userEvent.type(within(dialog).getByLabelText('Nome'), 'Internet')
    await userEvent.selectOptions(within(dialog).getByLabelText('Categoria'), 'Internet')
    await userEvent.type(within(dialog).getByRole('textbox', { name: 'Valor por mês' }), '12000')
    await userEvent.clear(within(dialog).getByLabelText('Dia do vencimento'))
    await userEvent.type(within(dialog).getByLabelText('Dia do vencimento'), '10')
    await userEvent.click(within(dialog).getByRole('button', { name: 'Cadastrar' }))

    expect(await screen.findByText('Conta fixa cadastrada.')).toBeInTheDocument()
    expect(bodyOf(calls.find((call) => call.key === 'POST /recurrences')!.init)).toMatchObject({
      kind: 'Expense',
      name: 'Internet',
      categoryId: INTERNET,
      amount: 120,
      dayOfMonth: 10,
      startMonth: month,
    })
    expect(calls.some((call) => call.key === 'POST /expenses')).toBe(false)
  })

  it('endereço antigo /contas-fixas leva à aba, mantendo mês e conta aberta', async () => {
    await renderFinance(`/contas-fixas?mes=${next}&recorrencia=1`, { recurrences: [bill('Internet', INTERNET, 120, 10)] })

    await waitFor(() => expect(currentLocation()).toBe(`/despesas?mes=${next}&recorrencia=1&aba=contas-fixas`))
    expect(await screen.findByRole('dialog', { name: 'Internet' })).toBeInTheDocument()
    // O detalhe aberto esconde o resto da tela da árvore de acessibilidade.
    expect(screen.getByRole('tab', { name: 'Contas fixas', hidden: true })).toHaveAttribute('aria-selected', 'true')
  })

  it('mês sem contas mostra estado vazio', async () => {
    await renderFinance('/despesas?aba=contas-fixas')
    expect(await screen.findByText('Nenhuma conta fixa neste mês')).toBeInTheDocument()
  })
})
