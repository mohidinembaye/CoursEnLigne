import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import type { LiveSession } from '../types'

interface LiveLaunchpadProps {
  session: LiveSession
  accessLabel: string
  accessBadgeClass: string
  busy: boolean
  onStart: () => void
  onCancel?: () => void
  onCopyLink: (slug: string) => void
}

export function LiveLaunchpad({
  session,
  accessLabel,
  accessBadgeClass,
  busy,
  onStart,
  onCancel,
  onCopyLink,
}: LiveLaunchpadProps) {
  const videoRef = useRef<HTMLVideoElement | null>(null)
  const streamRef = useRef<MediaStream | null>(null)
  const [previewOn, setPreviewOn] = useState(false)
  const [previewError, setPreviewError] = useState('')

  useEffect(() => {
    return () => {
      streamRef.current?.getTracks().forEach((t) => t.stop())
      streamRef.current = null
    }
  }, [])

  const togglePreview = async () => {
    setPreviewError('')
    if (previewOn) {
      streamRef.current?.getTracks().forEach((t) => t.stop())
      streamRef.current = null
      if (videoRef.current) videoRef.current.srcObject = null
      setPreviewOn(false)
      return
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ video: true, audio: false })
      streamRef.current = stream
      if (videoRef.current) videoRef.current.srcObject = stream
      setPreviewOn(true)
    } catch {
      setPreviewError('Caméra indisponible ou permission refusée dans le navigateur.')
    }
  }

  return (
    <section className="panel live-launchpad">
      <div className="live-launchpad__preview">
        <div className="live-launchpad__video-box">
          {previewOn ? (
            <video ref={videoRef} autoPlay playsInline muted className="live-launchpad__video" />
          ) : (
            <div className="live-launchpad__placeholder">
              <span className="live-launchpad__cam-icon" aria-hidden="true">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
                  <rect x="2" y="6" width="14" height="12" rx="2.5" />
                  <path d="m16 10 6-3v10l-6-3" />
                </svg>
              </span>
              <strong>Aperçu caméra hors ligne</strong>
              <small>Testez votre image avant d’ouvrir la salle aux participants.</small>
            </div>
          )}
        </div>
        <div className="live-launchpad__preview-bar">
          <button type="button" className="btn btn--secondary btn--sm" onClick={() => void togglePreview()}>
            {previewOn ? 'Couper l’aperçu' : 'Tester la caméra'}
          </button>
          <small className="text-muted">Votre aperçu reste privé dans ce navigateur.</small>
        </div>
        {previewError && <div className="callout callout--bad mt-2" role="alert"><p>{previewError}</p></div>}
      </div>

      <div className="live-launchpad__info">
        <div className="flex gap-2" style={{ alignItems: 'center', flexWrap: 'wrap' }}>
          <span className="badge badge--info">Prêt à démarrer</span>
          <span className={`badge ${accessBadgeClass}`}>{accessLabel}</span>
        </div>

        <h2 className="mt-2">{session.title}</h2>
        <p className="mt-1">
          {session.description || 'Vérifiez vos paramètres puis lancez le direct pour ouvrir la salle vidéo LiveKit.'}
        </p>

        <dl className="live-launchpad__meta mt-3">
          <div>
            <dt>Horaire prévu</dt>
            <dd>{new Date(session.scheduled_at).toLocaleString('fr-FR')}</dd>
          </div>
          <div>
            <dt>Durée</dt>
            <dd>{session.duration_minutes} minutes</dd>
          </div>
          <div>
            <dt>Accès</dt>
            <dd>
              {!session.is_public
                ? 'Privé (inscrits au cours)'
                : session.requires_auth
                  ? 'Authentifié (compte requis)'
                  : 'Public (lien d’invitation)'}
            </dd>
          </div>
        </dl>

        <div className="live-launchpad__actions mt-3">
          <button type="button" className="btn btn--primary live-launch-cta" disabled={busy} onClick={onStart}>
            {busy ? 'Ouverture de la salle…' : 'Lancer le direct maintenant'}
          </button>
          <div className="flex gap-2" style={{ flexWrap: 'wrap' }}>
            {session.is_public && (
              <>
                <button type="button" className="btn btn--secondary btn--sm" onClick={() => onCopyLink(session.slug)}>
                  Copier le lien
                </button>
                <Link className="btn btn--ghost btn--sm" to={`/live/${session.slug}`}>
                  Aperçu salle
                </Link>
              </>
            )}
            {onCancel && (
              <button type="button" className="btn btn--danger btn--sm" disabled={busy} onClick={onCancel}>
                Annuler le live
              </button>
            )}
          </div>
        </div>
      </div>
    </section>
  )
}
