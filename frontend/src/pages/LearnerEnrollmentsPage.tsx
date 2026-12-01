import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { AppShell } from '../components/AppShell'
import { CourseSearchBar } from '../components/CourseSearchBar'
import { apiFetch } from '../services/api'
import type { CoursePriceFilter, Enrollment, User } from '../types'

export function LearnerEnrollmentsPage({ user, onLogout }: { user: User; onLogout: () => Promise<void> }) {
  const [items, setItems] = useState<Enrollment[]>([])
  const [searchQuery, setSearchQuery] = useState('')
  const [priceFilter, setPriceFilter] = useState<CoursePriceFilter>('all')
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(true)
  useEffect(() => { let alive = true; apiFetch<Enrollment[]>('/api/enrollments/me').then((data) => { if (alive) setItems(data) }).catch((e: unknown) => { if (alive) setError(e instanceof Error ? e.message : 'Impossible de charger les inscriptions.') }).finally(() => { if (alive) setLoading(false) }); return () => { alive = false } }, [])
  const normalizedSearch = searchQuery.trim().toLowerCase()
  const filteredItems = items.filter((item) => {
    const price = item.course?.price ?? 0
    if (priceFilter === 'free' && price !== 0) return false
    if (priceFilter === 'paid' && price <= 0) return false
    if (!normalizedSearch) return true
    return (
      (item.course?.title?.toLowerCase().includes(normalizedSearch) ?? false) ||
      (item.course?.description?.toLowerCase().includes(normalizedSearch) ?? false)
    )
  })
  const active = filteredItems.filter((item) => item.status === 'ACTIVE')
  return <AppShell user={user} onLogout={onLogout} spaceLabel="Espace apprenant" localNav={[{ label: 'Catalogue', to: '/learner/courses' }, { label: 'Mes inscriptions', to: '/learner/enrollments' }]}>
    <div className="page-head"><div><h1 className="page-head__title">Mes inscriptions</h1><p className="page-head__meta">Retrouvez vos cours en cours et votre historique.</p></div><Link to="/learner/courses" className="btn btn--secondary">Parcourir le catalogue</Link></div>
    {error && <div className="callout callout--bad mb-3" role="alert"><p>{error}</p></div>}
    <div className="section-head mb-3">
      <h2>Vos cours</h2>
      <CourseSearchBar
        value={searchQuery}
        onChange={setSearchQuery}
        priceFilter={priceFilter}
        onPriceFilterChange={setPriceFilter}
        countLabel={loading ? 'Chargement…' : `${filteredItems.length} cours`}
      />
    </div>
    {active.length > 0 && <><h3 className="mb-2">En cours</h3><div className="course-grid mb-4">{active.map((enrollment) => { const p = enrollment.course?.price ?? 0; return <article className="panel" key={enrollment.id}><div className="flex gap-2" style={{ justifyContent: 'space-between', alignItems: 'center' }}><span className="badge badge--ok">En cours</span><span className={`course-price-inline ${p === 0 ? 'course-price-inline--free' : 'course-price-inline--paid'}`}>{p === 0 ? 'Gratuit' : `${Number(p).toLocaleString('fr-FR')} FCFA`}</span></div><h3 className="mt-2">{enrollment.course?.title ?? 'Cours'}</h3><p>{enrollment.course?.description ?? 'Poursuivez votre apprentissage.'}</p><Link className="btn btn--primary mt-2" to={`/learner/courses/${enrollment.course_id}`}>Continuer le cours</Link></article> })}</div></>}
    <section className="panel data-panel"><div className="data-panel__head"><div><h2>Historique</h2><p>Vos inscriptions à la plateforme</p></div><span className="data-panel__count">{loading ? 'Chargement…' : `${filteredItems.length} cours`}</span></div>{!loading && !error && filteredItems.length === 0 ? <p className="empty-state">{normalizedSearch ? `Aucun cours inscrit ne correspond à « ${searchQuery.trim()} ».` : <>Vous n’êtes inscrit à aucun cours pour le moment. <Link to="/learner/courses">Découvrir le catalogue</Link></>}</p> : <div className="table-wrap"><table className="table"><thead><tr><th>Cours</th><th>Prix</th><th>Inscrit le</th><th>État</th><th></th></tr></thead><tbody>{filteredItems.map((item) => { const p = item.course?.price ?? 0; return <tr key={item.id}><td><strong>{item.course?.title ?? 'Cours'}</strong><div className="cell-sub">{item.course?.description}</div></td><td><span className={`course-price-inline ${p === 0 ? 'course-price-inline--free' : 'course-price-inline--paid'}`}>{p === 0 ? 'Gratuit' : `${Number(p).toLocaleString('fr-FR')} FCFA`}</span></td><td>{new Date(item.enrolled_at).toLocaleDateString('fr-FR')}</td><td><span className={`badge ${item.status === 'COMPLETED' ? 'badge--ok' : 'badge--neutral'}`}>{item.status === 'COMPLETED' ? 'Terminé' : 'En cours'}</span></td><td><Link className="btn btn--secondary btn--sm" to={`/learner/courses/${item.course_id}`}>Ouvrir</Link></td></tr> })}</tbody></table></div>}</section>
  </AppShell>
}
