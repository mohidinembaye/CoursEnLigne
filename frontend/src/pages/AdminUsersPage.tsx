import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { AppShell } from '../components/AppShell'
import { WorkspaceHero } from '../components/WorkspaceHero'
import { apiRequestFull } from '../services/api'
import type { PaginationMeta, User, UserRole } from '../types'

interface AdminUserSummary { id: string; name: string; role: UserRole; is_active: boolean }
export function AdminUsersPage({ user, onLogout }: { user: User; onLogout: () => Promise<void> }) {
  const [users, setUsers] = useState<AdminUserSummary[]>([])
  const [total, setTotal] = useState(0)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const activeCount = users.filter((entry) => entry.is_active).length
  const learnerCount = users.filter((entry) => entry.role === 'learner').length
  useEffect(() => {
    let alive = true
    apiRequestFull<AdminUserSummary[], PaginationMeta>('/api/users?page=1&per_page=100')
      .then(({ data, meta }) => { if (alive) { setUsers(data); setTotal(meta?.total ?? data.length) } })
      .catch((caught: unknown) => { if (alive) setError(caught instanceof Error ? caught.message : 'Impossible de charger la liste.') })
      .finally(() => { if (alive) setLoading(false) })
    return () => { alive = false }
  }, [])

  return <AppShell user={user} onLogout={onLogout} spaceLabel="Administration" localNav={[{ label: 'Utilisateurs', to: '/admin/users' }]} wide>
    <WorkspaceHero variant="admin" eyebrow="Administration" title="Utilisateurs" description={`Bonjour ${user.name.split(/\s+/)[0]}, gérez les rôles et l’accès aux espaces.`} stats={[
      { label: 'Comptes', value: loading ? '…' : total, detail: 'au total' },
      { label: 'Actifs', value: loading ? '…' : activeCount, detail: 'dans la liste' },
      { label: 'Apprenants', value: loading ? '…' : learnerCount, detail: 'dans la liste' },
    ]} />
    {error && <div className="callout callout--bad mb-3" role="alert"><p>{error}</p></div>}
    <section className="panel data-panel" aria-label="Liste des utilisateurs">
      <div className="data-panel__head"><div><h2>Comptes</h2><p>Nom, rôle et état du compte.</p></div><span className="data-panel__count">{loading ? 'Chargement…' : `${users.length} affiché(s)`}</span></div>
      {loading ? <div className="table-skeleton" aria-label="Chargement des comptes"><span /><span /><span /><span /></div> : <div className="table-wrap"><table className="table"><thead><tr><th>Nom</th><th>Rôle</th><th>État</th><th></th></tr></thead><tbody>
        {users.map((entry) => <tr key={entry.id}><td><div className="cell-title">{entry.name}</div></td><td><span className="badge badge--neutral badge--plain">{entry.role === 'admin' ? 'Administrateur' : entry.role === 'teacher' ? 'Formateur' : 'Apprenant'}</span></td><td>{entry.is_active ? <span className="badge badge--ok">Actif</span> : <span className="badge badge--danger">Désactivé</span>}</td><td><Link className="btn btn--secondary btn--sm" to={`/admin/users/${entry.id}`}>Gérer le compte</Link></td></tr>)}
        {!loading && !error && users.length === 0 && <tr><td colSpan={4}>Aucun compte à afficher.</td></tr>}
      </tbody></table></div>}
    </section>
  </AppShell>
}
