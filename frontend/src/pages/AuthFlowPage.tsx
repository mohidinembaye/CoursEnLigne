import { useState, type ChangeEvent, type FormEvent } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { BrandMark } from '../components/BrandMark'
import { apiFetch } from '../services/api'

type AuthFlow = 'register' | 'forgot' | 'reset' | 'verify'

const COPY: Record<AuthFlow, { title: string; intro: string }> = {
  register: { title: 'Créer un compte apprenant', intro: 'Rejoignez la plateforme et commencez votre parcours.' },
  forgot: { title: 'Mot de passe oublié', intro: 'Nous vous enverrons un lien si cette adresse possède un compte.' },
  reset: { title: 'Nouveau mot de passe', intro: 'Choisissez un nouveau mot de passe sécurisé.' },
  verify: { title: 'Confirmer votre adresse email', intro: 'Saisissez le code reçu par email pour vérifier votre compte.' },
}

const REGISTER_STEPS = ['Identité', 'Sécurité', 'Confirmation']

function RegisterStepIllustration({ step }: { step: number }) {
  if (step === 1) {
    return (
      <svg className="wizard-svg" viewBox="0 0 240 170" fill="none" aria-hidden="true">
        <circle cx="120" cy="86" r="66" fill="#EFF6FF" />
        <circle cx="120" cy="86" r="54" stroke="#BFDBFE" strokeWidth="1.5" strokeDasharray="5 7" />
        <g className="wizard-svg__float">
          <rect x="52" y="42" width="136" height="88" rx="14" fill="#FFFFFF" stroke="#DBEAFE" strokeWidth="2" />
          <circle cx="88" cy="78" r="16" fill="#DBEAFE" />
          <circle cx="88" cy="74" r="6" fill="#2563EB" />
          <path d="M77 90c2-5 6-8 11-8s9 3 11 8" stroke="#2563EB" strokeWidth="2.5" strokeLinecap="round" />
          <rect x="114" y="66" width="54" height="8" rx="4" fill="#2563EB" opacity="0.85" />
          <rect x="114" y="81" width="40" height="6" rx="3" fill="#CBD5E1" />
          <rect x="72" y="106" width="96" height="7" rx="3.5" fill="#EFF6FF" />
        </g>
        <g className="wizard-svg__spark">
          <path d="M188 34v14m-7-7h14" stroke="#0F766E" strokeWidth="2.5" strokeLinecap="round" />
          <circle cx="48" cy="120" r="5" fill="#93C5FD" />
        </g>
      </svg>
    )
  }
  if (step === 2) {
    return (
      <svg className="wizard-svg" viewBox="0 0 240 170" fill="none" aria-hidden="true">
        <circle cx="120" cy="86" r="66" fill="#EFF6FF" />
        <circle className="wizard-svg__pulse" cx="120" cy="86" r="50" stroke="#93C5FD" strokeWidth="2" />
        <g className="wizard-svg__float">
          <path d="M120 30 166 49v34c0 30-19 52-46 61-27-9-46-31-46-61V49l46-19Z" fill="#FFFFFF" stroke="#2563EB" strokeWidth="2.5" strokeLinejoin="round" />
          <path d="M120 40 156 55v27c0 24-14 42-36 50-22-8-36-26-36-50V55l36-15Z" fill="#EFF6FF" />
          <rect x="103" y="80" width="34" height="26" rx="7" fill="#2563EB" />
          <path d="M110 80v-7a10 10 0 0 1 20 0v7" stroke="#1D4ED8" strokeWidth="3" strokeLinecap="round" />
          <circle cx="120" cy="93" r="3" fill="#FFFFFF" />
        </g>
        <g className="wizard-svg__spark">
          <circle cx="182" cy="48" r="5" fill="#0F766E" />
          <path d="M54 54v12m-6-6h12" stroke="#2563EB" strokeWidth="2.2" strokeLinecap="round" />
        </g>
      </svg>
    )
  }
  return (
    <svg className="wizard-svg" viewBox="0 0 240 170" fill="none" aria-hidden="true">
      <circle cx="120" cy="86" r="66" fill="#F0FDF4" />
      <circle className="wizard-svg__pulse" cx="120" cy="86" r="52" stroke="#BBF7D0" strokeWidth="2" />
      <g className="wizard-svg__float">
        <rect x="64" y="42" width="112" height="86" rx="16" fill="#FFFFFF" stroke="#BBF7D0" strokeWidth="2" />
        <circle cx="120" cy="76" r="20" fill="#15803D" />
        <path d="m110 76 7 7 14-14" stroke="#FFFFFF" strokeWidth="3.2" strokeLinecap="round" strokeLinejoin="round" />
        <rect x="86" y="106" width="68" height="7" rx="3.5" fill="#DCFCE7" />
      </g>
      <g className="wizard-svg__spark">
        <path d="M186 44v12m-6-6h12M54 114v10m-5-5h10" stroke="#15803D" strokeWidth="2.2" strokeLinecap="round" />
      </g>
    </svg>
  )
}

