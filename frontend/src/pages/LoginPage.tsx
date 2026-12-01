import { useState, type FormEvent } from 'react'
import { Link, Navigate, useNavigate } from 'react-router-dom'
import { ROLE_HOMES } from '../services/api'
import type { User } from '../types'

interface LoginPageProps {
  user: User | null
  isLoading: boolean
  onLogin: (email: string, password: string) => Promise<{ destination: string }>
}

export function LoginPage({ user, isLoading, onLogin }: LoginPageProps) {
  const navigate = useNavigate()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [errorMessage, setErrorMessage] = useState<string | null>(null)
  const [emailError, setEmailError] = useState<string | null>(null)
  const [passwordError, setPasswordError] = useState<string | null>(null)

  const fillDemoAccount = (role: 'admin' | 'teacher' | 'learner') => {
    const demoEmails = {
      admin: 'admin@cours-alygne.test',
      teacher: 'teacher@cours-alygne.test',
      learner: 'learner@cours-alygne.test',
    }
    setEmail(demoEmails[role])
    setPassword('Password123!')
    setEmailError(null)
    setPasswordError(null)
    setErrorMessage(null)
  }

  if (isLoading) return <main className="auth-shell login-shell"><p className="login-loading"><span aria-hidden="true" />Préparation de votre espace…</p></main>
  if (user) return <Navigate to={ROLE_HOMES[user.role]} replace />

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    const cleanEmail = email.trim()
    const nextEmailError = !cleanEmail
      ? 'Saisissez votre adresse e-mail.'
      : !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)
        ? 'Saisissez une adresse e-mail valide.'
        : null
    const nextPasswordError = password ? null : 'Saisissez votre mot de passe.'
    setEmailError(nextEmailError)
    setPasswordError(nextPasswordError)
    if (nextEmailError || nextPasswordError) return

    setSubmitting(true)
    setErrorMessage(null)
    try {
      const { destination } = await onLogin(cleanEmail, password)
      navigate(destination, { replace: true })
    } catch (error) {
      setErrorMessage(error instanceof Error ? error.message : 'Connexion impossible. Réessayez.')
    } finally {
      setSubmitting(false)
    }
  }

  return (
      <main className="auth-shell login-shell">
        <div className="login-layout">
          <section className="login-story" aria-labelledby="login-story-title">
            <div className="login-story__copy">
              <Link to="/" className="login-back-link">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                  <path d="M19 12H5" />
                  <path d="m12 19-7-7 7-7" />
                </svg>
                <span>Retour au portail</span>
              </Link>
              <p className="login-story__eyebrow"><span aria-hidden="true" /> APPRENDRE · TRANSMETTRE · PROGRESSER</p>
              <h1 id="login-story-title">Votre prochain chapitre <em>commence ici.</em></h1>
              <p className="login-story__description">
                Retrouvez vos formations et votre espace Cours En Ligne en un seul endroit.
              </p>
              <div className="login-story__note">
                <span className="login-story__note-icon" aria-hidden="true">
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
                    <path d="m5 12 4 4L19 6" /><circle cx="12" cy="12" r="10" />
                  </svg>
                </span>
                Un accès simple à votre parcours de formation
              </div>
            </div>
            <div className="login-story__art" aria-hidden="true">
              <svg viewBox="0 0 520 390" fill="none">
                <circle cx="260" cy="194" r="155" fill="#EEF2FF" />
                <circle cx="260" cy="194" r="132" stroke="#C7D2FE" strokeWidth="2" strokeDasharray="5 10" />
                <path d="M143 113a16 16 0 0 1 16-16h208a16 16 0 0 1 16 16v182H159a16 16 0 0 1-16-16V113Z" fill="white" />
                <path d="M143 113a16 16 0 0 1 16-16h208a16 16 0 0 1 16 16v182H159a16 16 0 0 1-16-16V113Z" stroke="#E0E2F3" strokeWidth="2" />
                <rect x="169" y="122" width="188" height="111" rx="14" fill="#E0E7FF" />
                <path d="m194 203 42-44 33 25 35-39 31 27" stroke="#4338CA" strokeWidth="6" strokeLinecap="round" strokeLinejoin="round" />
                <circle cx="224" cy="150" r="12" fill="#F2A15F" />
                <rect x="169" y="253" width="108" height="9" rx="4.5" fill="#E0E2F3" />
                <rect x="169" y="273" width="158" height="7" rx="3.5" fill="#EAECF5" />
                <g className="login-story__book">
                  <path d="M91 194c32-12 63-9 91 7v109c-29-16-60-18-91-7V194Z" fill="#4338CA" />
                  <path d="M182 201c29-16 60-19 91-7v109c-31-11-62-9-91 7V201Z" fill="#6366F1" />
                  <path d="M182 204v104m-66-82h45m-45 14h45m32-14h44m-44 14h44" stroke="#C7D2FE" strokeWidth="4" strokeLinecap="round" />
                </g>
                <path className="login-story__spark" d="M105 82v20m-10-10h20m278 23v16m-8-8h16" stroke="#E4774D" strokeWidth="4" strokeLinecap="round" />
                <circle cx="409" cy="264" r="8" fill="#E9A44B" />
                <circle cx="116" cy="316" r="6" fill="#8D69A7" />
                <path d="M381 306c-4-24 7-41 30-48 5 23-7 39-30 48Z" fill="#A5B4FC" />
                <path d="M382 307c9-14 17-23 27-33" stroke="#4338CA" strokeWidth="2.5" strokeLinecap="round" />
                <path d="M376 307h42l-6 29h-30l-6-29Z" fill="#E4774D" />
              </svg>
              <div className="login-story__floating-note">
                <span className="login-story__floating-icon" aria-hidden="true">✦</span>
                <span><strong>Un espace à vous</strong><small>Apprenez à votre rythme</small></span>
              </div>
            </div>
          </section>

          <section className="auth-card auth-card--login" aria-labelledby="login-title">
            <div className="auth-card__mark" aria-hidden="true">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
                <path d="M4 5.5A2.5 2.5 0 0 1 6.5 3H20v17H6.5A2.5 2.5 0 0 1 4 17.5v-12Z" />
                <path d="M4 17.5A2.5 2.5 0 0 1 6.5 15H20M8 7h7" />
              </svg>
            </div>
            <div className="auth-card__head">
              <p className="auth-card__eyebrow">ACCÈS À VOTRE ESPACE</p>
              <h2 id="login-title">Bienvenue</h2>
              <p>Connectez-vous pour retrouver vos cours.</p>
          </div>

          <form onSubmit={(event) => void handleSubmit(event)} className="form login-form" noValidate>
            <div className="field">
              <label htmlFor="email" className="field__label">Adresse email</label>
              <input
                type="email"
                id="email"
                className="input"
                autoComplete="username"
                placeholder="nom@exemple.com"
                value={email}
                onChange={(event) => {
                  setEmail(event.target.value)
                  if (emailError) setEmailError(null)
                }}
                aria-invalid={Boolean(emailError)}
                aria-describedby={emailError ? 'login-email-error' : undefined}
              />
              {emailError && <p className="field-error" id="login-email-error">{emailError}</p>}
            </div>
            <div className="field">
              <label htmlFor="password" className="field__label">Mot de passe</label>
              <input
                type="password"
                id="password"
                className="input"
                autoComplete="current-password"
                placeholder="Votre mot de passe"
                value={password}
                onChange={(event) => {
                  setPassword(event.target.value)
                  if (passwordError) setPasswordError(null)
                }}
                aria-invalid={Boolean(passwordError)}
                aria-describedby={passwordError ? 'login-password-error' : undefined}
              />
              {passwordError && <p className="field-error" id="login-password-error">{passwordError}</p>}
              <div className="flex justify-between mt-1"><span /><Link to="/auth/forgot-password" className="text-xs">Mot de passe oublié ?</Link></div>
            </div>

            {errorMessage && <p className="auth-message" role="alert">{errorMessage}</p>}
            <button type="submit" className="btn btn--primary btn--full" disabled={submitting}>
              {submitting ? 'Connexion…' : 'Se connecter'}
            </button>
          </form>

          <div className="auth-foot">
            <div className="auth-foot__head">
              <div><h3>Comptes de démonstration</h3><p>Choisissez un profil pour préremplir le formulaire.</p></div>
              <span className="auth-foot__demo-mark">DÉMO</span>
            </div>
            <div className="login-demo-actions" aria-label="Comptes de démonstration">
              <button type="button" className="btn" onClick={() => fillDemoAccount('learner')}><span className="login-demo-icon">A</span>Apprenant</button>
              <button type="button" className="btn" onClick={() => fillDemoAccount('teacher')}><span className="login-demo-icon login-demo-icon--formateur">F</span>Formateur</button>
              <button type="button" className="btn" onClick={() => fillDemoAccount('admin')}><span className="login-demo-icon login-demo-icon--administrateur">A</span>Administration</button>
            </div>
            <p className="auth-foot__password">Mot de passe commun : <code>Password123!</code></p>
            <p className="mt-2">Pas encore de compte ? <Link className="font-medium" to="/auth/register">Créer un compte apprenant</Link></p>
          </div>
          </section>
        </div>
      </main>
  )
}
