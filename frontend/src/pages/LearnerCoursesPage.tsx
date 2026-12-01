import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { AppShell } from '../components/AppShell'
import { CourseSearchBar } from '../components/CourseSearchBar'
import { WorkspaceHero } from '../components/WorkspaceHero'
import { Pagination } from '../components/Pagination'
import { apiFetch, apiRequestFull } from '../services/api'
import type { Course, CoursePriceFilter, Enrollment, PaginationMeta, User } from '../types'

interface LearnerCoursesPageProps {
  user: User
  onLogout: () => Promise<void>
}

export function getCourseTheme(title: string) {
  const normalized = title.toLocaleLowerCase('fr')
  if (normalized.includes('sécurité') || normalized.includes('jwt')) return { name: 'security', label: 'Sécurité' }
  if (normalized.includes('données') || normalized.includes('mysql') || normalized.includes('sequelize') || normalized.includes('sql')) return { name: 'data', label: 'Données' }
  if (normalized.includes('html') || normalized.includes('css') || normalized.includes('accessib') || normalized.includes('ux') || normalized.includes('prototype')) return { name: 'design', label: 'Design & UX' }
  if (normalized.includes('react') || normalized.includes('typescript') || normalized.includes('javascript')) return { name: 'react', label: 'Front-end' }
  if (normalized.includes('git') || normalized.includes('github') || normalized.includes('vitest') || normalized.includes('test')) return { name: 'tools', label: 'Pratique' }
  if (normalized.includes('node') || normalized.includes('express') || normalized.includes('api') || normalized.includes('déployer') || normalized.includes('deployment')) return { name: 'backend', label: 'Back-end' }
  if (normalized.includes('math') || normalized.includes('logique') || normalized.includes('programmation')) return { name: 'general', label: 'Logique' }
  return { name: 'general', label: 'Formation' }
}

