import { useEffect, useState } from 'react'
import { AppShell } from '../components/AppShell'
import { apiFetch } from '../services/api'
import type { Course, User } from '../types'

interface LearnerChoice { id: string; name: string }
interface EnrollmentRow { status: 'ACTIVE' | 'COMPLETED'; enrolled_at: string; completed_at: string | null; user?: { name: string } }

const ENROLLMENT_STEPS = ['Choisir un cours', 'Sélectionner les apprenants', 'Confirmer']

export function TeacherEnrollmentsPage({ user, onLogout }: { user: User; onLogout: () => Promise<void> }) {
  const [courses, setCourses] = useState<Course[]>([])
  const [selectedCourse, setSelectedCourse] = useState('')
  const [enrollments, setEnrollments] = useState<EnrollmentRow[]>([])
  const [search, setSearch] = useState('')
  const [matches, setMatches] = useState<LearnerChoice[]>([])
  const [selectedLearners, setSelectedLearners] = useState<LearnerChoice[]>([])
  const [step, setStep] = useState(1)
  const [loading, setLoading] = useState(true)
  const [searching, setSearching] = useState(false)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => {
    let alive = true
    apiFetch<Course[]>('/api/courses?page=1&limit=50')
      .then((list) => { if (alive) setCourses(list) })
      .catch((caught: unknown) => { if (alive) setError(caught instanceof Error ? caught.message : 'Impossible de charger les cours.') })
      .finally(() => { if (alive) setLoading(false) })
    return () => { alive = false }
  }, [])

  useEffect(() => {
    let alive = true
    if (!selectedCourse || search.trim().length < 2) return () => { alive = false }
    const timer = window.setTimeout(() => {
      setSearching(true)
      apiFetch<LearnerChoice[]>(`/api/courses/${selectedCourse}/learners?search=${encodeURIComponent(search.trim().toLowerCase())}`)
        .then((items) => { if (alive) setMatches(items) })
        .catch((caught: unknown) => { if (alive) setError(caught instanceof Error ? caught.message : 'Impossible de rechercher des apprenants.') })
        .finally(() => { if (alive) setSearching(false) })
    }, 250)
    return () => { alive = false; window.clearTimeout(timer) }
  }, [search, selectedCourse])

  useEffect(() => {
    let alive = true
    if (!selectedCourse) return () => { alive = false }
    apiFetch<EnrollmentRow[]>(`/api/courses/${selectedCourse}/enrollments`)
      .then((items) => { if (alive) setEnrollments(items) })
      .catch((caught: unknown) => { if (alive) setError(caught instanceof Error ? caught.message : 'Impossible de charger les inscriptions.') })
    return () => { alive = false }
  }, [selectedCourse])

  const submit = async () => {
    if (!selectedCourse || selectedLearners.length === 0) return
    setSaving(true); setError('')
    try {
      await apiFetch(`/api/enrollments/courses/${selectedCourse}/enrols`, {
        method: 'POST',
        body: JSON.stringify({ idcours: selectedCourse, etudiants: selectedLearners.map((learner) => learner.id) }),
      })
      setSelectedLearners([]); setSearch(''); setMatches([]); setStep(2)
      setEnrollments(await apiFetch<EnrollmentRow[]>(`/api/courses/${selectedCourse}/enrollments`))
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : 'Impossible d’inscrire ces apprenants.')
    } finally { setSaving(false) }
  }

  const goToStep = (nextStep: number) => {
    setError('')
    setStep(nextStep)
  }

  const continueStep = () => {
    setError('')
    if (step === 1 && !selectedCourse) { setError('Choisissez un cours pour continuer.'); return }
    if (step === 2 && selectedLearners.length === 0) { setError('Sélectionnez au moins un apprenant pour continuer.'); return }
    setStep((current) => Math.min(3, current + 1))
  }

  const changeCourse = (courseId: string) => {
    setSelectedCourse(courseId); setSelectedLearners([]); setSearch(''); setMatches([]); setEnrollments([]); setError('')
  }

  const availableMatches = matches.filter((item) => !selectedLearners.some((chosen) => chosen.id === item.id))
  const selectedCourseTitle = courses.find((course) => course.id === selectedCourse)?.title

  return <AppShell user={user} onLogout={onLogout} spaceLabel="Espace formateur" localNav={[{ label: 'Mes cours', to: '/teacher/courses' }, { label: 'Inscriptions', to: '/teacher/enrollments' }]} wide>
    <div className="page-head"><div><h1 className="page-head__title">Inscrire des apprenants</h1><p className="page-head__meta">Suivez les étapes pour ajouter des apprenants à l’un de vos cours.</p></div></div>
    {error && <div className="callout callout--bad mb-3" role="alert"><p>{error}</p></div>}
    <section className="panel enrollment-wizard">
      <ol className="wizard-steps" aria-label="Étapes d’inscription">
        {ENROLLMENT_STEPS.map((label, index) => {
          const stepNum = index + 1
          const isCurrent = step === stepNum
          const isComplete = step > stepNum
          const canJump = stepNum === 1 || (stepNum === 2 && Boolean(selectedCourse)) || (stepNum === 3 && Boolean(selectedCourse) && selectedLearners.length > 0)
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
      <div className="wizard-content">
        {step === 1 && <>
          <div className="wizard-heading"><span className="wizard-kicker">ÉTAPE 1 SUR 3</span><h2>Choisir un cours</h2><p>Sélectionnez l’un de vos cours pour commencer les inscriptions.</p></div>
          <div className="wizard-body-grid">
            <div className="wizard-main">
              <div className="field"><label className="field__label" htmlFor="course-select">Cours à compléter</label><select className="input input--large" id="course-select" value={selectedCourse} onChange={(event) => changeCourse(event.target.value)} disabled={loading || courses.length === 0}><option value="">{loading ? 'Chargement des cours…' : 'Choisir un cours'}</option>{courses.map((course) => <option key={course.id} value={course.id}>{course.title}</option>)}</select>{!loading && courses.length === 0 && <small className="field__hint">Aucun cours ne vous est attribué pour le moment.</small>}</div>
              {selectedCourse && <div className="selection-context"><span className="selection-context__label">Cours sélectionné</span><strong>{selectedCourseTitle}</strong><span>Vous pourrez encore changer ce choix à l’étape suivante.</span></div>}
            </div>
            <aside className="wizard-aside"><span className="wizard-aside__icon" aria-hidden="true">01</span><h3>Inscription par cours</h3><p>Vous pouvez ajouter plusieurs apprenants au même cours en une seule opération.</p><div className="wizard-aside__stat"><strong>{courses.length}</strong><span>cours disponibles</span></div></aside>
          </div>
        </>}

        {step === 2 && <>
          <div className="wizard-heading"><span className="wizard-kicker">ÉTAPE 2 SUR 3</span><h2>Sélectionner les apprenants</h2><p>Ajoutez une ou plusieurs personnes au cours sélectionné.</p></div>
          <div className="wizard-body-grid wizard-body-grid--selection">
            <div className="wizard-main">
              <div className="selected-course-banner"><span>COURS</span><strong>{selectedCourseTitle}</strong><button type="button" className="text-button" onClick={() => goToStep(1)}>Modifier</button></div>
              <div className="field mt-3"><label className="field__label" htmlFor="learner-search">Rechercher par nom</label><input className="input input--large" id="learner-search" type="search" autoComplete="off" placeholder="Ex. Awa Diop" minLength={2} value={search} onChange={(event) => { const next = event.target.value; setSearch(next); if (next.trim().length < 2) { setMatches([]); setSearching(false) } }} /><small className="field__hint">Saisissez au moins deux caractères pour afficher les apprenants disponibles.</small></div>
              {searching && <p className="text-muted mt-2">Recherche…</p>}
              {availableMatches.length > 0 && <ul className="learner-results" aria-label="Apprenants trouvés">{availableMatches.map((match) => <li key={match.id}><span className="learner-avatar" aria-hidden="true">{match.name.split(/\s+/).slice(0, 2).map((part) => part[0]).join('').toLocaleUpperCase('fr')}</span><strong>{match.name}</strong><button type="button" className="btn btn--secondary btn--sm" onClick={() => setSelectedLearners((current) => [...current, match])}>Ajouter <span aria-hidden="true">+</span></button></li>)}</ul>}
              {search.trim().length >= 2 && !searching && availableMatches.length === 0 && (
                matches.length > 0
                  ? <div className="wizard-empty"><strong>Tous les résultats sont déjà sélectionnés</strong><span>Affinez votre recherche ou passez à l’étape suivante.</span></div>
                  : <div className="wizard-empty"><strong>Aucun apprenant trouvé</strong><span>Essayez un autre nom ou une autre orthographe.</span></div>
              )}
            </div>
            <aside className="wizard-aside wizard-aside--selection">
              <div className="selected-learners__head"><div><span className="wizard-kicker">VOTRE SÉLECTION</span><h3>Apprenants</h3></div><span className="selection-count">{selectedLearners.length}</span></div>
              {selectedLearners.length ? <ul className="selected-learners__list">{selectedLearners.map((learner) => <li key={learner.id}><span className="learner-avatar" aria-hidden="true">{learner.name.split(/\s+/).slice(0, 2).map((part) => part[0]).join('').toLocaleUpperCase('fr')}</span><strong>{learner.name}</strong><button type="button" className="text-button" aria-label={`Retirer ${learner.name}`} onClick={() => setSelectedLearners((current) => current.filter((item) => item.id !== learner.id))}>×</button></li>)}</ul> : <div className="selection-placeholder"><span aria-hidden="true">＋</span><p>Les apprenants ajoutés apparaîtront ici.</p></div>}
              <p className="selection-footnote">Les comptes déjà inscrits à ce cours ne seront pas proposés.</p>
            </aside>
          </div>
        </>}

        {step === 3 && <>
          <div className="wizard-heading"><span className="wizard-kicker">ÉTAPE 3 SUR 3</span><h2>Vérifier l’inscription</h2><p>Confirmez le cours et les apprenants avant de valider.</p></div>
          <div className="wizard-body-grid">
            <div className="wizard-main">
              <div className="review-course"><span>COURS SÉLECTIONNÉ</span><h3>{selectedCourseTitle}</h3></div>
              <ul className="wizard-review-list">{selectedLearners.map((learner) => <li key={learner.id}><span className="learner-avatar" aria-hidden="true">{learner.name.split(/\s+/).slice(0, 2).map((part) => part[0]).join('').toLocaleUpperCase('fr')}</span><strong>{learner.name}</strong><span className="review-ready">À inscrire</span></li>)}</ul>
            </div>
            <aside className="wizard-aside wizard-aside--confirm"><span className="wizard-aside__icon" aria-hidden="true">✓</span><h3>Prêt à confirmer</h3><p>{selectedLearners.length} apprenant(s) seront inscrits à ce cours.</p><p>Cette action ajoutera les apprenants à votre liste de suivi.</p></aside>
          </div>
        </>}

        <div className="wizard-actions">
          {step > 1 && <button type="button" className="btn btn--secondary" onClick={() => goToStep(step - 1)}>Précédent</button>}
          <div className="wizard-actions__end">
            {step < 3 ? <button type="button" className="btn btn--primary" onClick={continueStep}>Continuer</button> : <button type="button" className="btn btn--primary" onClick={() => void submit()} disabled={saving}>{saving ? 'Inscription…' : `Confirmer · ${selectedLearners.length} apprenant(s)`}</button>}
          </div>
        </div>
      </div>
    </section>
    {selectedCourse && <section className="panel data-panel mt-3"><div className="data-panel__head"><div><h2>Apprenants inscrits</h2><p>Suivi des inscriptions au cours sélectionné.</p></div><span className="data-panel__count">{enrollments.length} inscrit(s)</span></div><div className="table-wrap"><table className="table"><thead><tr><th>Apprenant</th><th>Inscrit le</th><th>État</th></tr></thead><tbody>{enrollments.map((entry, index) => <tr key={`${entry.user?.name ?? 'apprenant'}-${entry.enrolled_at}-${index}`}><td>{entry.user?.name ?? 'Apprenant'}</td><td>{new Date(entry.enrolled_at).toLocaleDateString('fr-FR')}</td><td><span className={`badge ${entry.status === 'COMPLETED' ? 'badge--ok' : 'badge--neutral'}`}>{entry.status === 'COMPLETED' ? 'Terminé' : 'En cours'}</span></td></tr>)}{enrollments.length === 0 && <tr><td colSpan={3}>Aucune inscription pour ce cours.</td></tr>}</tbody></table></div></section>}
  </AppShell>
}
