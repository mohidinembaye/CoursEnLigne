import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { BrandMark } from '../components/BrandMark'
import { CourseSearchBar } from '../components/CourseSearchBar'
import { Pagination } from '../components/Pagination'
import { apiRequestFull } from '../services/api'
import type { Course, PaginationMeta } from '../types'
import { CourseArtwork, getCourseTheme } from './LearnerCoursesPage'

export function CataloguePage() {
  const [courses, setCourses] = useState<Course[]>([])
  const [meta, setMeta] = useState<PaginationMeta | null>(null)
  const [page, setPage] = useState(1)
  const [searchInput, setSearchInput] = useState('')
  const [debouncedSearch, setDebouncedSearch] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    const timer = window.setTimeout(() => {
      setDebouncedSearch(searchInput.trim())
      setPage(1)
    }, 300)
    return () => window.clearTimeout(timer)
  }, [searchInput])

  useEffect(() => {
    let cancelled = false
    const isNumeric = /^\d+$/.test(debouncedSearch)
    const searchParam = debouncedSearch && !isNumeric ? `&search=${encodeURIComponent(debouncedSearch.toLowerCase())}` : ''
    const priceParam = isNumeric ? `&max_price=${encodeURIComponent(debouncedSearch)}` : ''
    Promise.resolve()
      .then(() => {
        if (!cancelled) setLoading(true)
        return apiRequestFull<Course[], PaginationMeta>(`/api/courses/catalogue?page=${page}&limit=6${searchParam}${priceParam}`)
      })
      .then((result) => {
        if (!cancelled) {
          setCourses(result.data)
          setMeta(result.meta ?? null)
          setError(null)
        }
      })
      .catch((reason: unknown) => {
        if (!cancelled) setError(reason instanceof Error ? reason.message : 'Impossible de charger le catalogue.')
      })
      .finally(() => { if (!cancelled) setLoading(false) })
    return () => { cancelled = true }
  }, [page, debouncedSearch])

  return (
    <main className="page">
      <header className="site-header">
        <div className="site-header__inner">
          <Link to="/" className="brand"><BrandMark /><span>Cours En Ligne</span></Link>
          <div className="header-menus"><Link to="/login" className="btn btn--primary btn--sm">Connexion</Link></div>
        </div>
      </header>
      <section className="workspace-section">
        <div className="workspace-hero workspace-hero--learner">
          <div><p className="home-eyebrow">FORMATIONS DISPONIBLES</p><h1>Catalogue des cours</h1><p>Explorez les formations disponibles et trouvez votre prochain apprentissage.</p></div>
          <div className="workspace-hero__stats"><span>{loading ? '…' : meta?.total ?? courses.length}</span><small>cours publiés</small></div>
        </div>
        <div className="section-head">
          <h2>Cours publiés</h2>
          <CourseSearchBar
            value={searchInput}
            onChange={setSearchInput}
            countLabel={loading ? 'Chargement…' : `${meta?.total ?? courses.length} cours`}
          />
        </div>
        {error && <div className="callout callout--bad mb-3" role="alert">{error}</div>}
        <div className="course-grid">
          {loading && [0, 1, 2].map((item) => <div className="course-card-skeleton" key={item} aria-hidden="true"><span /><span /><span /></div>)}
          {courses.map((course) => {
            const theme = getCourseTheme(course.title)
            const teacherName = course.teacher?.name ?? 'Formateur non renseigné'
            return <article className={`course-card course-card--${theme.name}`} key={course.id}>
              <div className={`course-card__visual course-card__visual--${theme.name}`} aria-hidden="true">
                <span className="course-card__visual-label">Cours en ligne</span><CourseArtwork theme={theme.name} />
                <span className={`course-price-pill ${(course.price ?? 0) === 0 ? 'course-price-pill--free' : 'course-price-pill--paid'}`}>
                  {(course.price ?? 0) === 0 ? 'Gratuit' : `${Number(course.price).toLocaleString('fr-FR')} FCFA`}
                </span>
                <span className="course-card__visual-spark course-card__visual-spark--one" /><span className="course-card__visual-spark course-card__visual-spark--two" />
              </div>
              <div className="course-card__body">
                <div className="course-card__status">
                  <span className={`course-category course-category--${theme.name}`}>{theme.label}</span>
                  <span className="badge badge--neutral badge--plain">Disponible</span>
                </div>
                <h3>{course.title}</h3>
                <p className="course-card__description">{course.description || 'Aucune description disponible.'}</p>
                <div className="course-card__meta" aria-label="Contenu du cours"><span>Formation en ligne</span></div>
                <div className="course-card__footer"><span className="course-instructor"><span className="course-instructor__avatar">{teacherName.split(/\s+/).map((part) => part[0]).slice(0, 2).join('').toUpperCase()}</span>{teacherName}</span><Link className="course-card__availability" to={`/learner/courses/${course.id}`}>Découvrir →</Link></div>
              </div>
            </article>
          })}
        </div>
        {!loading && !error && courses.length === 0 && (
          <div className="course-empty">
            <strong>{debouncedSearch ? 'Aucun résultat' : 'Le catalogue se prépare'}</strong>
            <p>
              {/^\d+$/.test(debouncedSearch)
                ? `Aucun cours à moins de ${Number(debouncedSearch).toLocaleString('fr-FR')} FCFA.`
                : debouncedSearch
                  ? `Aucun cours ne correspond à « ${debouncedSearch} ».`
                  : 'Aucun cours publié pour le moment. Revenez bientôt.'}
            </p>
          </div>
        )}
        <Pagination meta={meta} onPageChange={setPage} />
        <p className="mt-3">Vous souhaitez suivre un cours ? <Link to="/login">Connectez-vous</Link> ou <Link to="/auth/register">créez un compte</Link>.</p>
      </section>
    </main>
  )
}
