import type { PaginationMeta } from '../types'

interface PaginationProps {
  meta: PaginationMeta | null
  onPageChange: (page: number) => void
}

export function Pagination({ meta, onPageChange }: PaginationProps) {
  if (!meta || meta.total_pages <= 1) return null

  return (
    <nav className="pager" aria-label="Pagination du catalogue">
      <span>Page {meta.page} sur {meta.total_pages} · {meta.total} cours</span>
      <div className="pager__controls">
        <button className="pager__page" type="button" onClick={() => onPageChange(meta.page - 1)} disabled={meta.page <= 1} aria-label="Page précédente">‹</button>
        {Array.from({ length: meta.total_pages }, (_, index) => index + 1).map((page) => (
          <button
            className="pager__page"
            type="button"
            key={page}
            onClick={() => onPageChange(page)}
            aria-current={page === meta.page ? 'page' : undefined}
          >
            {page}
          </button>
        ))}
        <button className="pager__page" type="button" onClick={() => onPageChange(meta.page + 1)} disabled={meta.page >= meta.total_pages} aria-label="Page suivante">›</button>
      </div>
    </nav>
  )
}