function EyeIcon({ open }: { open: boolean }) {
  return open ? (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7-10-7-10-7Z" />
      <circle cx="12" cy="12" r="3" />
    </svg>
  ) : (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M9.88 9.88a3 3 0 1 0 4.24 4.24" />
      <path d="M10.73 5.08A10.43 10.43 0 0 1 12 5c6.5 0 10 7 10 7a13.16 13.16 0 0 1-1.67 2.68" />
      <path d="M6.61 6.61A13.53 13.53 0 0 0 2 12s3.5 7 10 7a9.74 9.74 0 0 0 5.39-1.61" />
      <line x1="2" y1="2" x2="22" y2="22" />
    </svg>
  )
}

export function AuthFlowPage({ flow }: { flow: AuthFlow }) {
  const [params] = useSearchParams()
  const [values, setValues] = useState<Record<string, string>>({ token: params.get('token') ?? '' })
  const [step, setStep] = useState(1)
  const [showPassword, setShowPassword] = useState(false)
  const [showConfirm, setShowConfirm] = useState(false)
  const [message, setMessage] = useState('')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const update = (key: string) => (event: ChangeEvent<HTMLInputElement>) => {
    setValues((current) => ({ ...current, [key]: event.target.value }))
    if (error) setError('')
  }

  const validateRegisterStep = (targetStep: number): string | null => {
    const cleanName = (values.name ?? '').trim()
    const cleanEmail = (values.email ?? '').trim()
    const cleanPhone = (values.phone ?? '').trim()
    if (targetStep >= 1) {
      if (cleanName.length < 2 || cleanName.length > 120) return 'Le nom complet doit contenir entre 2 et 120 caractères.'
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail) || cleanEmail.length > 190) return 'Saisissez une adresse email valide.'
      if (cleanPhone.length > 20) return 'Le numéro de téléphone ne doit pas dépasser 20 caractères.'
    }
    if (targetStep >= 2) {
      const pwd = values.password ?? ''
      const confirm = values.password_confirmation ?? ''
      if (pwd.length < 8) return 'Le mot de passe doit contenir au moins 8 caractères.'
      if (!/[A-Z]/.test(pwd) || !/[a-z]/.test(pwd) || !/[0-9]/.test(pwd)) {
        return 'Le mot de passe doit contenir une majuscule, une minuscule et un chiffre.'
      }
      if (pwd !== confirm) return 'Les deux mots de passe ne correspondent pas.'
    }
    return null
  }

  const goToRegisterStep = (nextStep: number) => {
    if (nextStep > step) {
      const validationError = validateRegisterStep(step)
      if (validationError) { setError(validationError); return }
    }
    setError('')
    setStep(nextStep)
  }

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    if (flow === 'register') {
      if (step < 3) {
        goToRegisterStep(step + 1)
        return
      }
      const validationError = validateRegisterStep(2)
      if (validationError) { setError(validationError); return }
    } else if (flow === 'forgot') {
      const cleanEmail = (values.email ?? '').trim()
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
        setError('Saisissez une adresse email valide.')
        return
      }
    } else if (flow === 'reset') {
      const token = (values.token ?? '').trim()
      const password = values.password ?? ''
      const confirm = values.password_confirmation ?? ''
      if (token.length < 32) { setError('Le code de réinitialisation est invalide ou incomplet.'); return }
      if (password.length < 8 || !/[A-Z]/.test(password) || !/[a-z]/.test(password) || !/[0-9]/.test(password)) {
        setError('Le mot de passe doit contenir au moins 8 caractères, une majuscule, une minuscule et un chiffre.')
        return
      }
      if (password !== confirm) { setError('Les deux mots de passe ne correspondent pas.'); return }
    } else if (flow === 'verify') {
      if ((values.token ?? '').trim().length < 32) {
        setError('Le code de vérification est invalide ou incomplet.')
        return
      }
    }
    setError(''); setMessage(''); setBusy(true)
    try {
      if (flow === 'register') {
        const result = await apiFetch<{ message?: string }>('/api/auth/register', {
          method: 'POST',
          body: JSON.stringify({
            name: (values.name ?? '').trim(),
            email: (values.email ?? '').trim(),
            phone: (values.phone ?? '').trim() || undefined,
            password: values.password,
            password_confirmation: values.password_confirmation,
          }),
        })
        setMessage(result.message ?? 'Compte créé. Consultez votre messagerie pour vérifier votre adresse.')
      } else if (flow === 'forgot') {
        const result = await apiFetch<{ message?: string }>('/api/auth/forgot-password', { method: 'POST', body: JSON.stringify({ email: values.email }) })
        setMessage(result.message ?? 'Si cette adresse existe, un lien de réinitialisation a été envoyé.')
      } else if (flow === 'reset') {
        await apiFetch('/api/auth/reset-password', { method: 'POST', body: JSON.stringify({ token: values.token, password: values.password, password_confirmation: values.password_confirmation }) })
        setMessage('Mot de passe réinitialisé. Vous pouvez maintenant vous connecter.')
      } else {
        await apiFetch('/api/auth/email/verify', { method: 'POST', body: JSON.stringify({ token: values.token }) })
        setMessage('Adresse email vérifiée. Vous pouvez vous connecter.')
      }
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : 'Une erreur est survenue. Réessayez.')
    } finally { setBusy(false) }
  }

  const title = COPY[flow]
  const pwd = values.password ?? ''
  const step1Valid = validateRegisterStep(1) === null
  const step2Valid = step1Valid && validateRegisterStep(2) === null

  return <>
    <header className="site-header"><div className="site-header__inner"><Link to="/" className="brand"><BrandMark /><span>Cours En Ligne</span></Link><div className="header-menus"><Link to="/" className="btn btn--ghost btn--sm">Retour au portail</Link></div></div></header>
    <main className={`auth-shell${flow === 'register' ? ' auth-shell--wizard' : ''}`}>
      {flow === 'register' ? (
        <section className="auth-card auth-card--wizard">
          <div className="auth-card__head auth-card__head--wizard">
            <div className="auth-card__head-row">
              <div className="auth-card__mark" aria-hidden="true">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2" />
                  <circle cx="9" cy="7" r="4" />
                  <path d="M19 8v6m-3-3h6" />
                </svg>
              </div>
              <div>
                <p className="auth-card__eyebrow">COURS EN LIGNE</p>
                <h1>{title.title}</h1>
                <p>{title.intro}</p>
              </div>
            </div>
          </div>
          {message ? (
            <div className="wizard-content wizard-step-panel">
              <div className="wizard-success">
                <svg className="wizard-success__icon" viewBox="0 0 64 64" fill="none" aria-hidden="true">
                  <circle cx="32" cy="32" r="28" fill="#F0FDF4" stroke="#BBF7D0" strokeWidth="2.5" />
                  <path className="wizard-success__check" d="m20 33 8 8 16-17" stroke="#15803D" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" />
                </svg>
                <div className="callout callout--ok" role="status"><p>{message}</p></div>
              </div>
              <div className="wizard-actions">
                <div className="wizard-actions__end">
                  <Link className="btn btn--primary" to="/login">Se connecter</Link>
                </div>
              </div>
            </div>
          ) : (
            <>
              <div className="wizard-progress" aria-hidden="true">
                <div className="wizard-progress__bar" style={{ width: `${(step / REGISTER_STEPS.length) * 100}%` }} />
              </div>
              <ol className="wizard-steps" aria-label="Étapes d’inscription">
                {REGISTER_STEPS.map((label, index) => {
                  const stepNum = index + 1
                  const isCurrent = step === stepNum
                  const isComplete = step > stepNum
                  const canJump = stepNum === 1 || (stepNum === 2 && step1Valid) || (stepNum === 3 && step2Valid)
                  return (
                    <li key={label} aria-current={isCurrent ? 'step' : undefined} className={isCurrent ? 'is-current' : isComplete ? 'is-complete' : ''}>
                      <button type="button" className="wizard-step-btn" disabled={!canJump || isCurrent} onClick={() => goToRegisterStep(stepNum)}>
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
              <form className="wizard-content" onSubmit={(event) => void submit(event)} noValidate>
                <div key={step} className="wizard-step-panel">
                  {step === 1 && (
                    <>
                      <div className="wizard-heading">
                        <span className="wizard-kicker">ÉTAPE 1 SUR 3</span>
                        <h2>Vos informations</h2>
                        <p>Renseignez votre identité et votre adresse email de connexion.</p>
                      </div>
                      <div className="wizard-body-grid">
                        <div className="form wizard-main">
                          <div className="field">
                            <label className="field__label" htmlFor="name">Nom complet</label>
                            <div className="input-icon-wrap">
                              <svg className="input-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                                <circle cx="12" cy="8" r="4" /><path d="M4 20c1.8-4 5-6 8-6s6.2 2 8 6" />
                              </svg>
                              <input className="input input--large input--with-icon" id="name" required minLength={2} maxLength={120} autoComplete="name" placeholder="Ex. Awa Diop" value={values.name ?? ''} onChange={update('name')} />
                            </div>
                          </div>
                          <div className="field">
                            <label className="field__label" htmlFor="email">Adresse email</label>
                            <div className="input-icon-wrap">
                              <svg className="input-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                                <rect x="3" y="5" width="18" height="14" rx="2" /><path d="m3 7 9 6 9-6" />
                              </svg>
                              <input className="input input--large input--with-icon" id="email" type="email" required maxLength={190} autoComplete="email" placeholder="awa.diop@exemple.com" value={values.email ?? ''} onChange={update('email')} />
                            </div>
                          </div>
                          <div className="field">
                            <label className="field__label" htmlFor="phone">Téléphone <span className="text-muted">(facultatif)</span></label>
                            <div className="input-icon-wrap">
                              <svg className="input-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                                <path d="M22 16.9v3a2 2 0 0 1-2.2 2A19.8 19.8 0 0 1 3.1 5.2 2 2 0 0 1 5.1 3h3a2 2 0 0 1 2 1.7c.1.9.4 1.8.7 2.6a2 2 0 0 1-.5 2.1L9 10.7a16 16 0 0 0 6.3 6.3l1.3-1.3a2 2 0 0 1 2.1-.5c.8.3 1.7.6 2.6.7a2 2 0 0 1 1.7 2Z" />
                              </svg>
                              <input className="input input--large input--with-icon" id="phone" maxLength={20} autoComplete="tel" placeholder="+221 77 000 00 00" value={values.phone ?? ''} onChange={update('phone')} />
                            </div>
                          </div>
                        </div>
                        <aside className="wizard-aside wizard-aside--illustrated">
                          <RegisterStepIllustration step={1} />
                          <h3>Votre espace apprenant</h3>
                          <p>Créez votre profil pour accéder aux cours et suivre votre progression.</p>
                        </aside>
                      </div>
                    </>
                  )}

                  {step === 2 && (
                    <>
                      <div className="wizard-heading">
                        <span className="wizard-kicker">ÉTAPE 2 SUR 3</span>
                        <h2>Sécuriser votre compte</h2>
                        <p>Choisissez un mot de passe robuste pour protéger votre espace.</p>
                      </div>
                      <div className="wizard-body-grid">
                        <div className="form wizard-main">
                          <div className="field">
                            <label className="field__label" htmlFor="password">Mot de passe</label>
                            <div className="input-icon-wrap">
                              <svg className="input-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                                <rect x="4" y="11" width="16" height="10" rx="2" /><path d="M8 11V7a4 4 0 0 1 8 0v4" />
                              </svg>
                              <input className="input input--large input--with-icon input--with-action" id="password" type={showPassword ? 'text' : 'password'} required minLength={8} autoComplete="new-password" placeholder="Au moins 8 caractères" value={pwd} onChange={update('password')} />
                              <button type="button" className="input-action-btn" aria-label={showPassword ? 'Masquer le mot de passe' : 'Afficher le mot de passe'} onClick={() => setShowPassword((v) => !v)}>
                                <EyeIcon open={showPassword} />
                              </button>
                            </div>
                            <ul className="password-rules" aria-label="Critères du mot de passe">
                              <li className={pwd.length >= 8 ? 'is-met' : ''}>8 caractères minimum</li>
                              <li className={/[A-Z]/.test(pwd) ? 'is-met' : ''}>Une majuscule</li>
                              <li className={/[a-z]/.test(pwd) ? 'is-met' : ''}>Une minuscule</li>
                              <li className={/[0-9]/.test(pwd) ? 'is-met' : ''}>Un chiffre</li>
                            </ul>
                          </div>
                          <div className="field">
                            <label className="field__label" htmlFor="password_confirmation">Confirmer le mot de passe</label>
                            <div className="input-icon-wrap">
                              <svg className="input-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                                <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10Z" /><path d="m9 12 2 2 4-4" />
                              </svg>
                              <input className="input input--large input--with-icon input--with-action" id="password_confirmation" type={showConfirm ? 'text' : 'password'} required autoComplete="new-password" placeholder="Répétez votre mot de passe" value={values.password_confirmation ?? ''} onChange={update('password_confirmation')} />
                              <button type="button" className="input-action-btn" aria-label={showConfirm ? 'Masquer la confirmation' : 'Afficher la confirmation'} onClick={() => setShowConfirm((v) => !v)}>
                                <EyeIcon open={showConfirm} />
                              </button>
                            </div>
                          </div>
                        </div>
                        <aside className="wizard-aside wizard-aside--illustrated">
                          <RegisterStepIllustration step={2} />
                          <h3>Protection du compte</h3>
                          <p>Choisissez un mot de passe unique combinant lettres et chiffres.</p>
                        </aside>
                      </div>
                    </>
                  )}

                  {step === 3 && (
                    <>
                      <div className="wizard-heading">
                        <span className="wizard-kicker">ÉTAPE 3 SUR 3</span>
                        <h2>Vérifier et créer le compte</h2>
                        <p>Relisez vos informations avant de finaliser votre inscription.</p>
                      </div>
                      <div className="wizard-body-grid">
                        <div className="wizard-main">
                          <dl className="course-review">
                            <div><dt>Nom complet</dt><dd>{(values.name ?? '').trim()}</dd></div>
                            <div><dt>Adresse email</dt><dd>{(values.email ?? '').trim()}</dd></div>
                            <div><dt>Téléphone</dt><dd>{(values.phone ?? '').trim() || 'Non renseigné'}</dd></div>
                            <div><dt>Mot de passe</dt><dd>••••••••••</dd></div>
                          </dl>
                        </div>
                        <aside className="wizard-aside wizard-aside--confirm wizard-aside--illustrated">
                          <RegisterStepIllustration step={3} />
                          <h3>Prêt à démarrer</h3>
                          <p>Un email de confirmation vous sera envoyé après la création du compte.</p>
                        </aside>
                      </div>
                    </>
                  )}
                </div>

                {error && <div className="callout callout--bad mt-3" role="alert"><p>{error}</p></div>}

                <div className="wizard-actions">
                  {step > 1 && <button type="button" className="btn btn--secondary" onClick={() => goToRegisterStep(step - 1)} disabled={busy}>Précédent</button>}
                  <div className="wizard-actions__end">
                    {step < 3
                      ? <button type="submit" className="btn btn--primary">Continuer</button>
                      : <button type="submit" className="btn btn--primary" disabled={busy}>{busy ? 'Création en cours…' : 'Créer mon compte'}</button>}
                  </div>
                </div>
              </form>
            </>
          )}
          <p className="auth-foot auth-foot--wizard">Vous avez déjà un compte ? <Link className="font-medium" to="/login">Se connecter</Link></p>
        </section>
      ) : (
        <section className="auth-card"><div className="auth-card__head"><p className="auth-card__eyebrow">COURS EN LIGNE</p><h1>{title.title}</h1><p>{title.intro}</p></div>
          {message ? <div className="callout callout--ok" role="status"><p>{message}</p></div> : <form className="form" onSubmit={(event) => void submit(event)} noValidate>
            {flow === 'forgot' && <div className="field"><label className="field__label" htmlFor="email">Adresse email</label><input className="input" id="email" type="email" required autoComplete="email" placeholder="nom@exemple.com" value={values.email ?? ''} onChange={update('email')} /></div>}
            {(flow === 'reset' || flow === 'verify') && <div className="field"><label className="field__label" htmlFor="token">Code reçu par email</label><input className="input" id="token" required minLength={32} placeholder="Collez le code reçu par email" value={values.token ?? ''} onChange={update('token')} /></div>}
            {flow === 'reset' && <><div className="field"><label className="field__label" htmlFor="password">Mot de passe</label><input className="input" id="password" type="password" required minLength={8} autoComplete="new-password" placeholder="Au moins 8 caractères" value={pwd} onChange={update('password')} /><small className="field__hint">Au moins 8 caractères, avec une majuscule, une minuscule et un chiffre.</small></div><div className="field"><label className="field__label" htmlFor="password_confirmation">Confirmer le mot de passe</label><input className="input" id="password_confirmation" type="password" required autoComplete="new-password" placeholder="Répétez votre mot de passe" value={values.password_confirmation ?? ''} onChange={update('password_confirmation')} /></div></>}
            {error && <div className="callout callout--bad" role="alert"><p>{error}</p></div>}
            <button className="btn btn--primary btn--full" disabled={busy}>{busy ? 'Traitement…' : flow === 'forgot' ? 'Envoyer le lien' : flow === 'verify' ? 'Vérifier mon adresse' : 'Réinitialiser le mot de passe'}</button>
          </form>}
          <p className="auth-foot">Vous avez déjà un compte ? <Link className="font-medium" to="/login">Retour à la connexion</Link></p>
          {flow === 'forgot' && <p><Link to="/auth/reset-password">J’ai déjà un code de réinitialisation</Link></p>}
        </section>
      )}
    </main>
  </>
}
