import { useState, type FormEvent } from 'react'
import { AppShell } from '../components/AppShell'
import { Modal } from '../components/Modal'
import { apiFetch } from '../services/api'
import { sessionStore } from '../services/session'
import type { User, UserRole } from '../types'

const ROLE_NAMES: Record<UserRole, string> = { learner: 'Apprenant', teacher: 'Formateur', admin: 'Administrateur' }
type ProfileModal = 'name' | 'email' | 'password' | 'deactivate' | null

export function ProfilePage({ user, onLogout }: { user: User; onLogout: () => Promise<void> }) {
  const [modal, setModal] = useState<ProfileModal>(null)
  const [name, setName] = useState(user.name)
  const [email, setEmail] = useState('')
  const [currentPassword, setCurrentPassword] = useState('')
  const [newPassword, setNewPassword] = useState('')
  const [confirmation, setConfirmation] = useState('')
  const [deactivatePassword, setDeactivatePassword] = useState('')
  const [deactivateWord, setDeactivateWord] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')

  const initials = (user.name || user.email).trim().split(/\s+/).slice(0, 2).map((part) => part[0]?.toLocaleUpperCase('fr') ?? '').join('')

  const openModal = (target: ProfileModal) => {
    setError('')
    setNotice('')
    setCurrentPassword('')
    setModal(target)
  }

  const run = async (event: FormEvent, action: () => Promise<string>) => {
    event.preventDefault()
    setBusy(true)
    setError('')
    setNotice('')
    try {
      const msg = await action()
      setNotice(msg)
      setModal(null)
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Impossible d’enregistrer les modifications.')
    } finally {
      setBusy(false)
    }
  }

  const saveName = async () => {
    const cleanName = name.trim()
    if (cleanName.length < 2) throw new Error('Le nom complet doit contenir au moins 2 caractères.')
    const updated = await apiFetch<User>('/api/auth/profile', { method: 'PATCH', body: JSON.stringify({ name: cleanName }) })
    const session = sessionStore.read()
    if (session) sessionStore.save({ ...session, user: updated })
    return 'Votre nom a été mis à jour.'
  }

  const changeEmail = async () => {
    const cleanEmail = email.trim()
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) throw new Error('Saisissez une nouvelle adresse email valide.')
    if (!currentPassword) throw new Error('Saisissez votre mot de passe actuel pour confirmer.')
    const result = await apiFetch<{ message?: string }>('/api/auth/email/change', { method: 'POST', body: JSON.stringify({ email: cleanEmail, current_password: currentPassword }) })
    setCurrentPassword('')
    setEmail('')
    return result.message ?? 'Un lien de vérification a été envoyé à la nouvelle adresse.'
  }

  const changePassword = async () => {
    if (!currentPassword) throw new Error('Saisissez votre mot de passe actuel.')
    if (newPassword.length < 8 || !/[A-Z]/.test(newPassword) || !/[a-z]/.test(newPassword) || !/[0-9]/.test(newPassword)) {
      throw new Error('Le nouveau mot de passe doit contenir au moins 8 caractères, une majuscule, une minuscule et un chiffre.')
    }
    if (newPassword !== confirmation) throw new Error('Les deux mots de passe ne correspondent pas.')
    const result = await apiFetch<{ message?: string }>('/api/auth/password', { method: 'PATCH', body: JSON.stringify({ current_password: currentPassword, password: newPassword, password_confirmation: confirmation }) })
    setCurrentPassword('')
    setNewPassword('')
    setConfirmation('')
    return result.message ?? 'Mot de passe mis à jour.'
  }

  const resendVerification = async () => {
    setError('')
    setNotice('')
    try {
      const result = await apiFetch<{ message?: string }>('/api/auth/email/verification-notification', { method: 'POST' })
      setNotice(result.message ?? 'Un nouveau lien a été envoyé.')
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Impossible d’envoyer le lien.')
    }
  }

  const deactivate = async () => {
    if (!deactivatePassword) throw new Error('Saisissez votre mot de passe actuel.')
    if (deactivateWord !== 'DESACTIVER') throw new Error('Tapez DESACTIVER en majuscules pour confirmer.')
    await apiFetch('/api/auth/account', { method: 'DELETE', body: JSON.stringify({ current_password: deactivatePassword, confirmation: deactivateWord }) })
    await onLogout()
    return 'Compte désactivé.'
  }

  return (
    <AppShell user={user} onLogout={onLogout} spaceLabel="Mon profil" localNav={[{ label: 'Profil', to: '/account/profile' }, { label: 'Sessions', to: '/account/sessions' }]}>
      <div className="page-head">
        <div>
          <h1 className="page-head__title">Mon profil</h1>
          <p className="page-head__meta">Gérez votre identité et la sécurité de votre compte.</p>
        </div>
      </div>

      {!modal && error && <div className="callout callout--bad mb-3" role="alert"><p>{error}</p></div>}
      {notice && <div className="callout callout--ok mb-3" role="status"><p>{notice}</p></div>}

      <section className="panel profile-panel mb-3">
        <div className="profile-panel__identity">
          <span className="profile-panel__avatar" aria-hidden="true">{initials || 'CE'}</span>
          <div>
            <h2>{user.name}</h2>
            <p>{ROLE_NAMES[user.role]} · {user.email}</p>
          </div>
          <span className={`badge ${user.is_active ? 'badge--ok' : 'badge--bad'}`}>{user.is_active ? 'Compte actif' : 'Désactivé'}</span>
        </div>
        <dl className="profile-details">
          <div><dt>Type de compte</dt><dd>{ROLE_NAMES[user.role]}</dd></div>
          <div><dt>Vérification du compte</dt><dd>{user.email_verified ? 'Confirmée' : 'À confirmer'}</dd></div>
        </dl>
      </section>

      <div className="form-stack">
        <section className="panel">
          <div className="data-panel__head">
            <div><h2>Identité</h2><p>Nom affiché sur votre profil et vos cours : <strong>{user.name}</strong></p></div>
            <button type="button" className="btn btn--secondary btn--sm" onClick={() => openModal('name')}>Modifier le nom</button>
          </div>
        </section>

        <section className="panel">
          <div className="data-panel__head">
            <div><h2>Adresse email</h2><p>{user.email_verified ? 'Votre adresse est vérifiée.' : 'Votre adresse n’est pas encore vérifiée.'}</p></div>
            <div className="flex gap-2">
              {!user.email_verified && <button type="button" className="btn btn--secondary btn--sm" onClick={() => void resendVerification()}>Renvoyer le lien</button>}
              <button type="button" className="btn btn--secondary btn--sm" onClick={() => openModal('email')}>Modifier l’adresse</button>
            </div>
          </div>
        </section>

        <section className="panel">
          <div className="data-panel__head">
            <div><h2>Mot de passe</h2><p>Protégez votre compte avec un mot de passe robuste.</p></div>
            <button type="button" className="btn btn--secondary btn--sm" onClick={() => openModal('password')}>Modifier le mot de passe</button>
          </div>
        </section>

        <section className="panel">
          <div className="data-panel__head">
            <div><h2 className="text-bad">Désactivation du compte</h2><p>Cette action ferme votre compte et termine vos sessions actives.</p></div>
            <button type="button" className="btn btn--danger btn--sm" onClick={() => openModal('deactivate')}>Désactiver mon compte</button>
          </div>
        </section>
      </div>

      <Modal open={modal === 'name'} onClose={() => setModal(null)} title="Modifier le nom" size="sm">
        <form className="form" onSubmit={(event) => void run(event, saveName)} noValidate>
          <div className="field">
            <label className="field__label" htmlFor="profile-name">Nom complet</label>
            <input className="input" id="profile-name" required minLength={2} value={name} onChange={(event) => setName(event.target.value)} />
          </div>
          {error && <div className="callout callout--bad" role="alert"><p>{error}</p></div>}
          <div className="modal__actions">
            <button type="button" className="btn btn--ghost" onClick={() => setModal(null)}>Annuler</button>
            <button className="btn btn--primary" disabled={busy}>{busy ? 'Enregistrement…' : 'Enregistrer'}</button>
          </div>
        </form>
      </Modal>

      <Modal open={modal === 'email'} onClose={() => setModal(null)} title="Changer l’adresse email" size="sm">
        <form className="form" onSubmit={(event) => void run(event, changeEmail)} noValidate>
          <div className="field">
            <label className="field__label" htmlFor="new-email">Nouvelle adresse</label>
            <input className="input" id="new-email" type="email" required value={email} onChange={(event) => setEmail(event.target.value)} />
          </div>
          <div className="field">
            <label className="field__label" htmlFor="email-password">Mot de passe actuel</label>
            <input className="input" id="email-password" type="password" required value={currentPassword} onChange={(event) => setCurrentPassword(event.target.value)} />
          </div>
          {error && <div className="callout callout--bad" role="alert"><p>{error}</p></div>}
          <div className="modal__actions">
            <button type="button" className="btn btn--ghost" onClick={() => setModal(null)}>Annuler</button>
            <button className="btn btn--primary" disabled={busy}>{busy ? 'Enregistrement…' : 'Modifier l’adresse'}</button>
          </div>
        </form>
      </Modal>

      <Modal open={modal === 'password'} onClose={() => setModal(null)} title="Modifier le mot de passe" size="sm">
        <form className="form" onSubmit={(event) => void run(event, changePassword)} noValidate>
          <div className="field">
            <label className="field__label" htmlFor="password-current">Mot de passe actuel</label>
            <input className="input" id="password-current" type="password" required value={currentPassword} onChange={(event) => setCurrentPassword(event.target.value)} />
          </div>
          <div className="field">
            <label className="field__label" htmlFor="password-new">Nouveau mot de passe</label>
            <input className="input" id="password-new" type="password" required minLength={8} value={newPassword} onChange={(event) => setNewPassword(event.target.value)} />
            <small className="field__hint">8 caractères minimum avec majuscule, minuscule et chiffre.</small>
          </div>
          <div className="field">
            <label className="field__label" htmlFor="password-confirm">Confirmer le mot de passe</label>
            <input className="input" id="password-confirm" type="password" required value={confirmation} onChange={(event) => setConfirmation(event.target.value)} />
          </div>
          {error && <div className="callout callout--bad" role="alert"><p>{error}</p></div>}
          <div className="modal__actions">
            <button type="button" className="btn btn--ghost" onClick={() => setModal(null)}>Annuler</button>
            <button className="btn btn--primary" disabled={busy}>{busy ? 'Enregistrement…' : 'Modifier le mot de passe'}</button>
          </div>
        </form>
      </Modal>

      <Modal open={modal === 'deactivate'} onClose={() => setModal(null)} title="Désactiver mon compte" subtitle="Cette action ferme votre compte et termine vos sessions actives." size="sm">
        <form className="form" onSubmit={(event) => void run(event, deactivate)} noValidate>
          <div className="field">
            <label className="field__label" htmlFor="deactivate-password">Mot de passe actuel</label>
            <input className="input" id="deactivate-password" type="password" required value={deactivatePassword} onChange={(event) => setDeactivatePassword(event.target.value)} />
          </div>
          <div className="field">
            <label className="field__label" htmlFor="deactivate-confirm">Tapez DESACTIVER pour confirmer</label>
            <input className="input" id="deactivate-confirm" required value={deactivateWord} onChange={(event) => setDeactivateWord(event.target.value)} />
          </div>
          {error && <div className="callout callout--bad" role="alert"><p>{error}</p></div>}
          <div className="modal__actions">
            <button type="button" className="btn btn--ghost" onClick={() => setModal(null)}>Annuler</button>
            <button className="btn btn--danger" disabled={busy || deactivateWord !== 'DESACTIVER'}>{busy ? 'Désactivation…' : 'Désactiver mon compte'}</button>
          </div>
        </form>
      </Modal>
    </AppShell>
  )
}
