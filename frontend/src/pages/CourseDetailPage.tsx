import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { AppShell } from '../components/AppShell'
import { apiFetch } from '../services/api'
import type { Course, Enrollment, User } from '../types'

export function CourseDetailPage({ user, onLogout }: { user: User; onLogout: () => Promise<void> }) {
  const { courseId = '' } = useParams()
  const [course, setCourse] = useState<Course | null>(null)
  const [enrollment, setEnrollment] = useState<Enrollment | null>(null)
  const [completedLessons, setCompletedLessons] = useState<Record<string, boolean>>({})
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  useEffect(() => {
    let alive = true
    Promise.all([apiFetch<Course>(`/api/courses/${courseId}`), apiFetch<Enrollment[]>('/api/enrollments/me')])
      .then(([item, enrollments]) => {
        if (!alive) return
        setCourse(item)
        const found = enrollments.find((entry) => entry.course_id === courseId) ?? null
        setEnrollment(found)
        const initialProgress: Record<string, boolean> = {}
        for (const lp of found?.lesson_progress ?? []) {
          if (lp.is_completed) initialProgress[lp.lesson_id] = true
        }
        setCompletedLessons(initialProgress)
      })
      .catch((e: unknown) => { if (alive) setError(e instanceof Error ? e.message : 'Impossible de charger le cours.') })
    return () => { alive = false }
  }, [courseId])
  const enroll = async () => { setBusy(true); setError(''); try { const result = await apiFetch<Enrollment>(`/api/courses/${courseId}/enroll`, { method: 'POST' }); setEnrollment(result) } catch (e) { setError(e instanceof Error ? e.message : 'Inscription impossible.') } finally { setBusy(false) } }
  const markLesson = async (lessonId: string) => {
    if (!enrollment) return
    const nextCompleted = !completedLessons[lessonId]
    setError('')
    try {
      await apiFetch(`/api/enrollments/${enrollment.id}/lessons/${lessonId}/progress`, {
        method: 'PUT',
        body: JSON.stringify({ is_completed: nextCompleted }),
      })
      setCompletedLessons((curr) => ({ ...curr, [lessonId]: nextCompleted }))
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Impossible d’enregistrer la progression.')
    }
  }
  const allLessons = course?.modules?.flatMap((m) => m.lessons ?? []) ?? []
  const totalLessons = allLessons.length
  const completedCount = allLessons.filter((l) => completedLessons[l.id]).length
  const progressPct = totalLessons ? Math.round((completedCount / totalLessons) * 100) : 0
  return <AppShell user={user} onLogout={onLogout} spaceLabel="Espace apprenant" localNav={[{ label: 'Catalogue', to: '/learner/courses' }, { label: 'Mes inscriptions', to: '/learner/enrollments' }]}>
    <Link to="/learner/courses" className="back-link">← Retour au catalogue</Link>
    {error && <div className="callout callout--bad mb-3" role="alert"><p>{error}</p></div>}
    {!course ? <section className="panel">Chargement du cours…</section> : <>
      <div className="page-head"><div><p className="home-eyebrow">FORMATION</p><h1 className="page-head__title">{course.title}</h1><p className="page-head__meta">{course.teacher?.name ? `Par ${course.teacher.name} · ` : ''}{course.modules?.length ?? 0} modules · {totalLessons} leçons · {(course.price ?? 0) === 0 ? 'Gratuit' : `${Number(course.price).toLocaleString('fr-FR')} FCFA`}</p></div>{enrollment ? <span className="badge badge--ok">Inscrit</span> : (course.price ?? 0) === 0 ? <button className="btn btn--primary" onClick={() => void enroll()} disabled={busy}>{busy ? 'Inscription…' : 'S’inscrire au cours'}</button> : <span className="course-price-inline course-price-inline--paid">{Number(course.price).toLocaleString('fr-FR')} FCFA</span>}</div>
      <div className="split"><section><div className="panel mb-3"><h2>À propos du cours</h2><p>{course.description || 'Aucune description disponible.'}</p></div><section className="panel"><h2 className="mb-2">Programme</h2>{course.modules?.length ? course.modules.map((module, index) => <details className="lesson-module" key={module.id} open={index === 0}><summary><strong>{index + 1}. {module.title}</strong><span>{module.lessons?.length ?? 0} leçon(s)</span></summary>{module.description && <p>{module.description}</p>}<ul className="lesson-list">{module.lessons?.map((lesson) => <li key={lesson.id}><div><strong>{lesson.title}</strong>{lesson.content && <p>{lesson.content}</p>}</div>{enrollment && <button className={`btn btn--sm ${completedLessons[lesson.id] ? 'btn--primary' : 'btn--secondary'}`} onClick={() => void markLesson(lesson.id)}>{completedLessons[lesson.id] ? 'Terminée ✓' : 'Marquer comme terminée'}</button>}</li>)}</ul></details>) : <p>Le programme de ce cours sera bientôt disponible.</p>}</section></section><aside className="panel"><h2>Votre inscription</h2><p>{enrollment ? 'Vous êtes inscrit à ce cours. Votre progression est enregistrée au fil des leçons.' : (course.price ?? 0) > 0 ? `Ce cours est proposé au tarif de ${Number(course.price).toLocaleString('fr-FR')} FCFA. L’inscription est validée par le formateur ou l’administration.` : 'Inscrivez-vous gratuitement pour accéder au suivi de votre progression.'}</p>{enrollment && <div className="course-progress"><div className="course-progress__head"><span>Progression ({completedCount}/{totalLessons})</span><span>{progressPct}%</span></div><div className="course-progress__track" role="progressbar" aria-valuenow={progressPct} aria-valuemin={0} aria-valuemax={100}><div className="course-progress__fill" style={{ width: `${progressPct}%` }} /></div></div>}{enrollment ? <Link className="btn btn--secondary btn--full mt-3" to="/learner/enrollments">Voir mes inscriptions</Link> : (course.price ?? 0) === 0 ? <button className="btn btn--primary btn--full mt-2" onClick={() => void enroll()} disabled={busy}>S’inscrire</button> : null}</aside></div>
    </>}
  </AppShell>
}
