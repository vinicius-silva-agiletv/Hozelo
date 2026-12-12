import { describe, expect, it } from 'vitest'

import { parseSortParam, sortByAmount, sortParam } from './sort-order'

const items = [
  { name: 'a', amount: 50 },
  { name: 'b', amount: 300 },
  { name: 'c', amount: 120 },
  { name: 'd', amount: 300 },
]
const names = (list: typeof items) => list.map((item) => item.name).join('')

describe('sort-order', () => {
  it('lê e grava o parâmetro do endereço; inválido vira data', () => {
    expect(parseSortParam('maior')).toBe('desc')
    expect(parseSortParam('menor')).toBe('asc')
    expect(parseSortParam(null)).toBe('date')
    expect(parseSortParam('xyz')).toBe('date')
    expect(sortParam('desc')).toBe('maior')
    expect(sortParam('asc')).toBe('menor')
    expect(sortParam('date')).toBeNull()
  })

  it('ordena por valor mantendo a ordem original nos empates', () => {
    expect(names(sortByAmount(items, 'desc', (i) => i.amount))).toBe('bdca')
    expect(names(sortByAmount(items, 'asc', (i) => i.amount))).toBe('acbd')
  })

  it('por data não muda a ordem e nunca altera a lista recebida', () => {
    const copy = [...items]
    expect(names(sortByAmount(items, 'date', (i) => i.amount))).toBe('abcd')
    sortByAmount(items, 'desc', (i) => i.amount)
    expect(items).toEqual(copy)
  })
})
