import { act, renderHook } from '@testing-library/react'
import type { ReactNode } from 'react'
import { MemoryRouter, useLocation, useNavigationType } from 'react-router'
import { describe, expect, it } from 'vitest'

import { useSortUrl } from './use-sort-url'

function setup(path: string) {
  let location = ''
  let navigationType = ''
  const wrapper = ({ children }: { children: ReactNode }) => <MemoryRouter initialEntries={[path]}>{children}</MemoryRouter>
  const { result } = renderHook(
    () => {
      const url = useSortUrl()
      const current = useLocation()
      navigationType = useNavigationType()
      location = `${current.pathname}${current.search}`
      return url
    },
    { wrapper },
  )
  return { result, location: () => location, navigationType: () => navigationType }
}

describe('useSortUrl', () => {
  it('lê a ordem do endereço, com data como padrão e para valores inválidos', () => {
    expect(setup('/despesas?ordem=maior').result.current.sortOrder).toBe('desc')
    expect(setup('/despesas?ordem=menor').result.current.sortOrder).toBe('asc')
    expect(setup('/despesas').result.current.sortOrder).toBe('date')
    expect(setup('/despesas?ordem=xyz').result.current.sortOrder).toBe('date')
  })

  it('troca a ordem sem perder os outros parâmetros e sem entrar no histórico', () => {
    const { result, location, navigationType } = setup('/despesas?mes=2026-11&aba=todas')
    act(() => result.current.setSortOrder('desc'))
    expect(location()).toBe('/despesas?mes=2026-11&aba=todas&ordem=maior')
    expect(navigationType()).toBe('REPLACE')
    act(() => result.current.setSortOrder('asc'))
    expect(location()).toBe('/despesas?mes=2026-11&aba=todas&ordem=menor')
    act(() => result.current.setSortOrder('date'))
    expect(location()).toBe('/despesas?mes=2026-11&aba=todas')
  })
})
