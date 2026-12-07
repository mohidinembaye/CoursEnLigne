import { useCallback, useEffect, useRef, useState, type FormEvent } from 'react'
import { Link, useParams } from 'react-router-dom'
import { AppShell } from '../components/AppShell'
import { BrandMark } from '../components/BrandMark'
import { LiveChatPanel } from '../components/LiveChatPanel'
import { LiveKitStage } from '../components/LiveKitStage'
import { Modal } from '../components/Modal'
import { ApiError, apiFetch } from '../services/api'
import type {
  LiveActivity,
  LiveChatMessage,
  LiveEngagement,
  LiveKitConnection,
  LiveParticipant,
  LiveReactionEmoji,
  LiveSession,
  User,
} from '../types'

export function LearnerLivesPage({ user, onLogout }: { user: User; onLogout: () => Promise<void> }) {
  const [sessions, setSessions] = useState<LiveSession[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    let alive = true
    apiFetch<LiveSession[]>('/api/lives/learner')
      .then((list) => { if (alive) setSessions(list) })
      .catch((caught: unknown) => { if (alive) setError(caught instanceof Error ? caught.message : 'Impossible de charger les sessions live.') })
      .finally(() => { if (alive) setLoading(false) })
    return () => { alive = false }
  }, [])

  return (
    <AppShell user={user} onLogout={onLogout} spaceLabel="Espace apprenant" localNav={[{ label: 'Catalogue', to: '/learner/courses' }, { label: 'Mes inscriptions', to: '/learner/enrollments' }, { label: 'Sessions live', to: '/learner/lives' }]}>
      <div className="page-head">
        <div>
          <h1 className="page-head__title">Sessions live</h1>
          <p className="page-head__meta">Rejoignez les classes virtuelles publiques ou privées de vos cours.</p>
        </div>
      </div>
      {error && <div className="callout callout--bad mb-3" role="alert"><p>{error}</p></div>}
      {loading ? (
        <section className="panel"><p>Chargement des sessions…</p></section>
      ) : sessions.length === 0 ? (
        <section className="panel empty-state"><p>Aucune session live ouverte pour le moment.</p></section>
      ) : (
        <div className="course-grid">
          {sessions.map((session) => (
            <article className="panel" key={session.id}>
              <div className="flex gap-2" style={{ alignItems: 'center' }}>
                <span className={`badge ${session.status === 'LIVE' ? 'badge--ok' : 'badge--info'}`}>
                  {session.status === 'LIVE' ? 'En direct' : 'Planifié'}
                </span>
                <span className={`badge ${!session.is_public ? 'badge--neutral' : session.requires_auth ? 'badge--warn' : 'badge--accent'}`}>
                  {!session.is_public ? 'Privé' : session.requires_auth ? 'Authentifié' : 'Public'}
                </span>
              </div>
              <h2 className="mt-2">{session.title}</h2>
              {session.description && <p className="mt-1">{session.description}</p>}
              <p className="text-muted mt-2">
                {new Date(session.scheduled_at).toLocaleString('fr-FR')} · {session.duration_minutes} min
                {session.teacher?.name ? ` · ${session.teacher.name}` : ''}
              </p>
              <Link className="btn btn--primary mt-3" to={session.is_public && !session.requires_auth ? `/live/${session.slug}` : `/live/session/${session.id}`}>
                {session.status === 'LIVE' ? 'Rejoindre le direct' : 'Accéder à la salle'}
              </Link>
            </article>
          ))}
        </div>
      )}
    </AppShell>
  )
}