export function CourseArtwork({ theme }: { theme: string }) {
  // Chaque thème illustre un objet d'apprentissage (livre, ampoule, mortier, cahier, règle…).
  // Les couleurs (halo, verre, points) viennent des variables CSS --art-* du thème.
  if (theme === 'backend') return ( // livre ouvert avec </>
    <svg viewBox="0 0 300 170" fill="none">
      <circle cx="150" cy="87" r="61" className="art-halo" />
      <path d="M150 62C132 52 110 52 92 58v64c18-6 40-6 58 4V62Z" className="art-glass" stroke="currentColor" strokeWidth="5" strokeLinejoin="round" />
      <path d="M150 62c18-10 40-10 58-4v64c-18-6-40-6-58 4V62Z" className="art-glass" stroke="currentColor" strokeWidth="5" strokeLinejoin="round" />
      <path d="m128 78-12 11 12 11m44-22 12 11-12 11m-19-27-10 32" stroke="currentColor" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" />
      <circle cx="225" cy="48" r="8" className="art-dot-1" /><circle cx="78" cy="124" r="6" className="art-dot-2" />
    </svg>
  )
  if (theme === 'data') return ( // pile de livres et graphique
    <svg viewBox="0 0 300 170" fill="none">
      <circle cx="150" cy="87" r="61" className="art-halo" />
      <rect x="98" y="108" width="104" height="18" rx="4" className="art-glass" stroke="currentColor" strokeWidth="4" />
      <rect x="106" y="88" width="88" height="18" rx="4" className="art-glass" stroke="currentColor" strokeWidth="4" />
      <rect x="102" y="68" width="96" height="18" rx="4" className="art-glass" stroke="currentColor" strokeWidth="4" />
      <path d="M112 108v18M120 88v18M116 68v18" stroke="currentColor" strokeWidth="3" />
      <path d="M222 126v-18M236 126v-32M250 126v-46" stroke="currentColor" strokeWidth="7" strokeLinecap="round" />
      <circle cx="84" cy="52" r="7" className="art-dot-1" /><circle cx="226" cy="52" r="6" className="art-dot-2" />
    </svg>
  )
  if (theme === 'design') return ( // cahier et crayon
    <svg viewBox="0 0 300 170" fill="none">
      <circle cx="150" cy="87" r="61" className="art-halo" />
      <rect x="100" y="46" width="84" height="88" rx="10" className="art-glass" stroke="currentColor" strokeWidth="5" />
      <path d="M100 66h-8M100 86h-8M100 106h-8" stroke="currentColor" strokeWidth="4" strokeLinecap="round" />
      <path d="M116 70h52M116 86h52M116 102h34" stroke="currentColor" strokeWidth="3" strokeLinecap="round" />
      <g transform="translate(212 46) rotate(35)">
        <rect x="-7" y="0" width="14" height="66" rx="3" className="art-glass" stroke="currentColor" strokeWidth="4" />
        <path d="M-7 66 0 82 7 66M-7 12h14" stroke="currentColor" strokeWidth="4" strokeLinejoin="round" />
      </g>
      <circle cx="76" cy="60" r="7" className="art-dot-1" /><circle cx="232" cy="130" r="6" className="art-dot-2" />
    </svg>
  )
  if (theme === 'react') return ( // ampoule : l'idée qui s'allume
    <svg viewBox="0 0 300 170" fill="none">
      <circle cx="150" cy="87" r="61" className="art-halo" />
      <circle cx="150" cy="76" r="30" className="art-glass" stroke="currentColor" strokeWidth="5" />
      <path d="M138 104h24v14a6 6 0 0 1-6 6h-12a6 6 0 0 1-6-6v-14Z" className="art-glass" stroke="currentColor" strokeWidth="5" strokeLinejoin="round" />
      <path d="M143 98V84l7 8 7-8v14M140 112h20" stroke="currentColor" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M150 32v-8M118 44l-6-6M182 44l6-6M104 76h-8M196 76h8" stroke="currentColor" strokeWidth="4" strokeLinecap="round" />
      <circle cx="222" cy="118" r="7" className="art-dot-1" /><circle cx="78" cy="118" r="6" className="art-dot-2" />
    </svg>
  )
  if (theme === 'security') return ( // mortier de diplômé dans un bouclier
    <svg viewBox="0 0 300 170" fill="none">
      <circle cx="150" cy="87" r="61" className="art-halo" />
      <path d="m150 35 46 17v31c0 31-20 50-46 62-26-12-46-31-46-62V52l46-17Z" className="art-glass" stroke="currentColor" strokeWidth="5" strokeLinejoin="round" />
      <path d="m150 66 30 13-30 13-30-13 30-13Z" className="art-glass" stroke="currentColor" strokeWidth="4" strokeLinejoin="round" />
      <path d="M133 89v12c0 6 34 6 34 0V89M180 79v18" stroke="currentColor" strokeWidth="4" strokeLinecap="round" />
      <circle cx="221" cy="44" r="8" className="art-dot-1" /><circle cx="76" cy="122" r="6" className="art-dot-2" />
    </svg>
  )
  if (theme === 'tools') return ( // règle et crayon croisés
    <svg viewBox="0 0 300 170" fill="none">
      <circle cx="150" cy="87" r="61" className="art-halo" />
      <g transform="rotate(-30 150 89)">
        <rect x="96" y="76" width="108" height="26" rx="4" className="art-glass" stroke="currentColor" strokeWidth="4" />
        <path d="M110 76v8M122 76v12M134 76v8M146 76v12M158 76v8M170 76v12M182 76v8M194 76v12" stroke="currentColor" strokeWidth="3" strokeLinecap="round" />
      </g>
      <g transform="rotate(30 150 89)">
        <rect x="100" y="80" width="100" height="18" rx="3" className="art-glass" stroke="currentColor" strokeWidth="4" />
        <path d="M200 80l16 9-16 9ZM114 80v18" className="art-glass" stroke="currentColor" strokeWidth="4" strokeLinejoin="round" />
      </g>
      <circle cx="224" cy="52" r="7" className="art-dot-1" /><circle cx="76" cy="124" r="6" className="art-dot-2" />
    </svg>
  )
  return ( // mortier posé sur un livre
    <svg viewBox="0 0 300 170" fill="none">
      <circle cx="150" cy="87" r="61" className="art-halo" />
      <path d="m150 44 46 20-46 20-46-20 46-20Z" className="art-glass" stroke="currentColor" strokeWidth="5" strokeLinejoin="round" />
      <path d="M122 78v18c0 8 56 8 56 0V78M196 64v28" stroke="currentColor" strokeWidth="4" strokeLinecap="round" />
      <path d="M104 112c16-6 32-6 46 2 14-8 30-8 46-2v22c-16-6-32-6-46 2-14-8-30-8-46-2v-22ZM150 114v22" className="art-glass" stroke="currentColor" strokeWidth="4" strokeLinejoin="round" />
      <circle cx="196" cy="96" r="5" className="art-dot-1" /><circle cx="80" cy="60" r="6" className="art-dot-2" />
    </svg>
  )
}

