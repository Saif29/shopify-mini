import { useCallback, useMemo } from 'react'
import { useSearchParams } from 'react-router-dom'

export function usePagination<T>(items: T[], pageSize: number) {
  const [searchParams, setSearchParams] = useSearchParams()

  const totalPages = Math.max(1, Math.ceil(items.length / pageSize))
  const rawPage = Number.parseInt(searchParams.get('page') ?? '1', 10)
  const page = Math.min(Math.max(1, Number.isFinite(rawPage) ? rawPage : 1), totalPages)

  const setPage = useCallback(
    (next: number) => {
      setSearchParams(
        (prev) => {
          const params = new URLSearchParams(prev)
          if (next <= 1) params.delete('page')
          else params.set('page', String(next))
          return params
        },
        { replace: true },
      )
    },
    [setSearchParams],
  )

  const paginatedItems = useMemo(
    () => items.slice((page - 1) * pageSize, page * pageSize),
    [items, page, pageSize],
  )

  return { page, setPage, totalPages, paginatedItems }
}
