import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'

import type { ExpenseTypeTotal } from '@/types/api'

import { ExpensesByType } from './expenses-by-type'

describe('ExpensesByType', () => {
  it('lista os tipos e o grupo "Sem tipo"', () => {
    const items: ExpenseTypeTotal[] = [
      { expenseType: { id: 1, name: 'Carro' }, total: 200 },
      { expenseType: null, total: 50 },
    ]

    render(<ExpensesByType items={items} />)

    expect(screen.getByText('Gastos por tipo')).toBeInTheDocument()
    expect(screen.getByText('Carro')).toBeInTheDocument()
    expect(screen.getByText('Sem tipo')).toBeInTheDocument()
  })

  it('não renderiza nada quando não há tipos', () => {
    const { container } = render(<ExpensesByType items={[]} />)

    expect(container).toBeEmptyDOMElement()
  })
})
