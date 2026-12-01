import { useCallback, useEffect, useRef, useState, type FormEvent } from 'react'
import { Link } from 'react-router-dom'
import { AppShell } from '../components/AppShell'
import { LiveChatPanel } from '../components/LiveChatPanel'
import { LiveKitStage } from '../components/LiveKitStage'
import { LiveLaunchpad } from '../components/LiveLaunchpad'
import { Modal } from '../components/Modal'
import { apiFetch } from '../services/api'
import type {
  Course,
  LiveActivity,
  LiveActivityAnalytics,
  LiveActivityType,
  LiveChatMessage,
  LiveEngagement,
  LiveKitConnection,
  LiveSession,
  LiveSessionStatus,
  User,
} from '../types'

const STATUS_LABELS: Record<LiveSessionStatus, { label: string; badge: string }> = {
  SCHEDULED: { label: 'Planifié', badge: 'badge--info' },
  LIVE: { label: 'En direct', badge: 'badge--ok' },
  ENDED: { label: 'Terminé', badge: 'badge--neutral' },
  CANCELLED: { label: 'Annulé', badge: 'badge--bad' },
}

const ACTIVITY_LABELS: Record<LiveActivityType, string> = {
  QUIZ: 'Quiz',
  POLL: 'Sondage',
  WORD_CLOUD: 'Nuage de mots',
  OPEN_QUESTION: 'Question ouverte',
}

type StudioTab = 'participants' | 'chat' | 'activities' | 'engagement'

type LiveAccessMode = 'public' | 'authenticated' | 'private'

function accessBadge(session: Pick<LiveSession, 'is_public' | 'requires_auth'>): { label: string; className: string } {
  if (!session.is_public) return { label: 'Privé', className: 'badge--neutral' }
  if (session.requires_auth) return { label: 'Authentifié', className: 'badge--warn' }
  return { label: 'Public', className: 'badge--accent' }
}

