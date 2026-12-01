import { useCallback, useEffect, useState } from 'react'
import { AppShell } from '../components/AppShell'
import { apiFetch } from '../services/api'
import type { User } from '../types'

interface ActiveSession { session_id: string; last_used_at: string; expires_at: string; is_current: boolean }
export function AccountSessionsPage({ user, onLogout }: { user: User; onLogout: () => Promise<void> }) {
  const [sessions, setSessions] = useState<ActiveSession[]>([])
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(true)
  const refresh = useCallback(async () => { try { setSessions(await apiFetch<ActiveSession[]>('/api/auth/sessions')) } catch (e) { setError(e instanceof Error ? e.message : 'Impossible de charger les sessions.') } finally { setLoading(false) } }, [])
  useEffect(() => { void refresh() }, [refresh])
  const revoke = async (id: string) => { try { await apiFetch(`/api/auth/sessions/${id}`, { method: 'DELETE' }); setSessions((current) => current.filter((item) => item.session_id !== id)) } catch (e) { setError(e instanceof Error ? e.message : 'Impossible de révoquer cette session.') } }
  const revokeAll = async () => { try { await apiFetch('/api/auth/logout-all', { method: 'POST' }); setSessions([]); await onLogout() } catch (e) { setError(e instanceof Error ? e.message : 'Impossible de fermer les sessions.') } }
  return <AppShell user={user} onLogout={onLogout} spaceLabel="Mon profil" localNav={[{ label: 'Profil', to: '/account/profile' }, { label: 'Sessions', to: '/account/sessions' }]} wide>
    <div className="page-head"><div><h1 className="page-head__title">Sessions actives</h1><p className="page-head__meta">Consultez les appareils connectés à votre compte.</p></div><button className="btn btn--danger" onClick={() => void revokeAll()} disabled={!sessions.length}>Déconnecter tous les appareils</button></div>
    {error && <div className="callout callout--bad mb-3" role="alert"><p>{error}</p></div>}
    <section className="panel data-panel"><div className="data-panel__head"><div><h2>Appareils connectés</h2><p>Révoquez un accès que vous ne reconnaissez pas.</p></div><span className="data-panel__count">{loading ? 'Chargement…' : `${sessions.length} session(s)`}</span></div>{!loading && sessions.length === 0 ? <p className="empty-state">Aucune session active.</p> : <div className="table-wrap"><table className="table"><thead><tr><th>Session</th><th>Dernière activité</th><th>Expiration</th><th></th></tr></thead><tbody>{sessions.map((session) => <tr key={session.session_id}><td><strong>{session.is_current ? 'Session actuelle' : 'Autre session'}</strong></td><td>{new Date(session.last_used_at).toLocaleDateString('fr-FR')}</td><td>{new Date(session.expires_at).toLocaleDateString('fr-FR')}</td><td>{session.is_current ? <span className="badge badge--ok">En cours</span> : <button className="btn btn--danger btn--sm" onClick={() => void revoke(session.session_id)}>Révoquer</button>}</td></tr>)}</tbody></table></div>}</section>
  </AppShell>
}
