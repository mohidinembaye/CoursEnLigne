import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { AppShell } from '../components/AppShell'
import { apiFetch } from '../services/api'
import type { User, UserRole } from '../types'

interface AdminUserSummary { id: string; name: string; role: UserRole; is_active: boolean }
export function AdminUserDetailPage({ user, onLogout }: { user: User; onLogout: () => Promise<void> }) {
  const { userId = '' } = useParams()
  const [target, setTarget] = useState<AdminUserSummary | null>(null)
  const [error, setError] = useState('')
  useEffect(() => { let alive = true; apiFetch<AdminUserSummary>(`/api/users/${userId}`).then((account) => { if (alive) setTarget(account) }).catch((caught: unknown) => { if (alive) setError(caught instanceof Error ? caught.message : 'Impossible de charger ce compte.') }); return () => { alive = false } }, [userId])
  const updateRole = async (role: UserRole) => { if (!target) return; setError(''); try { const updated = await apiFetch<AdminUserSummary>(`/api/users/${userId}/role`, { method: 'PATCH', body: JSON.stringify({ role }) }); setTarget(updated) } catch (caught) { setError(caught instanceof Error ? caught.message : 'Impossible de modifier le rôle.') } }
  const toggleActive = async () => { if (!target) return; setError(''); try { const updated = await apiFetch<AdminUserSummary>(`/api/users/${userId}/active`, { method: 'PATCH', body: JSON.stringify({ is_active: !target.is_active }) }); setTarget(updated) } catch (caught) { setError(caught instanceof Error ? caught.message : 'Impossible de modifier le compte.') } }
  const revokeSessions = async () => { setError(''); try { await apiFetch(`/api/users/${userId}/revoke-sessions`, { method: 'POST' }) } catch (caught) { setError(caught instanceof Error ? caught.message : 'Impossible de révoquer les accès.') } }

  return <AppShell user={user} onLogout={onLogout} spaceLabel="Administration" localNav={[{ label: 'Utilisateurs', to: '/admin/users' }]} wide>
    <Link to="/admin/users" className="back-link">← Retour aux comptes</Link>
    {error && <div className="callout callout--bad mb-3" role="alert"><p>{error}</p></div>}
    {!target ? <section className="panel">Chargement du compte…</section> : <>
      <div className="page-head"><div><h1 className="page-head__title">{target.name}</h1><p className="page-head__meta">Gestion du compte</p></div><span className={`badge ${target.is_active ? 'badge--ok' : 'badge--danger'}`}>{target.is_active ? 'Actif' : 'Désactivé'}</span></div>
      <section className="panel account-management"><div><h2>Accès</h2><p>Attribuez un espace et contrôlez l’accès à l’application.</p></div><div className="field"><label className="field__label" htmlFor="role">Espace</label><select className="input" id="role" value={target.role} onChange={(event) => void updateRole(event.target.value as UserRole)}><option value="learner">Apprenant</option><option value="teacher">Formateur</option><option value="admin">Administrateur</option></select></div><div className="account-management__actions"><button className={target.is_active ? 'btn btn--danger' : 'btn btn--secondary'} onClick={() => void toggleActive()} disabled={target.id === user.id}>{target.is_active ? 'Désactiver le compte' : 'Réactiver le compte'}</button><button className="btn btn--secondary" onClick={() => void revokeSessions()}>Révoquer les accès actifs</button></div></section>
    </>}
  </AppShell>
}