export function LiveRoomPage({ user }: { user: User | null }) {
  const { slug = '', liveSessionId = '' } = useParams<{ slug: string; liveSessionId: string }>()
  const isPrivateRoute = Boolean(liveSessionId)
  const storageKey = `live_ticket_${liveSessionId || slug}`

  const [name, setName] = useState(user?.name ?? '')
  const [email, setEmail] = useState(user?.email ?? '')
  const [ticket, setTicket] = useState(() => window.sessionStorage.getItem(storageKey) ?? '')
  const ticketRef = useRef(ticket)
  useEffect(() => {
    ticketRef.current = ticket
  }, [ticket])
  const [participant, setParticipant] = useState<LiveParticipant | null>(null)
  const [session, setSession] = useState<LiveSession | null>(null)
  const [livekit, setLivekit] = useState<LiveKitConnection | null>(null)
  const livekitRef = useRef(livekit)
  const hostTokenFetchedAtRef = useRef<number>(0)
  useEffect(() => {
    livekitRef.current = livekit
  }, [livekit])
  const [activities, setActivities] = useState<LiveActivity[]>([])
  const [engagement, setEngagement] = useState<LiveEngagement | null>(null)
  const [chatMessages, setChatMessages] = useState<LiveChatMessage[]>([])
  const [answers, setAnswers] = useState<Record<string, string>>({})
  const [submittedActs, setSubmittedActs] = useState<Record<string, boolean>>({})
  const [presentationNote, setPresentationNote] = useState('')
  const [showPresModal, setShowPresModal] = useState(false)
  const [presentationRequested, setPresentationRequested] = useState(false)

  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  const isHost = Boolean(user && session && (user.role === 'admin' || user.id === session.teacher_id))

  const checkParticipantAccess = useCallback(async (currentTicket: string) => {
    if (!currentTicket) return
    try {
      const connection = await apiFetch<LiveKitConnection>('/api/lives/participant/token', {
        method: 'POST',
        body: JSON.stringify({ participant_token: currentTicket }),
      })
      setLivekit((curr) => (curr?.room_name === connection.room_name && curr?.can_present === connection.can_present ? curr : connection))
      setError('')
    } catch (caught) {
      setLivekit(null)
      if (caught instanceof ApiError && caught.code === 'PARTICIPANT_DENIED') {
        setParticipant((curr) => (curr ? { ...curr, status: 'DENIED' } : curr))
        setError('')
      } else if (caught instanceof ApiError && caught.code === 'PARTICIPANT_NOT_ADMITTED') {
        // L'enseignant n'a pas encore admis l'élève : on reste « en attente », sans message d'erreur.
        setError('')
      } else if (caught instanceof ApiError && caught.status === 409) {
        setSession((curr) => (curr ? { ...curr, status: 'ENDED' } : curr))
        setError(caught.message)
      }
    }
  }, [])

  const loadHostRoom = useCallback(async (sessionId: string) => {
    try {
      const [detail, acts, chats, eng] = await Promise.all([
        apiFetch<LiveSession>(`/api/lives/${sessionId}`),
        apiFetch<LiveActivity[]>(`/api/live-sessions/${sessionId}/activities`),
        apiFetch<LiveChatMessage[]>(`/api/lives/${sessionId}/chat`),
        apiFetch<LiveEngagement>(`/api/live-sessions/${sessionId}/engagement`),
      ])
      setSession(detail)
      setActivities(acts)
      setChatMessages(chats)
      setEngagement(eng)
      if (detail.status === 'LIVE') {
        const tokenStale = Date.now() - hostTokenFetchedAtRef.current > 45 * 60_000
        if (!livekitRef.current || livekitRef.current.room_name !== detail.room_name || tokenStale) {
          const lk = await apiFetch<LiveKitConnection>(`/api/lives/${sessionId}/host-token`, { method: 'POST' })
          hostTokenFetchedAtRef.current = Date.now()
          setLivekit((curr) => (curr?.room_name === lk.room_name && !tokenStale ? curr : lk))
        }
      } else {
        hostTokenFetchedAtRef.current = 0
        setLivekit(null)
      }
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : 'Impossible de charger la salle.')
    }
  }, [])

  const loadParticipantRoomData = useCallback(async () => {
    if (!ticket) return
    try {
      const [list, chats] = await Promise.all([
        apiFetch<LiveActivity[]>('/api/lives/participant/activities', {
          method: 'POST',
          body: JSON.stringify({ participant_token: ticket }),
        }),
        apiFetch<LiveChatMessage[]>('/api/lives/participant/chat/list', {
          method: 'POST',
          body: JSON.stringify({ participant_token: ticket }),
        }),
      ])
      setActivities(list)
      setChatMessages(chats)
    } catch {
      // Ignorer si encore en attente d'admission
    }
  }, [ticket])

  // 1. Chargement initial de la session (publique par slug ou privée/authentifiée par id)
  useEffect(() => {
    let alive = true
    const run = async () => {
      if (slug && !isPrivateRoute) {
        try {
          const info = await apiFetch<LiveSession>(`/api/lives/public/${slug}`)
          if (!alive) return
          setSession(info)
          const ownerOrAdmin = Boolean(user && (user.role === 'admin' || user.id === info.teacher_id))
          if (ownerOrAdmin) {
            await loadHostRoom(info.id)
            return
          }
          // Si utilisateur connecté et pas encore de ticket, rejoindre directement selon le mode du live
          if (user && !ticketRef.current && (info.status === 'SCHEDULED' || info.status === 'LIVE')) {
            setBusy(true)
            try {
              const res = await apiFetch<{ participant: LiveParticipant; participant_token: string; session: LiveSession }>(`/api/lives/${info.id}/join`, { method: 'POST' })
              if (!alive) return
              window.sessionStorage.setItem(storageKey, res.participant_token)
              setTicket(res.participant_token)
              setParticipant(res.participant)
              setSession(res.session)
            } catch (caught) {
              if (alive) setError(caught instanceof Error ? caught.message : 'Impossible de rejoindre ce live.')
            } finally {
              if (alive) setBusy(false)
            }
          }
        } catch (caught) {
          if (alive) setError(caught instanceof Error ? caught.message : 'Ce live est introuvable ou inaccessible.')
        }
      } else if (isPrivateRoute && liveSessionId && user) {
        // Essayer d'abord l'accès hôte si formateur/admin
        if (user.role === 'teacher' || user.role === 'admin') {
          try {
            await loadHostRoom(liveSessionId)
            return
          } catch {
            // Pas propriétaire de ce live -> continuer en mode participant
          }
        }
        if (!ticketRef.current) {
          setBusy(true)
          try {
            const res = await apiFetch<{ participant: LiveParticipant; participant_token: string; session: LiveSession }>(`/api/lives/${liveSessionId}/join`, { method: 'POST' })
            if (!alive) return
            window.sessionStorage.setItem(storageKey, res.participant_token)
            setTicket(res.participant_token)
            setParticipant(res.participant)
            setSession(res.session)
          } catch (caught) {
            if (alive) setError(caught instanceof Error ? caught.message : 'Accès refusé à ce live.')
          } finally {
            if (alive) setBusy(false)
          }
        }
      }
    }
    const timer = window.setTimeout(() => { void run() }, 0)
    return () => { alive = false; window.clearTimeout(timer) }
  }, [slug, isPrivateRoute, liveSessionId, user, storageKey, loadHostRoom])

  // 2. Polling temps réel (hôte ou participant)
  useEffect(() => {
    const sessionId = session?.id
    if (isHost && sessionId) {
      const timer = window.setInterval(() => {
        void loadHostRoom(sessionId)
      }, 4500)
      return () => window.clearInterval(timer)
    }
    if (!ticket || participant?.status === 'DENIED' || session?.status === 'ENDED' || session?.status === 'CANCELLED') return
    const initialTimer = window.setTimeout(() => {
      void checkParticipantAccess(ticket)
      void loadParticipantRoomData()
    }, 0)
    const timer = window.setInterval(() => {
      const currentLivekit = livekitRef.current
      if (currentLivekit) void loadParticipantRoomData()
      void checkParticipantAccess(ticket)
    }, 4500)
    return () => {
      window.clearTimeout(initialTimer)
      window.clearInterval(timer)
    }
  }, [isHost, session?.id, session?.status, ticket, participant?.status, checkParticipantAccess, loadParticipantRoomData, loadHostRoom])

  const startAsHost = async () => {
    if (!session) return
    setBusy(true); setError('')
    try {
      const res = await apiFetch<{ session: LiveSession; livekit: LiveKitConnection }>(`/api/lives/${session.id}/start`, { method: 'POST' })
      setSession(res.session)
      setLivekit(res.livekit)
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : 'Impossible de démarrer le live.')
    } finally {
      setBusy(false)
    }
  }

  const endHostLive = async () => {
    if (!session) return
    setBusy(true); setError('')
    try {
      const updated = await apiFetch<LiveSession>(`/api/lives/${session.id}/end`, { method: 'POST' })
      setSession(updated)
      setLivekit(null)
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : 'Impossible de terminer le live.')
    } finally {
      setBusy(false)
    }
  }

  const joinAsGuest = async (event: FormEvent) => {
    event.preventDefault()
    const cleanName = name.trim()
    const cleanEmail = email.trim()
    if (cleanName.length < 2) {
      setError('Saisissez votre nom complet (au moins 2 caractères).')
      return
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
      setError('Saisissez une adresse email valide.')
      return
    }
    setBusy(true); setError('')
    try {
      const result = await apiFetch<{
        participant: LiveParticipant
        participant_token: string
        session: LiveSession
      }>(`/api/lives/public/${slug}/join`, {
        method: 'POST',
        body: JSON.stringify({ name: cleanName, email: cleanEmail }),
      })
      window.sessionStorage.setItem(storageKey, result.participant_token)
      setTicket(result.participant_token)
      setParticipant(result.participant)
      setSession(result.session)
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : 'Impossible de rejoindre ce live.')
    } finally {
      setBusy(false)
    }
  }

  const sendReaction = async (reaction: LiveReactionEmoji) => {
    if (!ticket) return
    setError('')
    try {
      await apiFetch('/api/lives/participant/reactions', {
        method: 'POST',
        body: JSON.stringify({ participant_token: ticket, reaction }),
      })
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : 'Impossible d’envoyer la réaction.')
    }
  }

  const requestPresentation = async (event: FormEvent) => {
    event.preventDefault()
    if (!ticket) return
    setBusy(true); setError('')
    try {
      await apiFetch('/api/lives/participant/presentation-requests', {
        method: 'POST',
        body: JSON.stringify({ participant_token: ticket, note: presentationNote.trim() || undefined }),
      })
      setPresentationNote('')
      setShowPresModal(false)
      setPresentationRequested(true)
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : 'Impossible d’envoyer la demande.')
    } finally {
      setBusy(false)
    }
  }

  const raiseHandForPresentation = async () => {
    if (!ticket) return
    setError('')
    try {
      await apiFetch('/api/lives/participant/presentation-requests', {
        method: 'POST',
        body: JSON.stringify({ participant_token: ticket, note: 'Demande de partage d’écran (main levée)' }),
      })
      setPresentationRequested(true)
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : 'Impossible d’envoyer la demande.')
    }
  }

  const confirmPresence = async (checkId: string) => {
    if (!ticket) return
    setError('')
    try {
      await apiFetch('/api/lives/participant/presence-confirm', {
        method: 'POST',
        body: JSON.stringify({ participant_token: ticket, check_id: checkId }),
      })
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : 'Impossible de confirmer la présence.')
    }
  }

  const admitHostParticipant = async (participantId: string) => {
    if (!session) return
    await apiFetch(`/api/lives/${session.id}/participants/${participantId}/admit`, { method: 'POST' })
    await loadHostRoom(session.id)
  }

  const denyHostParticipant = async (participantId: string) => {
    if (!session) return
    await apiFetch(`/api/lives/${session.id}/participants/${participantId}/deny`, { method: 'POST' })
    await loadHostRoom(session.id)
  }

  const reviewHostPresentation = async (participantId: string, requestId: string, status: 'APPROVED' | 'DENIED') => {
    if (!session) return
    await apiFetch(`/api/lives/${session.id}/participants/${participantId}/presentation-requests/${requestId}`, {
      method: 'POST',
      body: JSON.stringify({ status }),
    })
    await loadHostRoom(session.id)
  }

  const muteHostParticipant = async (participantId: string) => {
    if (!session) return
    await apiFetch(`/api/lives/${session.id}/participants/${participantId}/mute`, { method: 'POST' })
  }

  const kickHostParticipant = async (participantId: string) => {
    if (!session) return
    await apiFetch(`/api/lives/${session.id}/participants/${participantId}/kick`, { method: 'POST' })
    await loadHostRoom(session.id)
  }

  const sendHostPresenceCheck = async (participantId: string) => {
    if (!session) return
    const result = await apiFetch<{ check_id: string; participant_id: string; expires_at: string }>(
      `/api/lives/${session.id}/participants/${participantId}/presence-check`,
      { method: 'POST' },
    )
    await loadHostRoom(session.id)
    return result
  }

  const sendChat = async (message: string) => {
    if (isHost && session) {
      const sent = await apiFetch<LiveChatMessage>(`/api/lives/${session.id}/chat`, {
        method: 'POST',
        body: JSON.stringify({ message }),
      })
      setChatMessages((curr) => [...curr, sent])
      return
    }
    if (!ticket) return
    const sent = await apiFetch<LiveChatMessage>('/api/lives/participant/chat', {
      method: 'POST',
      body: JSON.stringify({ participant_token: ticket, message }),
    })
    setChatMessages((curr) => [...curr, sent])
  }

  const submitAnswer = async (activityId: string, event: FormEvent) => {
    event.preventDefault()
    if (!ticket) return
    const answer = answers[activityId]
    if (!answer?.trim()) {
      setError('Saisissez ou sélectionnez une réponse avant d’envoyer.')
      return
    }
    setError('')
    try {
      await apiFetch(`/api/activities/${activityId}/responses`, {
        method: 'POST',
        body: JSON.stringify({ participant_token: ticket, answer: answer.trim() }),
      })
      setSubmittedActs((curr) => ({ ...curr, [activityId]: true }))
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : 'Impossible d’enregistrer votre réponse.')
    }
  }

  const backTarget = user ? (user.role === 'teacher' ? '/teacher/lives' : user.role === 'admin' ? '/admin/lives' : '/learner/lives') : '/'

  return (
    <>
      <header className="site-header">
        <div className="site-header__inner">
          <Link to="/" className="brand"><BrandMark /><span>Cours En Ligne</span></Link>
          <div className="header-menus">
            <Link to={backTarget} className="btn btn--ghost btn--sm">Retour</Link>
          </div>
        </div>
      </header>
      <main className="page">
        <div className="page-head">
          <div>
            <h1 className="page-head__title">{session?.title ?? 'Salle de cours en direct'}</h1>
            <p className="page-head__meta">Session live interactive</p>
          </div>
          {(ticket || isHost) && (
            <button
              type="button"
              className="btn btn--secondary btn--sm"
              onClick={() => {
                if (isHost && session) void loadHostRoom(session.id)
                else if (ticket) { void checkParticipantAccess(ticket); void loadParticipantRoomData() }
              }}
            >
              Actualiser
            </button>
          )}
        </div>

        {error && <div className="callout callout--bad mb-3" role="alert"><p>{error}</p></div>}

        {session && (session.status === 'ENDED' || session.status === 'CANCELLED') ? (
          <section className="panel live-center-card">
            <span className="badge badge--neutral">Session terminée</span>
            <h2 className="mt-2">Ce live est terminé</h2>
            <p className="mt-1">La séance n’est plus accessible en direct.</p>
            <Link className="btn btn--primary mt-3" to={backTarget}>Retour</Link>
          </section>
        ) : isHost && session && !livekit ? (
          <section className="panel live-center-card">
            <span className="badge badge--info">Accès formateur</span>
            <h2 className="mt-2">Votre live est prêt</h2>
            <p className="mt-1">En tant que formateur de cette séance, vous entrez directement sans demande d’accès.</p>
            <div className="flex gap-2 mt-3">
              <button type="button" className="btn btn--primary" disabled={busy} onClick={() => void startAsHost()}>
                {busy ? 'Ouverture…' : 'Lancer le direct maintenant'}
              </button>
              <Link className="btn btn--secondary" to="/teacher/lives">Ouvrir le studio</Link>
            </div>
          </section>
        ) : !isHost && !ticket ? (
          !session && error ? (
            <section className="panel live-center-card">
              <span className="badge badge--danger">Indisponible</span>
              <h2 className="mt-2">Live introuvable</h2>
              <p className="mt-1">Vérifiez le lien d’invitation ou connectez-vous pour accéder à vos séances.</p>
              <Link className="btn btn--primary mt-3" to={backTarget}>Retour</Link>
            </section>
          ) : isPrivateRoute || session?.requires_auth ? (
            <section className="panel live-center-card">
              <span className={`badge ${isPrivateRoute ? 'badge--neutral' : 'badge--warn'}`}>
                {isPrivateRoute ? 'Accès contrôlé' : 'Authentification requise'}
              </span>
              <h2 className="mt-2">{user ? 'Vérification de votre accès…' : 'Connexion requise'}</h2>
              <p className="mt-1">
                {user
                  ? 'Nous vérifions votre accès à ce live.'
                  : 'Vous devez être connecté à votre compte pour accéder à ce live.'}
              </p>
              {!user && <Link className="btn btn--primary mt-3" to="/login">Se connecter</Link>}
            </section>
          ) : (
            <section className="panel live-center-card">
              <h2>Rejoindre la salle d’attente</h2>
              <p className="mb-3">Saisissez votre nom et votre email pour demander l’accès au direct.</p>
              <form className="form" onSubmit={(event) => void joinAsGuest(event)} noValidate>
                <div className="field">
                  <label className="field__label" htmlFor="guest-name">Nom complet</label>
                  <input className="input" id="guest-name" required minLength={2} placeholder="Ex. Awa Diop" value={name} onChange={(e) => setName(e.target.value)} />
                </div>
                <div className="field">
                  <label className="field__label" htmlFor="guest-email">Adresse email</label>
                  <input className="input" id="guest-email" type="email" required placeholder="awa.diop@exemple.com" value={email} onChange={(e) => setEmail(e.target.value)} />
                </div>
                <button className="btn btn--primary" disabled={busy}>{busy ? 'Connexion…' : 'Demander l’accès'}</button>
              </form>
            </section>
          )
        ) : !livekit ? (
          <section className="panel live-center-card">
            {session?.status === 'ENDED' || session?.status === 'CANCELLED' ? (
              <>
                <span className="badge badge--neutral">{session.status === 'CANCELLED' ? 'Annulé' : 'Terminé'}</span>
                <h2 className="mt-2">{session.status === 'CANCELLED' ? 'Ce live a été annulé' : 'Ce live est terminé'}</h2>
                <p className="mt-1">
                  La séance n’est plus active. Vous pouvez revenir à la liste de vos cours.
                </p>
                <Link className="btn btn--primary mt-3" to={backTarget}>Retour</Link>
              </>
            ) : participant?.status === 'DENIED' ? (
              <>
                <span className="badge badge--danger">Accès refusé</span>
                <h2 className="mt-2">Votre demande d’accès a été refusée</h2>
                <p className="mt-1">
                  Le formateur n’a pas autorisé votre entrée dans ce live.
                </p>
              </>
            ) : participant?.status === 'ADMITTED' ? (
              <>
                <span className="badge badge--info">Accès validé</span>
                <h2 className="mt-2">En attente du démarrage</h2>
                <p className="mt-1">
                  Bonjour <strong>{participant?.name || name}</strong>, le direct n’a pas encore démarré, vous serez connecté automatiquement.
                </p>
              </>
            ) : (
              <>
                <span className="badge badge--info">Salle d’attente</span>
                <h2 className="mt-2">En attente d’admission</h2>
                <p className="mt-1">
                  Bonjour <strong>{participant?.name || name}</strong>,{' '}
                  {session?.status === 'LIVE'
                    ? 'le direct a démarré : le formateur va bientôt valider votre accès.'
                    : 'le formateur doit d’abord démarrer le direct, puis valider votre accès.'}{' '}
                  Vous entrerez automatiquement dès votre admission — cette page vérifie votre accès en continu.
                </p>
              </>
            )}
          </section>
        ) : (
          <>
            <div className="mb-3">
              <LiveKitStage
                connection={livekit}
                sessionTitle={session?.title}
                canPresent={isHost || Boolean(livekit.can_present)}
                chatMessages={chatMessages}
                onSendChat={sendChat}
                onRefreshChat={() => {
                  if (isHost && session) void loadHostRoom(session.id)
                  else void loadParticipantRoomData()
                }}
                onSendReaction={isHost ? undefined : sendReaction}
                onRequestPresentation={isHost ? undefined : raiseHandForPresentation}
                presentationRequested={!isHost && presentationRequested && !livekit.can_present}
                onConfirmPresence={isHost ? undefined : confirmPresence}
                waitingParticipants={isHost ? (engagement?.participants ?? []).filter((p) => p.status === 'WAITING').map((p) => ({ id: p.id, name: p.name })) : undefined}
                onAdmitParticipant={isHost ? (participantId) => void admitHostParticipant(participantId) : undefined}
                onDenyParticipant={isHost ? (participantId) => void denyHostParticipant(participantId) : undefined}
                pendingPresentations={isHost ? (engagement?.pending_presentation_requests ?? []) : undefined}
                onReviewPresentation={isHost ? (participantId, requestId, status) => void reviewHostPresentation(participantId, requestId, status) : undefined}
                onMuteParticipant={isHost ? muteHostParticipant : undefined}
                onKickParticipant={isHost ? kickHostParticipant : undefined}
                onPresenceCheck={isHost ? sendHostPresenceCheck : undefined}
                attendance={isHost ? engagement?.attendance : undefined}
                onEndLive={isHost ? endHostLive : undefined}
                endingLive={busy}
                onLeave={isHost ? undefined : () => {
                  window.sessionStorage.removeItem(storageKey)
                  setTicket('')
                  setLivekit(null)
                }}
                activitiesCount={activities.length}
                activitiesPanel={(
                  activities.length === 0 ? (
                    <p className="meet-drawer__empty">Aucun QCM ou activité ouverte pour le moment.</p>
                  ) : (
                    activities.map((act) => (
                      <form key={act.id} className="meet-drawer-card" onSubmit={(event) => void submitAnswer(act.id, event)} noValidate>
                        <div className="flex gap-2" style={{ justifyContent: 'space-between', alignItems: 'center' }}>
                          <h4>{act.title}</h4>
                          {submittedActs[act.id] && <span className="badge badge--ok">Répondu</span>}
                        </div>
                        <p>{act.prompt}</p>
                        {!isHost && (act.options?.length ? (
                          <div className="live-options-editor mb-2">
                            {act.options.map((opt) => (
                              <label key={opt.id} className="checkbox">
                                <input
                                  type="radio"
                                  name={`drawer-act-${act.id}`}
                                  value={opt.id}
                                  checked={answers[act.id] === opt.id}
                                  onChange={() => setAnswers((curr) => ({ ...curr, [act.id]: opt.id }))}
                                />
                                <span>{opt.label}</span>
                              </label>
                            ))}
                          </div>
                        ) : (
                          <div className="field mb-2">
                            <input
                              className="input"
                              placeholder="Votre réponse…"
                              value={answers[act.id] ?? ''}
                              onChange={(e) => setAnswers((curr) => ({ ...curr, [act.id]: e.target.value }))}
                            />
                          </div>
                        ))}
                        {!isHost && <button className="btn btn--primary btn--sm btn--full">Envoyer ma réponse</button>}
                      </form>
                    ))
                  )
                )}
              />
            </div>

            <div className="live-room-layout">
              <div className="live-console-col">
                <section className="panel">
                  <div className="panel__head">
                    <div>
                      <h2>Activités en direct</h2>
                      <p>{isHost ? 'Activités ouvertes dans votre salle.' : 'Répondez aux quiz, sondages et questions lancés par le formateur.'}</p>
                    </div>
                    <span className="data-panel__count">{activities.length}</span>
                  </div>
                  {activities.length === 0 ? (
                    <p className="empty-state">Aucune activité ouverte pour le moment.</p>
                  ) : (
                    <div className="form-stack">
                      {activities.map((act) => (
                        <form key={act.id} className="panel" onSubmit={(event) => void submitAnswer(act.id, event)} noValidate>
                          <div className="panel__head">
                            <h3>{act.title}</h3>
                            {submittedActs[act.id] && <span className="badge badge--ok">Répondu</span>}
                          </div>
                          <p className="mb-2">{act.prompt}</p>
                          {!isHost && (act.options?.length ? (
                            <div className="live-options-editor mb-2">
                              {act.options.map((opt) => (
                                <label key={opt.id} className="checkbox">
                                  <input
                                    type="radio"
                                    name={`act-${act.id}`}
                                    value={opt.id}
                                    checked={answers[act.id] === opt.id}
                                    onChange={() => setAnswers((curr) => ({ ...curr, [act.id]: opt.id }))}
                                  />
                                  <span>{opt.label}</span>
                                </label>
                              ))}
                            </div>
                          ) : (
                            <div className="field mb-2">
                              <input
                                className="input"
                                placeholder="Votre réponse…"
                                value={answers[act.id] ?? ''}
                                onChange={(e) => setAnswers((curr) => ({ ...curr, [act.id]: e.target.value }))}
                              />
                            </div>
                          ))}
                          {!isHost && <button className="btn btn--primary btn--sm">Envoyer ma réponse</button>}
                        </form>
                      ))}
                    </div>
                  )}
                </section>
              </div>

              <div className="live-sidebar-col">
                <LiveChatPanel messages={chatMessages} onSend={sendChat} />

                {!isHost && (
                  <section className="panel">
                    <h2>Prise de parole & partage</h2>
                    <p className="mt-1">
                      {livekit.can_present
                        ? 'Votre autorisation de présentation est active. Utilisez « Partager l’écran » dans la barre vidéo.'
                        : 'Envoyez une demande au formateur pour partager votre écran.'}
                    </p>
                    {!livekit.can_present && (
                      <button
                        type="button"
                        className="btn btn--secondary mt-2"
                        disabled={presentationRequested}
                        onClick={() => setShowPresModal(true)}
                      >
                        {presentationRequested ? 'Demande en attente…' : 'Demander à présenter'}
                      </button>
                    )}
                  </section>
                )}
              </div>
            </div>

            <Modal
              open={showPresModal}
              onClose={() => setShowPresModal(false)}
              title="Demander à présenter"
              subtitle="Le formateur recevra votre demande pour activer le partage d’écran."
              size="sm"
            >
              <form className="form" onSubmit={(event) => void requestPresentation(event)} noValidate>
                <div className="field">
                  <label className="field__label" htmlFor="pres-note">Message <span className="text-muted">(facultatif)</span></label>
                  <input className="input" id="pres-note" maxLength={500} placeholder="Ex. Je souhaite partager mon écran" value={presentationNote} onChange={(e) => setPresentationNote(e.target.value)} />
                </div>
                <div className="modal__actions">
                  <button type="button" className="btn btn--ghost" onClick={() => setShowPresModal(false)}>Annuler</button>
                  <button className="btn btn--primary" disabled={busy}>{busy ? 'Envoi…' : 'Envoyer la demande'}</button>
                </div>
              </form>
            </Modal>
          </>
        )}
      </main>
    </>
  )
}
