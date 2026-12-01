import type { CoursePriceFilter } from '../types'

interface CourseSearchBarProps {
  value: string
  onChange: (value: string) => void
  placeholder?: string
  countLabel?: string
  priceFilter?: CoursePriceFilter
  onPriceFilterChange?: (value: CoursePriceFilter) => void
}

export function CourseSearchBar({
  value,
  onChange,
  placeholder = 'Rechercher un cours par titre ou mot-clé…',
  countLabel,
  priceFilter,
  onPriceFilterChange,
}: CourseSearchBarProps) {
  return (
    <div className="course-search-bar">
      <div className="course-search-bar__field">
        <svg
          className="course-search-bar__icon"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
          aria-hidden="true"
        >
          <circle cx="11" cy="11" r="7" />
          <path d="m20 20-3.5-3.5" />
        </svg>
        <input
          type="search"
          className="course-search-bar__input"
          aria-label="Rechercher un cours"
          placeholder={placeholder}
          value={value}
          onChange={(e) => onChange(e.target.value)}
        />
        {value && (
          <button
            type="button"
            className="course-search-bar__clear"
            aria-label="Effacer la recherche"
            onClick={() => onChange('')}
          >
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" aria-hidden="true">
              <path d="M18 6 6 18M6 6l12 12" />
            </svg>
          </button>
        )}
      </div>
      {onPriceFilterChange && (
        <select
          className="course-search-bar__select"
          aria-label="Filtrer par prix"
          value={priceFilter ?? 'all'}
          onChange={(e) => onPriceFilterChange(e.target.value as CoursePriceFilter)}
        >
          <option value="all">Tous les prix</option>
          <option value="free">Gratuit</option>
          <option value="paid">Payant</option>
        </select>
      )}
      {countLabel && <span className="section-head__count">{countLabel}</span>}
    </div>
  )
}
