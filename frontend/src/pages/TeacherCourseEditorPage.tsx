import { useEffect, useState, type FormEvent } from 'react'
import { Link, useLocation, useNavigate, useParams } from 'react-router-dom'
import { AppShell } from '../components/AppShell'
import { Modal } from '../components/Modal'
import { apiFetch } from '../services/api'
import type { Course, CourseLesson, CourseModule, User } from '../types'

const COURSE_STEPS = ['Informations', 'Programme', 'Publication']

export function TeacherCourseEditorPage({ user, onLogout }: { user: User; onLogout: () => Promise<void> }) {
  const { courseId } = useParams()
  const navigate = useNavigate()
  const location = useLocation()
  const [course, setCourse] = useState<Course | null>(null)
  const [step, setStep] = useState(() => (location.state as { wizardStep?: number } | null)?.wizardStep ?? 1)
  const [title, setTitle] = useState('')
  const [description, setDescription] = useState('')
  const [price, setPrice] = useState('0')
  const [moduleTitle, setModuleTitle] = useState('')
  const [lessonModule, setLessonModule] = useState('')
  const [lessonTitle, setLessonTitle] = useState('')
  const [lessonContent, setLessonContent] = useState('')
  const [showModuleModal, setShowModuleModal] = useState(false)
  const [showLessonModal, setShowLessonModal] = useState(false)
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  useEffect(() => {
    if (!courseId) return
    let alive = true
    apiFetch<Course>(`/api/courses/${courseId}`)
      .then((item) => { if (alive) { setCourse(item); setTitle(item.title); setDescription(item.description ?? ''); setPrice(String(item.price ?? 0)) } })
      .catch((caught: unknown) => { if (alive) setError(caught instanceof Error ? caught.message : 'Impossible de charger le cours.') })
    return () => { alive = false }
  }, [courseId])

  const goToStep = (nextStep: number) => {
    setError('')
    setStep(nextStep)
  }

  const saveInformation = async () => {
    const cleanTitle = title.trim()
    const parsedPrice = Number(price)
    if (cleanTitle.length < 2) {
      setError('Le titre du cours doit contenir au moins 2 caractères.')
      return
    }
    if (!Number.isInteger(parsedPrice) || parsedPrice < 0) {
      setError('Le prix doit être un entier positif ou nul (0 pour gratuit).')
      return
    }
    setBusy(true); setError('')
    try {
      if (courseId) {
        const updated = await apiFetch<Course>(`/api/courses/${courseId}`, { method: 'PATCH', body: JSON.stringify({ title: cleanTitle, description: description.trim(), price: parsedPrice }) })
        setCourse(updated)
        setStep(2)
      } else {
        const created = await apiFetch<Course>('/api/courses', { method: 'POST', body: JSON.stringify({ title: cleanTitle, description: description.trim(), price: parsedPrice }) })
        setCourse(created)
        setStep(2)
        navigate(`/teacher/courses/${created.id}/edit`, { replace: true, state: { wizardStep: 2 } })
      }
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : 'Impossible d’enregistrer le cours.')
    } finally { setBusy(false) }
  }

  const addModule = async (event: FormEvent) => {
    event.preventDefault()
    if (!courseId || busy) return
    const cleanTitle = moduleTitle.trim()
    if (cleanTitle.length < 2) {
      setError('Le nom du module doit contenir au moins 2 caractères.')
      return
    }
    setBusy(true); setError('')
    try {
      const added = await apiFetch<CourseModule>(`/api/courses/${courseId}/modules`, { method: 'POST', body: JSON.stringify({ title: cleanTitle }) })
      setCourse((current) => current ? { ...current, modules: [...(current.modules ?? []), added] } : current)
      setLessonModule((current) => current || added.id)
      setModuleTitle(''); setShowModuleModal(false)
    } catch (caught) { setError(caught instanceof Error ? caught.message : 'Impossible d’ajouter le module.') }
    finally { setBusy(false) }
  }

  const addLesson = async (event: FormEvent) => {
    event.preventDefault()
    if (busy) return
    if (!lessonModule) {
      setError('Sélectionnez le module auquel rattacher cette leçon.')
      return
    }
    const cleanTitle = lessonTitle.trim()
    if (cleanTitle.length < 2) {
      setError('Le titre de la leçon doit contenir au moins 2 caractères.')
      return
    }
    setBusy(true); setError('')
    try {
      const added = await apiFetch<CourseLesson>(`/api/courses/modules/${lessonModule}/lessons`, { method: 'POST', body: JSON.stringify({ title: cleanTitle, content: lessonContent.trim() }) })
      setCourse((current) => current ? { ...current, modules: current.modules?.map((item) => item.id === lessonModule ? { ...item, lessons: [...(item.lessons ?? []), added] } : item) } : current)
      setLessonTitle(''); setLessonContent(''); setShowLessonModal(false)
    } catch (caught) { setError(caught instanceof Error ? caught.message : 'Impossible d’ajouter la leçon.') }
    finally { setBusy(false) }
  }

  const publish = async () => {
    if (!courseId) return
    setBusy(true); setError('')
    try {
      const updated = await apiFetch<Course>(`/api/courses/${courseId}/publish`, { method: 'POST' })
      setCourse(updated); setStep(3)
    } catch (caught) { setError(caught instanceof Error ? caught.message : 'Publication impossible.') }
    finally { setBusy(false) }
  }

  const totalLessons = course?.modules?.reduce((total, module) => total + (module.lessons?.length ?? 0), 0) ?? 0

  return <AppShell user={user} onLogout={onLogout} spaceLabel="Espace formateur" localNav={[{ label: 'Mes cours', to: '/teacher/courses' }, { label: 'Inscriptions', to: '/teacher/enrollments' }]} wide>
    <Link to="/teacher/courses" className="back-link">← Retour à mes cours</Link>
    <div className="page-head"><div><h1 className="page-head__title">{courseId ? 'Préparer le cours' : 'Créer un cours'}</h1><p className="page-head__meta">Progressez étape par étape, vous pourrez modifier le brouillon plus tard.</p></div></div>
    {error && <div className="callout callout--bad mb-3" role="alert"><p>{error}</p></div>}

    <section className="panel course-wizard">
      <ol className="wizard-steps" aria-label="Étapes de création du cours">
        {COURSE_STEPS.map((label, index) => {
          const stepNum = index + 1
          const isCurrent = step === stepNum
          const isComplete = step > stepNum
          const canJump = stepNum === 1 || Boolean(courseId)
          return (
            <li key={label} aria-current={isCurrent ? 'step' : undefined} className={isCurrent ? 'is-current' : isComplete ? 'is-complete' : ''}>
              <button type="button" className="wizard-step-btn" disabled={!canJump || isCurrent} onClick={() => goToStep(stepNum)}>
                <span className="wizard-step-num" aria-hidden="true">{isComplete ? '✓' : stepNum}</span>
                <span className="wizard-step-meta">
                  <small>Étape {stepNum}</small>
                  <strong>{label}</strong>
                </span>
              </button>
            </li>
          )
        })}
      </ol>

      {step === 1 && <div className="wizard-content">
        <div className="wizard-heading"><span className="wizard-kicker">ÉTAPE 1 SUR 3</span><h2>Présenter votre cours</h2><p>Donnez aux apprenants les informations essentielles pour comprendre votre formation.</p></div>
        <div className="wizard-body-grid">
          <form className="form wizard-main" onSubmit={(event) => { event.preventDefault(); void saveInformation() }} noValidate>
            <div className="field"><label className="field__label" htmlFor="course-title">Titre du cours</label><input className="input input--large" id="course-title" required minLength={2} maxLength={190} placeholder="Ex. Développer une interface avec React" value={title} onChange={(event) => setTitle(event.target.value)} /><small className="field__hint">Choisissez un titre clair et facile à reconnaître.</small></div>
            <div className="field"><label className="field__label" htmlFor="course-description">Description</label><textarea className="input" id="course-description" rows={7} placeholder="Présentez les objectifs, les notions abordées et les compétences acquises…" value={description} onChange={(event) => setDescription(event.target.value)} /><small className="field__hint">Une bonne description aide les apprenants à choisir votre cours.</small></div>
            <div className="field"><label className="field__label" htmlFor="course-price">Prix (FCFA)</label><input className="input" id="course-price" type="number" min={0} step={500} value={price} onChange={(event) => setPrice(event.target.value)} /><small className="field__hint">Laissez 0 pour proposer un cours gratuit.</small></div>
            <div className="wizard-actions"><div className="wizard-actions__end"><button className="btn btn--primary" disabled={busy}>{busy ? 'Enregistrement…' : courseId ? 'Enregistrer et continuer' : 'Créer le brouillon et continuer'}</button></div></div>
          </form>
          <aside className="wizard-aside"><span className="wizard-aside__icon" aria-hidden="true">01</span><h3>Un cours bien présenté</h3><p>Un titre précis et une description utile donnent envie de découvrir le programme.</p><div className="wizard-tip"><strong>À garder en tête</strong><span>Vous pourrez compléter le contenu et modifier ces informations avant la publication.</span></div></aside>
        </div>
      </div>}

      {step === 2 && <div className="wizard-content">
        <div className="wizard-heading"><span className="wizard-kicker">ÉTAPE 2 SUR 3</span><h2>Organiser le programme</h2><p>Structurez votre cours en modules et ajoutez les leçons qui les composent.</p></div>
        <section className="course-outline-summary">
          <div className="course-outline-summary__head">
            <div className="flex gap-2" style={{ alignItems: 'center' }}>
              <h3>Votre programme</h3>
              <span className="selection-count">{course?.modules?.length ?? 0}</span>
            </div>
            {courseId && (
              <div className="flex gap-2">
                <button type="button" className="btn btn--secondary btn--sm" onClick={() => setShowModuleModal(true)}>+ Ajouter un module</button>
                <button type="button" className="btn btn--primary btn--sm" disabled={!course?.modules?.length} onClick={() => setShowLessonModal(true)}>+ Ajouter une leçon</button>
              </div>
            )}
          </div>
          {course?.modules?.length ? <ol className="editor-outline">{course.modules.map((module) => <li key={module.id}><strong>{module.title}</strong><ul>{module.lessons?.length ? module.lessons.map((lesson) => <li key={lesson.id}>{lesson.title}</li>) : <li className="text-muted">Aucune leçon pour le moment</li>}</ul></li>)}</ol> : <div className="wizard-empty"><strong>Votre programme est vide</strong><span>Commencez par créer un module, puis ajoutez ses leçons.</span></div>}
        </section>

        <Modal open={showModuleModal} onClose={() => setShowModuleModal(false)} title="Ajouter un module" subtitle="Un module regroupe plusieurs leçons." size="sm">
          <form className="form" onSubmit={(event) => void addModule(event)} noValidate>
            <div className="field"><label className="field__label" htmlFor="module-title">Nom du module</label><input className="input" id="module-title" required minLength={2} placeholder="Ex. Les bases de React" value={moduleTitle} onChange={(event) => setModuleTitle(event.target.value)} /></div>
            <div className="modal__actions"><button type="button" className="btn btn--ghost" onClick={() => setShowModuleModal(false)}>Annuler</button><button className="btn btn--primary" disabled={busy}>{busy ? 'Ajout…' : 'Ajouter le module'}</button></div>
          </form>
        </Modal>

        <Modal open={showLessonModal} onClose={() => setShowLessonModal(false)} title="Ajouter une leçon" subtitle="Rattachez la leçon à un module." size="md">
          <form className="form" onSubmit={(event) => void addLesson(event)} noValidate>
            <div className="field"><label className="field__label" htmlFor="lesson-module">Module</label><select className="input" id="lesson-module" required value={lessonModule} onChange={(event) => setLessonModule(event.target.value)} disabled={!course?.modules?.length}><option value="">{course?.modules?.length ? 'Choisir un module' : 'Créez d’abord un module'}</option>{course?.modules?.map((module) => <option key={module.id} value={module.id}>{module.title}</option>)}</select></div>
            <div className="field"><label className="field__label" htmlFor="lesson-title">Titre de la leçon</label><input className="input" id="lesson-title" required minLength={2} placeholder="Ex. Installer et configurer React" value={lessonTitle} onChange={(event) => setLessonTitle(event.target.value)} /></div>
            <div className="field"><label className="field__label" htmlFor="lesson-content">Contenu de la leçon</label><textarea className="input" id="lesson-content" rows={5} placeholder="Décrivez les notions et les activités…" value={lessonContent} onChange={(event) => setLessonContent(event.target.value)} /></div>
            <div className="modal__actions"><button type="button" className="btn btn--ghost" onClick={() => setShowLessonModal(false)}>Annuler</button><button className="btn btn--primary" disabled={busy || !course?.modules?.length}>{busy ? 'Ajout…' : 'Ajouter la leçon'}</button></div>
          </form>
        </Modal>

        <div className="wizard-actions"><button type="button" className="btn btn--secondary" onClick={() => goToStep(1)}>Précédent</button><div className="wizard-actions__end"><button type="button" className="btn btn--primary" onClick={() => goToStep(3)}>Continuer</button></div></div>
      </div>}

      {step === 3 && <div className="wizard-content">
        <div className="wizard-heading"><span className="wizard-kicker">ÉTAPE 3 SUR 3</span><h2>Vérifier et publier</h2><p>Relisez les informations avant de rendre le cours disponible aux apprenants.</p></div>
        <div className="wizard-body-grid">
          <div className="wizard-main">
            <dl className="course-review">
              <div><dt>Titre</dt><dd>{course?.title ?? title}</dd></div>
              <div><dt>Description</dt><dd>{course?.description || description || 'Aucune description'}</dd></div>
              <div><dt>Programme</dt><dd>{course?.modules?.length ?? 0} module(s), {totalLessons} leçon(s)</dd></div>
              <div><dt>État</dt><dd><span className={`badge ${course?.status === 'PUBLISHED' ? 'badge--ok' : 'badge--draft'}`}>{course?.status === 'PUBLISHED' ? 'Publié' : 'Brouillon'}</span></dd></div>
            </dl>
          </div>
          <aside className="wizard-aside wizard-aside--confirm">
            <span className="wizard-aside__icon" aria-hidden="true">{course?.status === 'PUBLISHED' ? '✓' : '03'}</span>
            <h3>{course?.status === 'PUBLISHED' ? 'Cours publié' : 'Prêt pour la publication'}</h3>
            <p>{course?.status === 'PUBLISHED' ? 'Votre formation est visible dans le catalogue par les apprenants.' : 'Une fois publié, votre cours apparaîtra dans le catalogue des formations.'}</p>
            <div className="wizard-aside__stat"><strong>{totalLessons}</strong><span>leçon(s) prête(s)</span></div>
          </aside>
        </div>
        <div className="wizard-actions">
          <button type="button" className="btn btn--secondary" onClick={() => goToStep(2)}>Modifier le programme</button>
          <div className="wizard-actions__end">
            <button type="button" className="btn btn--secondary" onClick={() => goToStep(1)}>Modifier les informations</button>
            {course?.status === 'PUBLISHED'
              ? <Link className="btn btn--primary" to="/teacher/courses">Terminer</Link>
              : <button type="button" className="btn btn--primary" onClick={() => void publish()} disabled={busy}>{busy ? 'Publication…' : 'Publier le cours'}</button>}
          </div>
        </div>
      </div>}
    </section>
  </AppShell>
}