function defaultScheduledLocal(): string {
  const date = new Date(Date.now() + 30 * 60_000)
  const pad = (n: number) => String(n).padStart(2, '0')
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}`
}

export function LiveManagePage({ user, onLogout }: { user: User; onLogout: () => Promise<void> }) {
  const [sessions, setSessions] = useState<LiveSession[]>([])
  const [courses, setCourses] = useState<Course[]>([])
  const [selectedId, setSelectedId] = useState<string>('')
  const [activeSession, setActiveSession] = useState<LiveSession | null>(null)
  const [engagement, setEngagement] = useState<LiveEngagement | null>(null)
  const [activities, setActivities] = useState<LiveActivity[]>([])
  const [chatMessages, setChatMessages] = useState<LiveChatMessage[]>([])
  const [analytics, setAnalytics] = useState<LiveActivityAnalytics | null>(null)
  const [livekitInfo, setLivekitInfo] = useState<LiveKitConnection | null>(null)
  const livekitRoomRef = useRef<string | null>(null)
  const livekitFetchedAtRef = useRef<number>(0)
  useEffect(() => {
    livekitRoomRef.current = livekitInfo?.room_name ?? null
  }, [livekitInfo])

  const [showCreate, setShowCreate] = useState(false)
  const [showActivityModal, setShowActivityModal] = useState(false)
  const [showStatsModal, setShowStatsModal] = useState(false)
  const [showSessionsDrawer, setShowSessionsDrawer] = useState(false)
  const [activeTab, setActiveTab] = useState<StudioTab>('participants')
  const [loading, setLoading] = useState(true)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')

  // Formulaire création de live
  const [title, setTitle] = useState('')
  const [description, setDescription] = useState('')
  const [courseId, setCourseId] = useState('')
  const [scheduledAt, setScheduledAt] = useState(defaultScheduledLocal)
  const [durationMinutes, setDurationMinutes] = useState('60')
  const [accessMode, setAccessMode] = useState<LiveAccessMode>('public')

  // Formulaire création d'activité
  const [actTitle, setActTitle] = useState('')
  const [actPrompt, setActPrompt] = useState('')
  const [actType, setActType] = useState<LiveActivityType>('POLL')
  const [actOptions, setActOptions] = useState<Array<{ id: string; label: string }>>([
    { id: 'opt-1', label: '' },
    { id: 'opt-2', label: '' },
  ])
  const [actCorrect, setActCorrect] = useState('opt-1')

  const spaceLabel = user.role === 'admin' ? 'Administration' : 'Espace formateur'
  const localNav = user.role === 'admin'
    ? [{ label: 'Utilisateurs', to: '/admin/users' }, { label: 'Sessions live', to: '/admin/lives' }]
    : [{ label: 'Mes cours', to: '/teacher/courses' }, { label: 'Inscriptions', to: '/teacher/enrollments' }, { label: 'Sessions live', to: '/teacher/lives' }]

  const loadSessions = useCallback(async () => {
    try {
      const [liveList, courseList] = await Promise.all([
        apiFetch<LiveSession[]>('/api/lives'),
        apiFetch<Course[]>('/api/courses?page=1&limit=50'),
      ])
      setSessions(liveList)
      setCourses(courseList)
      setSelectedId((current) => current || liveList[0]?.id || '')
      if (liveList.length === 0) setShowCreate(true)
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : 'Impossible de charger les sessions live.')
    } finally {
      setLoading(false)
    }
  }, [])

  const loadSessionDetails = useCallback(async (sessionId: string) => {
    if (!sessionId) {
      setActiveSession(null)
      setEngagement(null)
      setActivities([])
      return
    }
    try {
      const [detail, eng, acts, chats] = await Promise.all([
        apiFetch<LiveSession>(`/api/lives/${sessionId}`),
        apiFetch<LiveEngagement>(`/api/live-sessions/${sessionId}/engagement`),
        apiFetch<LiveActivity[]>(`/api/live-sessions/${sessionId}/activities`),
        apiFetch<LiveChatMessage[]>(`/api/lives/${sessionId}/chat`),
      ])
      setActiveSession(detail)
      setEngagement(eng)
      setActivities(acts)
      setChatMessages(chats)
      if (detail.status === 'LIVE') {
        const tokenStale = Date.now() - livekitFetchedAtRef.current > 45 * 60_000
        if (!livekitRoomRef.current || livekitRoomRef.current !== detail.room_name || tokenStale) {
          try {
            const lk = await apiFetch<LiveKitConnection>(`/api/lives/${sessionId}/host-token`, { method: 'POST' })
            livekitFetchedAtRef.current = Date.now()
            setLivekitInfo((curr) => (curr?.room_name === lk.room_name && !tokenStale ? curr : lk))
          } catch {
            // LiveKit peut ne pas être joignable si non configuré
          }
        }
      } else {
        livekitFetchedAtRef.current = 0
        setLivekitInfo(null)
      }
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : 'Impossible de charger le détail du live.')
    }
  }, [])

  useEffect(() => {
    const timer = window.setTimeout(() => { void loadSessions() }, 0)
    return () => window.clearTimeout(timer)
  }, [loadSessions])

  useEffect(() => {
    if (!selectedId) return
    const timer = window.setTimeout(() => { void loadSessionDetails(selectedId) }, 0)
    return () => window.clearTimeout(timer)
  }, [selectedId, loadSessionDetails])

  useEffect(() => {
    if (!selectedId || activeSession?.status !== 'LIVE') return
    const timer = window.setInterval(() => {
      void loadSessionDetails(selectedId)
    }, 5000)
    return () => window.clearInterval(timer)
  }, [selectedId, activeSession?.status, loadSessionDetails])

  const createLive = async (event: FormEvent) => {
    event.preventDefault()
    const cleanTitle = title.trim()
    const duration = Number(durationMinutes)
    const isPublic = accessMode !== 'private'
    const requiresAuth = accessMode !== 'public'
    if (cleanTitle.length < 3) {
      setError('Le titre du live doit contenir au moins 3 caractères.')
      return
    }
    if (!scheduledAt) {
      setError('Choisissez la date et l’heure du live.')
      return
    }
    if (!Number.isFinite(duration) || duration < 5 || duration > 480) {
      setError('La durée du live doit être comprise entre 5 et 480 minutes.')
      return
    }
    if (!isPublic && !courseId) {
      setError('Un live privé doit être associé à un cours.')
      return
    }
    setBusy(true); setError(''); setNotice('')
    try {
      const isoDate = new Date(scheduledAt).toISOString()
      const created = await apiFetch<LiveSession>('/api/lives', {
        method: 'POST',
        body: JSON.stringify({
          title: title.trim(),
          description: description.trim() || undefined,
          course_id: courseId || null,
          scheduled_at: isoDate,
          duration_minutes: Number(durationMinutes) || 60,
          is_public: isPublic,
          requires_auth: requiresAuth,
        }),
      })
      setTitle(''); setDescription(''); setShowCreate(false)
      await loadSessions()
      setSelectedId(created.id)
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : 'Impossible de créer le live.')
    } finally {
      setBusy(false)
    }
  }

  const startLive = async () => {
    if (!selectedId) return
    setBusy(true); setError(''); setNotice('')
    try {
      const result = await apiFetch<{ session: LiveSession; livekit: LiveKitConnection }>(`/api/lives/${selectedId}/start`, { method: 'POST' })
      setLivekitInfo(result.livekit)
      await Promise.all([loadSessions(), loadSessionDetails(selectedId)])
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : 'Impossible de démarrer le live.')
    } finally {
      setBusy(false)
    }
  }

  const endLive = async () => {
    if (!selectedId) return
    setBusy(true); setError(''); setNotice('')
    try {
      await apiFetch<LiveSession>(`/api/lives/${selectedId}/end`, { method: 'POST' })
      setLivekitInfo(null)
      await Promise.all([loadSessions(), loadSessionDetails(selectedId)])
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : 'Impossible de terminer le live.')
    } finally {
      setBusy(false)
    }
  }

  const cancelLive = async () => {
    if (!selectedId) return
    setBusy(true); setError(''); setNotice('')
    try {
      await apiFetch<LiveSession>(`/api/lives/${selectedId}/cancel`, { method: 'POST' })
      setLivekitInfo(null)
      await Promise.all([loadSessions(), loadSessionDetails(selectedId)])
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : 'Impossible d’annuler le live.')
    } finally {
      setBusy(false)
    }
  }

  const admitParticipant = async (participantId: string) => {
    if (!selectedId) return
    setError(''); setNotice('')
    try {
      await apiFetch(`/api/lives/${selectedId}/participants/${participantId}/admit`, { method: 'POST' })
      await loadSessionDetails(selectedId)
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : 'Impossible d’admettre ce participant.')
    }
  }

  const denyParticipant = async (participantId: string) => {
    if (!selectedId) return
    setError(''); setNotice('')
    try {
      await apiFetch(`/api/lives/${selectedId}/participants/${participantId}/deny`, { method: 'POST' })
      await loadSessionDetails(selectedId)
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : 'Impossible de refuser ce participant.')
    }
  }

  const reviewPresentation = async (participantId: string, requestId: string, status: 'APPROVED' | 'DENIED') => {
    if (!selectedId) return
    setError(''); setNotice('')
    try {
      await apiFetch(`/api/lives/${selectedId}/participants/${participantId}/presentation-requests/${requestId}`, {
        method: 'POST',
        body: JSON.stringify({ status }),
      })
      await loadSessionDetails(selectedId)
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : 'Action impossible sur cette demande.')
    }
  }

  const muteParticipant = async (participantId: string) => {
    if (!selectedId) return
    setError(''); setNotice('')
    try {
      await apiFetch(`/api/lives/${selectedId}/participants/${participantId}/mute`, { method: 'POST' })
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : 'Impossible de couper le micro.')
    }
  }

  const kickParticipant = async (participantId: string) => {
    if (!selectedId) return
    setError(''); setNotice('')
    try {
      await apiFetch(`/api/lives/${selectedId}/participants/${participantId}/kick`, { method: 'POST' })
      await loadSessionDetails(selectedId)
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : 'Impossible de sortir ce participant.')
    }
  }

  const sendPresenceCheck = async (participantId: string) => {
    if (!selectedId) return
    setError(''); setNotice('')
    try {
      const result = await apiFetch<{ check_id: string; participant_id: string; expires_at: string }>(
        `/api/lives/${selectedId}/participants/${participantId}/presence-check`,
        { method: 'POST' },
      )
      await loadSessionDetails(selectedId)
      return result
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : 'Impossible d’envoyer la vérification de présence.')
    }
  }

  const createActivity = async (event: FormEvent) => {
    event.preventDefault()
    if (!selectedId) return
    const cleanTitle = actTitle.trim()
    const cleanPrompt = actPrompt.trim()
    const needsOptions = actType === 'QUIZ' || actType === 'POLL'
    const cleanOptions = actOptions
      .map((opt) => ({ id: opt.id.trim(), label: opt.label.trim() }))
      .filter((opt) => opt.label.length > 0)

    if (cleanTitle.length < 2) {
      setError('Le titre de l’activité doit contenir au moins 2 caractères.')
      return
    }
    if (cleanPrompt.length < 2) {
      setError('La question ou consigne doit contenir au moins 2 caractères.')
      return
    }
    if (needsOptions && cleanOptions.length < 2) {
      setError('Proposez au moins deux choix pour un quiz ou un sondage.')
      return
    }
    const resolvedCorrect = actType === 'QUIZ'
      ? (cleanOptions.some((o) => o.id === actCorrect) ? actCorrect : cleanOptions[0]?.id)
      : undefined
    setBusy(true); setError(''); setNotice('')
    try {
      await apiFetch(`/api/live-sessions/${selectedId}/activities`, {
        method: 'POST',
        body: JSON.stringify({
          title: cleanTitle,
          prompt: cleanPrompt,
          activity_type: actType,
          options: needsOptions ? cleanOptions : undefined,
          correct_answer: resolvedCorrect,
        }),
      })
      setActTitle(''); setActPrompt('')
      setActOptions([{ id: 'opt-1', label: '' }, { id: 'opt-2', label: '' }])
      setActCorrect('opt-1')
      setShowActivityModal(false)
      await loadSessionDetails(selectedId)
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : 'Impossible de créer l’activité.')
    } finally {
      setBusy(false)
    }
  }

  const closeActivity = async (activityId: string) => {
    if (!selectedId) return
    setError(''); setNotice('')
    try {
      await apiFetch(`/api/activities/${activityId}/close`, { method: 'POST' })
      await loadSessionDetails(selectedId)
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : 'Impossible de fermer l’activité.')
    }
  }

  const viewAnalytics = async (activityId: string) => {
    setError('')
    try {
      const data = await apiFetch<LiveActivityAnalytics>(`/api/activities/${activityId}/analytics`)
      setAnalytics(data)
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : 'Impossible de charger les résultats.')
    }
  }

  const sendHostChat = async (message: string) => {
    if (!selectedId) return
    const sent = await apiFetch<LiveChatMessage>(`/api/lives/${selectedId}/chat`, {
      method: 'POST',
      body: JSON.stringify({ message }),
    })
    setChatMessages((curr) => [...curr, sent])
  }

  const copyPublicLink = async (slug: string) => {
    const url = `${window.location.origin}/live/${slug}`
    try {
      await navigator.clipboard.writeText(url)
      setNotice(`Lien d’invitation copié dans le presse-papiers : ${url}`)
    } catch {
      setNotice(`Lien d’invitation : ${url}`)
    }
  }

  return (
    <AppShell user={user} onLogout={onLogout} spaceLabel={spaceLabel} localNav={localNav} wide>
      {!(activeSession?.status === 'LIVE' && livekitInfo) && (
        <div className="page-head">
          <div>
            <h1 className="page-head__title">Studio Live</h1>
            <p className="page-head__meta">Planifiez vos séances, gérez les participants et animez des activités en direct.</p>
          </div>
          <div className="flex gap-2">
            {selectedId && (
              <button type="button" className="btn btn--secondary btn--sm" onClick={() => void loadSessionDetails(selectedId)}>
                Actualiser
              </button>
            )}
            <button type="button" className="btn btn--primary btn--sm" onClick={() => setShowCreate(true)}>
              + Planifier un live
            </button>
          </div>
        </div>
      )}

      {error && <div className="callout callout--bad mb-3" role="alert"><p>{error}</p></div>}
      {notice && <div className="callout callout--ok mb-3" role="status"><p>{notice}</p></div>}

      <Modal
        open={showCreate}
        onClose={() => setShowCreate(false)}
        title="Planifier une nouvelle session"
        subtitle="Renseignez les informations de la séance puis générez votre salle interactive."
        size="md"
      >
        <form className="form" onSubmit={(event) => void createLive(event)} noValidate>
          <div className="field">
            <label className="field__label" htmlFor="live-title">Titre</label>
            <input className="input" id="live-title" required minLength={3} maxLength={190} placeholder="Ex. Atelier API REST & JWT" value={title} onChange={(e) => setTitle(e.target.value)} />
          </div>
          <div className="field">
            <label className="field__label" htmlFor="live-type">Type d’accès au live</label>
            <select
              className="input"
              id="live-type"
              value={accessMode}
              onChange={(e) => setAccessMode(e.target.value as LiveAccessMode)}
            >
              <option value="public">Public — Ouvert à tous via lien d’invitation</option>
              <option value="authenticated">Authentifié — Connexion à un compte requise</option>
              <option value="private">Privé — Réservé aux apprenants inscrits au cours</option>
            </select>
          </div>
          <div className="field">
            <label className="field__label" htmlFor="live-course">
              Cours associé {accessMode === 'private' ? <span className="text-bad">*</span> : <span className="text-muted">(facultatif)</span>}
            </label>
            <select className="input" id="live-course" required={accessMode === 'private'} value={courseId} onChange={(e) => setCourseId(e.target.value)}>
              <option value="">{accessMode === 'private' ? 'Choisir le cours concerné' : 'Aucun cours associé'}</option>
              {courses.map((course) => <option key={course.id} value={course.id}>{course.title}</option>)}
            </select>
            {accessMode === 'private' && <small className="field__hint">Seuls les apprenants inscrits à ce cours pourront voir et rejoindre ce live privé.</small>}
            {accessMode === 'authenticated' && <small className="field__hint">Tout utilisateur connecté sur la plateforme pourra rejoindre ce live.</small>}
          </div>
          <div className="form-grid form-grid--2">
            <div className="field">
              <label className="field__label" htmlFor="live-date">Date et heure</label>
              <input className="input" id="live-date" type="datetime-local" required value={scheduledAt} onChange={(e) => setScheduledAt(e.target.value)} />
            </div>
            <div className="field">
              <label className="field__label" htmlFor="live-duration">Durée (min)</label>
              <input className="input" id="live-duration" type="number" min={5} max={480} required value={durationMinutes} onChange={(e) => setDurationMinutes(e.target.value)} />
            </div>
          </div>
          <div className="field">
            <label className="field__label" htmlFor="live-desc">Description</label>
            <textarea className="input" id="live-desc" rows={3} placeholder="Objectifs de la séance…" value={description} onChange={(e) => setDescription(e.target.value)} />
          </div>
          <div className="modal__actions">
            <button type="button" className="btn btn--ghost" onClick={() => setShowCreate(false)}>Annuler</button>
            <button className="btn btn--primary" disabled={busy}>{busy ? 'Création…' : 'Planifier le live'}</button>
          </div>
        </form>
      </Modal>

      <div className={`live-studio ${activeSession?.status === 'LIVE' && livekitInfo && !showSessionsDrawer ? 'is-broadcasting' : ''}`}>
        {/* Colonne gauche : liste compacte des sessions (masquée par défaut pendant un direct actif) */}
        {(!activeSession || activeSession.status !== 'LIVE' || !livekitInfo || showSessionsDrawer) && (
        <aside className="panel live-sessions-sidebar">
          <div className="panel__head">
            <h2>Sessions</h2>
            <span className="data-panel__count">{loading ? '…' : `${sessions.length}`}</span>
          </div>
          {sessions.length === 0 ? (
            <p className="empty-state">Aucune session live planifiée.</p>
          ) : (
            <ul className="live-session-list">
              {sessions.map((item) => {
                const st = STATUS_LABELS[item.status]
                const isSelected = item.id === selectedId
                return (
                  <li key={item.id} className={isSelected ? 'is-selected' : ''}>
                    <button type="button" className="live-session-item" onClick={() => { setSelectedId(item.id); setAnalytics(null); setLivekitInfo(null) }}>
                      <div className="live-session-item__top">
                        <strong>{item.title}</strong>
                        <span className={`badge ${st.badge}`}>{st.label}</span>
                      </div>
                      <small>{accessBadge(item).label} · {new Date(item.scheduled_at).toLocaleString('fr-FR')} · {item.duration_minutes} min</small>
                    </button>
                  </li>
                )
              })}
            </ul>
          )}
        </aside>
        )}

        {/* Colonne droite : espace de contrôle structuré par onglets */}
        <div className="live-console-col">
          {!activeSession ? (
            <section className="panel empty-state">
              <p>Sélectionnez ou planifiez une session live pour ouvrir le studio.</p>
            </section>
          ) : (
            <>
              {activeSession.status === 'SCHEDULED' ? (
                <LiveLaunchpad
                  session={activeSession}
                  accessLabel={accessBadge(activeSession).label}
                  accessBadgeClass={accessBadge(activeSession).className}
                  busy={busy}
                  onStart={() => void startLive()}
                  onCancel={() => void cancelLive()}
                  onCopyLink={(slug) => void copyPublicLink(slug)}
                />
              ) : (
                <>
                  <section className={`panel ${livekitInfo ? 'live-control-card--compact' : 'live-control-card'}`}>
                    <div className="live-control-head">
                      <div>
                        <div className="flex gap-2" style={{ alignItems: 'center', flexWrap: 'wrap' }}>
                          <span className={`badge ${STATUS_LABELS[activeSession.status].badge}`}>{STATUS_LABELS[activeSession.status].label}</span>
                          <span className={`badge ${accessBadge(activeSession).className}`}>
                            {accessBadge(activeSession).label}
                          </span>
                          <small className="text-muted">{new Date(activeSession.scheduled_at).toLocaleString('fr-FR')} · {activeSession.duration_minutes} min</small>
                        </div>
                        <h2 className="mt-1">{activeSession.title}</h2>
                        {!livekitInfo && activeSession.description && <p>{activeSession.description}</p>}
                      </div>
                      <div className="live-control-actions">
                        {activeSession.status === 'LIVE' && livekitInfo && (
                          <button type="button" className="btn btn--ghost btn--sm" onClick={() => setShowSessionsDrawer((prev) => !prev)}>
                            {showSessionsDrawer ? 'Masquer sessions' : `Sessions (${sessions.length})`}
                          </button>
                        )}
                        {activeSession.is_public ? (
                          <>
                            <button type="button" className="btn btn--secondary btn--sm" onClick={() => void copyPublicLink(activeSession.slug)}>
                              Copier le lien
                            </button>
                            <Link className="btn btn--secondary btn--sm" to={`/live/${activeSession.slug}`}>
                              Ouvrir la salle
                            </Link>
                          </>
                        ) : (
                          <span className="badge badge--neutral">Accès réservé au cours</span>
                        )}
                        <button type="button" className="btn btn--secondary btn--sm" onClick={() => setShowStatsModal(true)}>
                          Statistiques & Outils ({(engagement?.summary.participant_count ?? 0) + activities.length})
                        </button>
                        {activeSession.status === 'LIVE' && (
                          <>
                            <button type="button" className="btn btn--danger btn--sm" disabled={busy} onClick={() => void endLive()}>
                              Terminer le live
                            </button>
                            <button type="button" className="btn btn--ghost btn--sm" disabled={busy} onClick={() => void cancelLive()}>
                              Annuler le live
                            </button>
                          </>
                        )}
                      </div>
                    </div>
                  </section>

                  {livekitInfo && (
                    <div className="mt-3">
                      <LiveKitStage
                        connection={livekitInfo}
                        sessionTitle={activeSession.title}
                        canPresent
                        chatMessages={chatMessages}
                        onSendChat={sendHostChat}
                        onRefreshChat={() => { if (selectedId) void loadSessionDetails(selectedId) }}
                        onEndLive={endLive}
                        endingLive={busy}
                        waitingParticipants={(engagement?.participants ?? []).filter((p) => p.status === 'WAITING').map((p) => ({ id: p.id, name: p.name }))}
                        onAdmitParticipant={(participantId) => void admitParticipant(participantId)}
                        onDenyParticipant={(participantId) => void denyParticipant(participantId)}
                        pendingPresentations={engagement?.pending_presentation_requests ?? []}
                        onReviewPresentation={(participantId, requestId, status) => void reviewPresentation(participantId, requestId, status)}
                        onMuteParticipant={muteParticipant}
                        onKickParticipant={kickParticipant}
                        onPresenceCheck={sendPresenceCheck}
                        attendance={engagement?.attendance}
                        activitiesCount={activities.length}
                        activitiesPanel={(
                          <>
                            <button
                              type="button"
                              className="btn btn--primary btn--sm btn--full"
                              disabled={activeSession.status !== 'LIVE'}
                              onClick={() => { setActType('QUIZ'); setShowActivityModal(true) }}
                            >
                              + Donner un QCM / Activité
                            </button>
                            {activities.length === 0 ? (
                              <p className="meet-drawer__empty">Aucun QCM ou activité lancé pour ce live.</p>
                            ) : (
                              activities.map((act) => (
                                <div key={act.id} className="meet-drawer-card">
                                  <div className="flex gap-2" style={{ justifyContent: 'space-between', alignItems: 'center' }}>
                                    <h4>{act.title}</h4>
                                    <span className="badge badge--neutral">{ACTIVITY_LABELS[act.activity_type]}</span>
                                  </div>
                                  <p>{act.prompt}</p>
                                  <div className="flex gap-2">
                                    <button type="button" className="btn btn--secondary btn--sm" onClick={() => void viewAnalytics(act.id)}>
                                      Résultats
                                    </button>
                                    {act.status === 'OPEN' ? (
                                      <button type="button" className="btn btn--danger btn--sm" onClick={() => void closeActivity(act.id)}>
                                        Fermer
                                      </button>
                                    ) : (
                                      <span className="badge badge--neutral">Fermé</span>
                                    )}
                                  </div>
                                </div>
                              ))
                            )}
                          </>
                        )}
                      />
                    </div>
                  )}
                </>
              )}

              <Modal
                open={showStatsModal}
                onClose={() => setShowStatsModal(false)}
                title="Statistiques & Outils du live"
                subtitle={activeSession.title}
                size="lg"
              >
                {engagement && (
                  <div className="live-stats-grid mb-3">
                    <div className="live-stat"><strong>{engagement.summary.admitted_count}</strong><span>Admis</span></div>
                    <div className="live-stat"><strong>{engagement.summary.waiting_count}</strong><span>En attente</span></div>
                    <div className="live-stat"><strong>{engagement.summary.reaction_count}</strong><span>Réactions</span></div>
                    <div className="live-stat"><strong>{engagement.summary.activity_response_count}</strong><span>Réponses</span></div>
                  </div>
                )}
                <div className="live-tabs" role="tablist" aria-label="Outils du studio live">
                  <button type="button" role="tab" aria-selected={activeTab === 'participants'} className={`live-tab${activeTab === 'participants' ? ' is-active' : ''}`} onClick={() => setActiveTab('participants')}>
                    Participants <span>{engagement?.summary.participant_count ?? 0}</span>
                  </button>
                  <button type="button" role="tab" aria-selected={activeTab === 'chat'} className={`live-tab${activeTab === 'chat' ? ' is-active' : ''}`} onClick={() => setActiveTab('chat')}>
                    Chat <span>{chatMessages.length}</span>
                  </button>
                  <button type="button" role="tab" aria-selected={activeTab === 'activities'} className={`live-tab${activeTab === 'activities' ? ' is-active' : ''}`} onClick={() => setActiveTab('activities')}>
                    Activités & Résultats <span>{activities.length}</span>
                  </button>
                  <button type="button" role="tab" aria-selected={activeTab === 'engagement'} className={`live-tab${activeTab === 'engagement' ? ' is-active' : ''}`} onClick={() => setActiveTab('engagement')}>
                    Engagement <span>{engagement?.summary.reaction_count ?? 0}</span>
                  </button>
                </div>

                {activeTab === 'chat' && (
                  <div className="live-tab-body">
                    <LiveChatPanel
                      messages={chatMessages}
                      onSend={sendHostChat}
                      disabled={activeSession.status === 'ENDED' || activeSession.status === 'CANCELLED'}
                      roleLabel="teacher"
                    />
                  </div>
                )}

                {activeTab === 'participants' && (
                  <div className="live-tab-body">
                    {engagement?.pending_presentation_requests.length ? (
                      <div className="mb-3">
                        <h3 className="mb-2">Demandes de présentation ({engagement.pending_presentation_requests.length})</h3>
                        <ul className="learner-results">
                          {engagement.pending_presentation_requests.map((req) => (
                            <li key={req.id}>
                              <div>
                                <strong>{req.participant?.name ?? 'Participant'}</strong>
                                {req.note && <div className="cell-sub">{req.note}</div>}
                              </div>
                              <div className="flex gap-2">
                                <button type="button" className="btn btn--primary btn--sm" onClick={() => void reviewPresentation(req.participant_id, req.id, 'APPROVED')}>Approuver</button>
                                <button type="button" className="btn btn--danger btn--sm" onClick={() => void reviewPresentation(req.participant_id, req.id, 'DENIED')}>Refuser</button>
                              </div>
                            </li>
                          ))}
                        </ul>
                      </div>
                    ) : null}

                    <div className="panel__head">
                      <h3>Liste de présence ({engagement?.attendance?.length ?? 0})</h3>
                      {activeSession.status !== 'LIVE' && (
                        <span className="badge badge--neutral">Démarrez le live pour admettre</span>
                      )}
                    </div>
                    <ul className="learner-results mt-2">
                      {engagement?.attendance?.length ? engagement.attendance.map((a) => (
                        <li key={a.participant_id || a.user_id || a.name}>
                          <div>
                            <strong>{a.name}</strong>
                            <div className="cell-sub">
                              {a.email ? `${a.email} · ` : ''}
                              {a.presence_status === 'PRESENT'
                                ? 'Présent'
                                : a.presence_status === 'PENDING'
                                  ? 'Vérification en cours (1 min)…'
                                  : a.presence_status === 'ABSENT'
                                    ? 'Pas présent'
                                    : 'Non connecté'}
                            </div>
                          </div>
                          <span className={`badge ${
                            a.presence_status === 'PRESENT'
                              ? 'badge--ok'
                              : a.presence_status === 'ABSENT'
                                ? 'badge--danger'
                                : a.presence_status === 'PENDING'
                                  ? 'badge--warn'
                                  : 'badge--neutral'
                          }`}>
                            {a.presence_status === 'PRESENT'
                              ? 'Présent'
                              : a.presence_status === 'PENDING'
                                ? 'En attente…'
                                : a.presence_status === 'ABSENT'
                                  ? 'Pas présent'
                                  : 'Non connecté'}
                          </span>
                        </li>
                      )) : <li><span>Aucun étudiant inscrit ou connecté pour le moment.</span></li>}
                    </ul>

                    <div className="panel__head mt-4">
                      <h3>Contrôle des participants</h3>
                    </div>
                    <ul className="learner-results mt-2">
                      {engagement?.participants.length ? engagement.participants.map((p) => (
                        <li key={p.id}>
                          <div>
                            <strong>{p.name}</strong>
                            <div className="cell-sub">
                              {p.status === 'WAITING'
                                ? 'En attente d’admission'
                                : p.status === 'ADMITTED'
                                  ? 'Admis dans la salle'
                                  : 'Accès refusé'}
                            </div>
                          </div>
                          {p.status === 'WAITING' ? (
                            <div className="flex gap-2">
                              <button
                                type="button"
                                className="btn btn--primary btn--sm"
                                disabled={activeSession.status !== 'LIVE'}
                                title={activeSession.status !== 'LIVE' ? 'Démarrez le live pour admettre' : undefined}
                                onClick={() => void admitParticipant(p.id)}
                              >
                                Admettre
                              </button>
                              <button type="button" className="btn btn--danger btn--sm" onClick={() => void denyParticipant(p.id)}>
                                Refuser
                              </button>
                            </div>
                          ) : p.status === 'ADMITTED' ? (
                            <div className="flex gap-2">
                              {activeSession.status === 'LIVE' && (
                                <>
                                  <button type="button" className="btn btn--secondary btn--sm" onClick={() => void sendPresenceCheck(p.id)}>
                                    Tu es là ?
                                  </button>
                                  <button type="button" className="btn btn--secondary btn--sm" onClick={() => void muteParticipant(p.id)}>
                                    Couper micro
                                  </button>
                                </>
                              )}
                              <button type="button" className="btn btn--danger btn--sm" onClick={() => void kickParticipant(p.id)}>
                                Sortir
                              </button>
                            </div>
                          ) : (
                            <span className="badge badge--danger">{p.status}</span>
                          )}
                        </li>
                      )) : <li><span>Aucun participant pour le moment.</span></li>}
                    </ul>
                  </div>
                )}

                {activeTab === 'activities' && (
                  <div className="live-tab-body">
                    <div className="panel__head">
                      <div>
                        <h3>Activités lancées ({activities.length})</h3>
                        <p>Quiz, sondages, nuages de mots et questions ouvertes.</p>
                      </div>
                      <button
                        type="button"
                        className="btn btn--primary btn--sm"
                        disabled={activeSession.status === 'ENDED'}
                        onClick={() => setShowActivityModal(true)}
                      >
                        + Nouvelle activité
                      </button>
                    </div>

                    <ul className="learner-results mt-2">
                      {activities.map((act) => (
                        <li key={act.id}>
                          <div>
                            <strong>{act.title}</strong> <span className="badge badge--neutral">{ACTIVITY_LABELS[act.activity_type]}</span>
                            <div className="cell-sub">{act.prompt}</div>
                          </div>
                          <div className="flex gap-2">
                            <button type="button" className="btn btn--secondary btn--sm" onClick={() => void viewAnalytics(act.id)}>Résultats</button>
                            {act.status === 'OPEN' && (
                              <button type="button" className="btn btn--danger btn--sm" onClick={() => void closeActivity(act.id)}>Fermer</button>
                            )}
                          </div>
                        </li>
                      ))}
                      {activities.length === 0 && <li><span>Aucune activité créée pour ce live.</span></li>}
                    </ul>
                  </div>
                )}

                {activeTab === 'engagement' && (
                  <div className="live-tab-body">
                    <h3>Réactions des participants</h3>
                    {engagement?.reactions.length ? (
                      <div className="live-reactions-summary mt-2">
                        {engagement.reactions.map((r) => (
                          <span key={r.reaction} className="badge badge--neutral">{r.reaction} {r.count}</span>
                        ))}
                      </div>
                    ) : (
                      <p className="text-muted mt-1">Aucune réaction reçue pour le moment.</p>
                    )}

                    <h3 className="mt-3">Fil d’activité récente</h3>
                    <ul className="live-timeline mt-2">
                      {engagement?.timeline.length ? engagement.timeline.slice(-10).reverse().map((ev) => (
                        <li key={ev.id}>
                          <strong>{ev.participant?.name ?? 'Système'}</strong> — <span>{ev.event_type}</span>
                          <small>{new Date(ev.occurred_at).toLocaleTimeString('fr-FR')}</small>
                        </li>
                      )) : <li><span>Aucun événement enregistré.</span></li>}
                    </ul>
                  </div>
                )}
                <div className="modal__actions">
                  <button type="button" className="btn btn--primary" onClick={() => setShowStatsModal(false)}>Fermer</button>
                </div>
              </Modal>

              <Modal
                open={Boolean(analytics)}
                onClose={() => setAnalytics(null)}
                title={analytics ? `Résultats : ${analytics.activity.title}` : 'Résultats'}
                subtitle={analytics ? `${analytics.activity.prompt}` : undefined}
                size="lg"
              >
                {analytics && (() => {
                  const participationPct = analytics.summary.participant_count
                    ? Math.min(100, Math.round((analytics.summary.response_count / analytics.summary.participant_count) * 100))
                    : 0
                  const isQuiz = analytics.activity.activity_type === 'QUIZ'
                  const successPct = isQuiz && analytics.summary.response_count
                    ? Math.round((analytics.summary.correct_count / analytics.summary.response_count) * 100)
                    : null
                  const optionLabelById = new Map(
                    (analytics.activity.options ?? []).map((opt) => [opt.id, opt.label]),
                  )
                  const participantNameById = new Map(
                    (engagement?.participants ?? []).map((p) => [p.id, p.name]),
                  )
                  return (
                    <div className="form-stack" style={{ padding: 0, border: 0, boxShadow: 'none' }}>
                      <div className="live-stats-grid">
                        <div className="live-stat">
                          <strong>{analytics.summary.response_count}</strong>
                          <span>Réponses</span>
                        </div>
                        <div className="live-stat">
                          <strong>{participationPct}%</strong>
                          <span>Participation ({analytics.summary.response_count}/{analytics.summary.participant_count})</span>
                        </div>
                        {isQuiz && (
                          <>
                            <div className="live-stat">
                              <strong>{analytics.summary.correct_count}</strong>
                              <span>Bonnes réponses</span>
                            </div>
                            <div className="live-stat">
                              <strong>{successPct ?? 0}%</strong>
                              <span>Taux de réussite</span>
                            </div>
                          </>
                        )}
                      </div>

                      <div className="mt-3">
                        <h3 className="mb-2">Répartition des réponses</h3>
                        <ul className="live-bars">
                          {analytics.distribution.map((item) => {
                            const pct = analytics.summary.response_count ? Math.round((item.count / analytics.summary.response_count) * 100) : 0
                            const isCorrectChoice = isQuiz && analytics.activity.correct_answer === item.answer
                            return (
                              <li key={String(item.answer)}>
                                <div className="live-bars__label">
                                  <span>
                                    {item.label}
                                    {isCorrectChoice && <span className="badge badge--ok ml-2">Bonne réponse</span>}
                                  </span>
                                  <strong>{item.count} ({pct}%)</strong>
                                </div>
                                <div className="live-bars__track"><div className="live-bars__fill" style={{ width: `${pct}%` }} /></div>
                              </li>
                            )
                          })}
                        </ul>
                      </div>

                      <div className="mt-3">
                        <h3 className="mb-2">Réponses par participant ({analytics.responses.length})</h3>
                        {analytics.responses.length === 0 ? (
                          <p className="text-muted">Aucune réponse enregistrée pour le moment.</p>
                        ) : (
                          <div className="table-wrap">
                            <table className="table">
                              <thead>
                                <tr>
                                  <th>Participant</th>
                                  <th>Réponse</th>
                                  <th>Résultat</th>
                                  <th>Heure</th>
                                </tr>
                              </thead>
                              <tbody>
                                {analytics.responses.map((resp) => {
                                  const who = resp.participant?.name ?? participantNameById.get(resp.participant_id) ?? 'Participant'
                                  const rawAnswer = typeof resp.answer === 'string' ? resp.answer : JSON.stringify(resp.answer)
                                  const displayAnswer = optionLabelById.get(rawAnswer) ?? rawAnswer
                                  return (
                                    <tr key={resp.id}>
                                      <td><strong>{who}</strong></td>
                                      <td>{displayAnswer}</td>
                                      <td>
                                        {resp.is_correct === true ? (
                                          <span className="badge badge--ok">Correct</span>
                                        ) : resp.is_correct === false ? (
                                          <span className="badge badge--bad">Incorrect</span>
                                        ) : (
                                          <span className="badge badge--neutral">Enregistrée</span>
                                        )}
                                      </td>
                                      <td className="tabular">{new Date(resp.submitted_at).toLocaleTimeString('fr-FR')}</td>
                                    </tr>
                                  )
                                })}
                              </tbody>
                            </table>
                          </div>
                        )}
                      </div>
                    </div>
                  )
                })()}
                <div className="modal__actions">
                  {analytics && (
                    <button type="button" className="btn btn--secondary" onClick={() => void viewAnalytics(analytics.activity.id)}>
                      Actualiser
                    </button>
                  )}
                  <button type="button" className="btn btn--primary" onClick={() => setAnalytics(null)}>Fermer</button>
                </div>
              </Modal>

              <Modal
                open={showActivityModal}
                onClose={() => setShowActivityModal(false)}
                title="Nouvelle activité en direct"
                subtitle="Lancez une interaction immédiate auprès des participants."
                size="md"
              >
                <form className="form" onSubmit={(event) => void createActivity(event)} noValidate>
                  <div className="form-grid form-grid--2">
                    <div className="field">
                      <label className="field__label" htmlFor="act-type">Type</label>
                      <select className="input" id="act-type" value={actType} onChange={(e) => setActType(e.target.value as LiveActivityType)}>
                        <option value="POLL">Sondage</option>
                        <option value="QUIZ">Quiz</option>
                        <option value="WORD_CLOUD">Nuage de mots</option>
                        <option value="OPEN_QUESTION">Question ouverte</option>
                      </select>
                    </div>
                    <div className="field">
                      <label className="field__label" htmlFor="act-title">Titre</label>
                      <input className="input" id="act-title" required minLength={2} placeholder="Ex. Quel code HTTP pour un conflit ?" value={actTitle} onChange={(e) => setActTitle(e.target.value)} />
                    </div>
                  </div>
                  <div className="field">
                    <label className="field__label" htmlFor="act-prompt">Question / Consigne</label>
                    <input className="input" id="act-prompt" required minLength={2} placeholder="Posez votre question aux participants…" value={actPrompt} onChange={(e) => setActPrompt(e.target.value)} />
                  </div>

                  {(actType === 'POLL' || actType === 'QUIZ') && (
                    <div className="field">
                      <span className="field__label">
                        Choix proposés {actType === 'QUIZ' && <small className="text-muted">(cochez la bonne réponse)</small>}
                      </span>
                      <div className="live-options-editor">
                        {actOptions.map((opt, idx) => (
                          <div key={opt.id} className="live-option-row">
                            {actType === 'QUIZ' && (
                              <input type="radio" name="correct_answer" checked={actCorrect === opt.id} onChange={() => setActCorrect(opt.id)} aria-label={`Bonne réponse ${idx + 1}`} />
                            )}
                            <input
                              className="input"
                              placeholder={`Choix ${idx + 1}`}
                              value={opt.label}
                              onChange={(e) => setActOptions((curr) => curr.map((o) => o.id === opt.id ? { ...o, label: e.target.value } : o))}
                            />
                            {actOptions.length > 2 && (
                              <button type="button" className="text-button" onClick={() => setActOptions((curr) => curr.filter((o) => o.id !== opt.id))}>×</button>
                            )}
                          </div>
                        ))}
                      </div>
                      <button type="button" className="btn btn--ghost btn--sm mt-1" onClick={() => setActOptions((curr) => [...curr, { id: `opt-${Date.now()}-${curr.length + 1}`, label: '' }])}>
                        + Ajouter un choix
                      </button>
                    </div>
                  )}

                  <div className="modal__actions">
                    <button type="button" className="btn btn--ghost" onClick={() => setShowActivityModal(false)}>Annuler</button>
                    <button className="btn btn--primary" disabled={busy}>
                      {busy ? 'Envoi…' : 'Lancer l’activité'}
                    </button>
                  </div>
                </form>
              </Modal>
            </>
          )}
        </div>
      </div>
    </AppShell>
  )
}
