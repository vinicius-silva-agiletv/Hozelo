import { useSearchParams } from 'react-router'

import { parseSortParam, sortParam, type SortOrder } from './sort-order'

/** Ordem da lista no endereço (`ordem`); troca com `replace`, como mês e filtros. */
export function useSortUrl() {
  const [params, setParams] = useSearchParams()
  const sortOrder = parseSortParam(params.get('ordem'))

  const setSortOrder = (next: SortOrder) =>
    setParams(
      (current) => {
        const copy = new URLSearchParams(current)
        const value = sortParam(next)
        if (value === null) copy.delete('ordem')
        else copy.set('ordem', value)
        return copy
      },
      { replace: true },
    )

  return { sortOrder, setSortOrder }
}
