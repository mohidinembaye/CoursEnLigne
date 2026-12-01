import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { AppShell } from '../components/AppShell'
import { CourseSearchBar } from '../components/CourseSearchBar'
import { WorkspaceHero } from '../components/WorkspaceHero'
import { apiFetch } from '../services/api'
import type { Course, CoursePriceFilter, User } from '../types'
import { CourseArtwork, getCourseTheme } from './LearnerCoursesPage'

interface TeacherCoursesPageProps {
  user: User
  onLogout: () => Promise<void>
}

export function TeacherCoursesPage({ user, onLogout }: TeacherCoursesPageProps) {
  const [courses, setCourses] = useState<Course[]>([])
  const [searchQuery, setSearchQuery] = useState('')
  const [priceFilter, setPriceFilter] = useState<CoursePriceFilter>('all')
  const [loading, setLoading] = useState(true)
  const [message, setMessage] = useState<string | null>(null)

  useEffect(() => {
    let cancelled = false

    apiFetch<Course[]>('/api/courses?page=1&limit=50')
      .then(async (list) => {
        const coursesWithDetails = await Promise.all(
          list.map(async (course) => {
            try {
              return await apiFetch<Course>(`/api/courses/${course.id}`)
            } catch {
              return course
            }
          }),
        )
        if (!cancelled) setCourses(coursesWithDetails)
      })
      .catch((error: unknown) => {
        if (!cancelled) {
          setMessage(error instanceof Error ? error.message : 'Erreur lors du chargement des cours.')
        }
      })
      .finally(() => {
        if (!cancelled) setLoading(false)
      })

    return () => {
      cancelled = true
    }
  }, [user.id])

  const publishedCount = courses.filter((course) => course.status === 'PUBLISHED').length
  const draftCount = courses.filter((course) => course.status === 'DRAFT').length
  const normalizedSearch = searchQuery.trim().toLowerCase()
  const filteredCourses = courses.filter((course) => {
    const price = course.price ?? 0
    if (priceFilter === 'free' && price !== 0) return false
    if (priceFilter === 'paid' && price <= 0) return false
    if (!normalizedSearch) return true
    return (
      course.title.toLowerCase().includes(normalizedSearch) ||
      (course.description?.toLowerCase().includes(normalizedSearch) ?? false)
    )
  })

  return (
    <AppShell
      user={user}
      onLogout={onLogout}
      spaceLabel="Espace formateur"
      localNav={[{ label: 'Mes cours', to: '/teacher/courses' }, { label: 'Inscriptions', to: '/teacher/enrollments' }]}
      wide
    >
      <WorkspaceHero
        variant="teacher"
        eyebrow="Votre espace formateur"
        title="Mes cours"
        description={`Bonjour ${user.name.split(/\s+/)[0]}, retrouvez en un coup d’œil vos formations et leur état de publication.`}
        stats={[
          { label: 'Cours', value: loading ? '…' : courses.length, detail: 'dans cette vue' },
          { label: 'Publiés', value: loading ? '…' : publishedCount, detail: 'visibles au catalogue' },
          { label: 'Brouillons', value: loading ? '…' : draftCount, detail: 'en préparation' },
        ]}
      />

      <div className="flex justify-end mb-3"><Link className="btn btn--primary" to="/teacher/courses/new">Nouveau cours</Link></div>

      {message && <div className="callout callout--bad mb-3" role="alert"><p>{message}</p></div>}

      <section className="workspace-section" aria-label="Liste des cours du formateur">
        <div className="section-head">
          <div>
            <h2>Votre programme</h2>
            <p className="text-muted">Modules, leçons et état de publication</p>
          </div>
          <CourseSearchBar
            value={searchQuery}
            onChange={setSearchQuery}
            priceFilter={priceFilter}
            onPriceFilterChange={setPriceFilter}
            countLabel={loading ? 'Chargement' : `${filteredCourses.length} cours`}
          />
        </div>

        <div className="course-grid">
          {loading && [0, 1, 2].map((item) => (
            <div className="course-card-skeleton" key={item} aria-hidden="true">
              <span /><span /><span />
            </div>
          ))}

          {!loading && filteredCourses.map((course) => {
            const theme = getCourseTheme(course.title)
            const moduleCount = course.modules?.length ?? 0
            const lessonCount = course.modules?.reduce((count, module) => count + (module.lessons?.length ?? 0), 0) ?? 0
            const createdDate = new Date(course.created_at).toLocaleDateString('fr-FR', {
              day: '2-digit',
              month: 'short',
              year: 'numeric',
            })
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
                    {course.status === 'PUBLISHED' ? (
                      <span className="badge badge--published badge--plain">Publié</span>
                    ) : course.status === 'DRAFT' ? (
                      <span className="badge badge--draft badge--plain">Brouillon</span>
                    ) : (
                      <span className="badge badge--neutral badge--plain">{course.status}</span>
                    )}
                  </div>

                  <h3>{course.title}</h3>
                  <p className="course-card__description">{course.description || 'Aucune description disponible.'}</p>

                  <div className="course-card__meta" aria-label="Contenu du cours">
                    <span>{moduleCount} module(s) · {lessonCount} leçon(s)</span>
                    <span>· Créé le {createdDate}</span>
                  </div>

                  <div className="course-card__footer">
                    <Link className="btn btn--ghost btn--sm" to="/teacher/enrollments">Inscriptions</Link>
                    <Link className="course-card__availability" to={`/teacher/courses/${course.id}/edit`}>Modifier →</Link>
                  </div>
                </div>
              </article>
            )
          })}

          {!loading && !message && filteredCourses.length === 0 && (
            <div className="course-empty">
              <p>{normalizedSearch ? `Aucun cours ne correspond à « ${searchQuery.trim()} ».` : 'Aucun cours associé à ce compte formateur.'}</p>
              {!normalizedSearch && (
                <Link className="btn btn--primary btn--sm mt-2" to="/teacher/courses/new">Créer mon premier cours</Link>
              )}
            </div>
          )}
        </div>
      </section>
    </AppShell>
  )
}