export function LearnerCoursesPage({ user, onLogout }: LearnerCoursesPageProps) {
  const [courses, setCourses] = useState<Course[]>([])
  const [enrollments, setEnrollments] = useState<Enrollment[]>([])
  const [pagination, setPagination] = useState<PaginationMeta | null>(null)
  const [page, setPage] = useState(1)
  const [searchInput, setSearchInput] = useState('')
  const [debouncedSearch, setDebouncedSearch] = useState('')
  const [priceFilter, setPriceFilter] = useState<CoursePriceFilter>('all')
  const [loading, setLoading] = useState(true)
  const [feedback, setFeedback] = useState<string | null>(null)

  useEffect(() => {
    const timer = window.setTimeout(() => {
      setDebouncedSearch(searchInput.trim())
      setPage(1)
    }, 300)
    return () => window.clearTimeout(timer)
  }, [searchInput])

  useEffect(() => {
    let cancelled = false
    const searchParam = debouncedSearch ? `&search=${encodeURIComponent(debouncedSearch)}` : ''
    const priceParam = priceFilter !== 'all' ? `&price_filter=${priceFilter}` : ''

    Promise.resolve()
      .then(() => {
        if (!cancelled) {
          setLoading(true)
          setFeedback(null)
        }
        return Promise.all([
          apiRequestFull<Course[], PaginationMeta>(`/api/courses/catalogue?page=${page}&limit=6${searchParam}${priceParam}`),
          apiFetch<Enrollment[]>('/api/enrollments/me'),
        ])
      })
      .then(async ([catalogueResponse, enrollmentList]) => {
        if (cancelled) return
        const publishedCourses = catalogueResponse.data
        setPagination(catalogueResponse.meta ?? null)
        const coursesWithDetails = await Promise.all(
          publishedCourses.map(async (course) => {
            try {
              return await apiFetch<Course>(`/api/courses/${course.id}`)
            } catch {
              return course
            }
          }),
        )
        if (cancelled) return
        setCourses(coursesWithDetails)
        setEnrollments(enrollmentList)
      })
      .catch((error: unknown) => {
        if (!cancelled) {
          setFeedback(error instanceof Error ? error.message : 'Impossible de charger le catalogue.')
        }
      })
      .finally(() => {
        if (!cancelled) setLoading(false)
      })

    return () => {
      cancelled = true
    }
  }, [page, debouncedSearch, priceFilter])

  const enrollmentByCourseId = new Map<string, Enrollment>()
  for (const enrollment of enrollments) {
    enrollmentByCourseId.set(enrollment.course_id, enrollment)
  }
  const activeEnrollment = enrollments.find((enrollment) => enrollment.status === 'ACTIVE')
  const activeCourse = activeEnrollment
    ? courses.find((course) => course.id === activeEnrollment.course_id) ?? activeEnrollment.course
    : undefined
  const completedCount = enrollments.filter((enrollment) => enrollment.status === 'COMPLETED').length

  return (
    <AppShell
      user={user}
      onLogout={onLogout}
      spaceLabel="Espace apprenant"
      localNav={[{ label: 'Catalogue', to: '/learner/courses' }, { label: 'Mes inscriptions', to: '/learner/enrollments' }]}
    >
      <WorkspaceHero
        variant="learner"
        eyebrow="Votre espace apprenant"
        title="Apprenez à votre rythme"
        description={`Bonjour ${user.name.split(/\s+/)[0]}, explorez les formations disponibles et reprenez facilement votre parcours.`}
        stats={[
          { label: 'Formations', value: loading ? '…' : pagination?.total ?? courses.length, detail: 'au catalogue' },
          { label: 'Inscriptions', value: loading ? '…' : enrollments.length, detail: 'dans votre parcours' },
          { label: 'Terminées', value: loading ? '…' : completedCount, detail: 'bravo pour le chemin parcouru' },
        ]}
      />

      {feedback && <div className="callout callout--bad mb-3" role="alert"><p>{feedback}</p></div>}

      {activeCourse && activeEnrollment && (
        <section className="focus-block mb-3" aria-labelledby="active-course-title">
          <div>
            <p className="focus-block__label">Votre cours en cours</p>
            <h2 className="focus-block__title" id="active-course-title">{activeCourse.title}</h2>
            <p className="focus-block__meta">{activeCourse.teacher?.name ?? 'Formateur'}</p>
          </div>
          <div className="focus-block__side">
            <p className="focus-block__field"><strong>Inscription</strong>En cours</p>
            <p className="focus-block__field">
              <strong>Depuis le</strong>
              {new Date(activeEnrollment.enrolled_at).toLocaleDateString('fr-FR', {
                day: '2-digit', month: 'short', year: 'numeric',
              })}
            </p>
          </div>
        </section>
      )}

      <div className="section-head">
        <h2>Cours publiés</h2>
        <CourseSearchBar
          value={searchInput}
          onChange={setSearchInput}
          priceFilter={priceFilter}
          onPriceFilterChange={(next) => { setPriceFilter(next); setPage(1) }}
          countLabel={loading ? 'Chargement…' : `${pagination?.total ?? courses.length} cours`}
        />
      </div>

      <div className="course-grid">
        {loading && [0, 1, 2].map((item) => <div className="course-card-skeleton" key={item} aria-hidden="true"><span /><span /><span /></div>)}
        {courses.map((course) => {
          const enrollment = enrollmentByCourseId.get(course.id)
          const teacherName = course.teacher?.name ?? 'Formateur non renseigné'
          const theme = getCourseTheme(course.title)
          const moduleCount = course.modules?.length ?? 0
          const lessonCount = course.modules?.reduce((count, module) => count + (module.lessons?.length ?? 0), 0) ?? 0

          return (
            <article className={`course-card course-card--${theme.name}`} key={course.id}>
              <div className={`course-card__visual course-card__visual--${theme.name}`} aria-hidden="true">
                <span className="course-card__visual-label">Cours en ligne</span>
                <CourseArtwork theme={theme.name} />
                <span className={`course-price-pill ${(course.price ?? 0) === 0 ? 'course-price-pill--free' : 'course-price-pill--paid'}`}>
                  {(course.price ?? 0) === 0 ? 'Gratuit' : `${Number(course.price).toLocaleString('fr-FR')} FCFA`}
                </span>
                <span className="course-card__visual-spark course-card__visual-spark--one" />
                <span className="course-card__visual-spark course-card__visual-spark--two" />
              </div>
              <div className="course-card__body">
                <div className="course-card__status">
                  <span className={`course-category course-category--${theme.name}`}>{theme.label}</span>
                  {enrollment ? (
                    <span className={`badge ${enrollment.status === 'COMPLETED' ? 'badge--completed' : 'badge--active'}`}>
                      {enrollment.status === 'COMPLETED' ? 'Terminé' : 'En cours'}
                    </span>
                  ) : (
                    <span className="badge badge--neutral badge--plain">Disponible</span>
                  )}
                </div>
                <h3>{course.title}</h3>
                <p className="course-card__description">
                  {course.description || 'Aucune description disponible.'}
                </p>
                <div className="course-card__meta" aria-label="Contenu du cours">
                  <span><strong>{moduleCount}</strong> modules</span>
                  <span><strong>{lessonCount}</strong> leçons</span>
                </div>
                <div className="course-card__footer">
                  <span className="course-instructor">
                    <span className="course-instructor__avatar">
                      {teacherName.split(/\s+/).map((part) => part[0]).slice(0, 2).join('').toUpperCase()}
                    </span>
                    {teacherName}
                  </span>
                  <Link className="course-card__availability" to={`/learner/courses/${course.id}`}>{enrollment ? 'Continuer le cours →' : 'Découvrir →'}</Link>
                </div>
              </div>
            </article>
          )
        })}
      </div>

      <Pagination meta={pagination} onPageChange={setPage} />

      {!loading && !feedback && courses.length === 0 && (
        <div className="course-empty"><span className="course-empty__icon" aria-hidden="true">✦</span><strong>Le catalogue se prépare</strong><p>Aucun cours publié à afficher pour le moment. Revenez bientôt découvrir les prochaines formations.</p></div>
      )}
    </AppShell>
  )
}
