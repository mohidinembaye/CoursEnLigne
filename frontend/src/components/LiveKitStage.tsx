import { useEffect, useRef, useState, type FormEvent, type MouseEvent, type ReactNode } from 'react'
import { createPortal } from 'react-dom'
import {
  ConnectionState,
  Room,
  RoomEvent,
  Track,
  type Participant,
  type TrackPublication,
} from 'livekit-client'
import type { LiveChatMessage, LiveEngagement, LiveKitConnection, LivePresentationRequest, LiveReactionEmoji } from '../types'

interface LiveKitStageProps {
  connection: LiveKitConnection
  sessionTitle?: string
  canPresent?: boolean
  defaultExpanded?: boolean
  chatMessages?: LiveChatMessage[]
  onSendChat?: (message: string) => Promise<void>
  onRefreshChat?: () => void
  onLeave?: () => void
  onEndLive?: () => Promise<void> | void
  endingLive?: boolean
  onSendReaction?: (emoji: LiveReactionEmoji) => Promise<void> | void
  onRequestPresentation?: () => Promise<void> | void
  presentationRequested?: boolean
  pendingPresentations?: LivePresentationRequest[]
  onReviewPresentation?: (participantId: string, requestId: string, status: 'APPROVED' | 'DENIED') => void
  onMuteParticipant?: (participantId: string) => Promise<void> | void
  onKickParticipant?: (participantId: string) => Promise<void> | void
  onPresenceCheck?: (participantId: string) => Promise<{ check_id: string; expires_at: string } | void>
  onConfirmPresence?: (checkId: string) => Promise<void>
  attendance?: LiveEngagement['attendance']
  activitiesPanel?: ReactNode
  activitiesCount?: number
  waitingParticipants?: Array<{ id: string; name: string }>
  onAdmitParticipant?: (participantId: string) => void
  onDenyParticipant?: (participantId: string) => void
}

interface ParticipantTileData {
  identity: string
  name: string
  isLocal: boolean
  isSpeaking: boolean
  micEnabled: boolean
  camEnabled: boolean
  videoTrack: Track | null
  screenTrack: Track | null
}

interface ChatMessage {
  id: string
  sender: string
  text: string
  ts: string
  isSelf: boolean
}

interface FloatingReaction {
  id: string
  emoji: string
  left: number
  top?: number
}

const QUICK_REACTIONS: LiveReactionEmoji[] = ['👏', '❤️', '🔥', '👍', '😂', '❓', '👋']
const AVATAR_COLORS = ['#1A73E8', '#E37400', '#1E8E3E', '#9334E6', '#D93025', '#00897B', '#C2185B', '#3949AB']

function avatarColor(name: string): string {
  let hash = 0
  for (let i = 0; i < name.length; i += 1) {
    hash = (hash * 31 + name.charCodeAt(i)) | 0
  }
  return AVATAR_COLORS[Math.abs(hash) % AVATAR_COLORS.length]
}

function VideoElement({ track, muted = false, className = '' }: { track: Track; muted?: boolean; className?: string }) {
  const ref = useRef<HTMLVideoElement | null>(null)
  useEffect(() => {
    const el = ref.current
    if (!el) return
    track.attach(el)
    return () => {
      track.detach(el)
    }
  }, [track])
  return <video ref={ref} autoPlay playsInline muted={muted} className={className} />
}

function AudioElement({ track }: { track: Track }) {
  const ref = useRef<HTMLAudioElement | null>(null)
  useEffect(() => {
    const el = ref.current
    if (!el) return
    track.attach(el)
    return () => {
      track.detach(el)
    }
  }, [track])
  return <audio ref={ref} autoPlay />
}

function extractTiles(room: Room): { tiles: ParticipantTileData[]; audioTracks: Array<{ id: string; track: Track }> } {
  const all: Participant[] = [room.localParticipant, ...Array.from(room.remoteParticipants.values())]
  const audioTracks: Array<{ id: string; track: Track }> = []

  const tiles: ParticipantTileData[] = all.map((p) => {
    const camPub = p.getTrackPublication(Track.Source.Camera)
    const micPub = p.getTrackPublication(Track.Source.Microphone)
    const screenPub = p.getTrackPublication(Track.Source.ScreenShare)

    if (!p.isLocal) {
      p.audioTrackPublications.forEach((pub: TrackPublication) => {
        if (pub.track && pub.isSubscribed) {
          audioTracks.push({ id: `${p.identity}-${pub.trackSid}`, track: pub.track })
        }
      })
    }

    return {
      identity: p.identity,
      name: p.name || (p.isLocal ? 'Vous' : 'Participant'),
      isLocal: p.isLocal,
      isSpeaking: p.isSpeaking,
      micEnabled: Boolean(micPub && !micPub.isMuted),
      camEnabled: Boolean(camPub && !camPub.isMuted && camPub.track),
      videoTrack: camPub && !camPub.isMuted ? (camPub.track ?? null) : null,
      screenTrack: screenPub && !screenPub.isMuted ? (screenPub.track ?? null) : null,
    }
  })

  // Garder les autres participants en premier et le flux local en dernier (comme Google Meet)
  tiles.sort((a, b) => (a.isLocal === b.isLocal ? 0 : a.isLocal ? 1 : -1))
  return { tiles, audioTracks }
}

function playPresenceChime() {
  try {
    const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext
    if (!AudioCtx) return
    const ctx = new AudioCtx()
    if (ctx.state === 'suspended') void ctx.resume().catch(() => undefined)
    const playTone = (freq: number, startOffset: number, duration: number) => {
      const osc = ctx.createOscillator()
      const gain = ctx.createGain()
      osc.type = 'sine'
      osc.frequency.setValueAtTime(freq, ctx.currentTime + startOffset)
      gain.gain.setValueAtTime(0.001, ctx.currentTime + startOffset)
      gain.gain.exponentialRampToValueAtTime(0.28, ctx.currentTime + startOffset + 0.03)
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + startOffset + duration)
      osc.connect(gain)
      gain.connect(ctx.destination)
      osc.start(ctx.currentTime + startOffset)
      osc.stop(ctx.currentTime + startOffset + duration)
    }
    playTone(880, 0, 0.25)
    playTone(1174.66, 0.22, 0.35)
    window.setTimeout(() => { void ctx.close() }, 1000)
  } catch {
    // Ignorer si l'audio est bloqué par le navigateur
  }
}

export function LiveKitStage({
  connection,
  sessionTitle,
  canPresent = false,
  defaultExpanded = true,
  chatMessages,
  onSendChat,
  onRefreshChat,
  onLeave,
  onEndLive,
  endingLive = false,
  onSendReaction,
  onRequestPresentation,
  presentationRequested = false,
  pendingPresentations = [],
  onReviewPresentation,
  onMuteParticipant,
  onKickParticipant,
  onPresenceCheck,
  onConfirmPresence,
  attendance = [],
  activitiesPanel,
  activitiesCount = 0,
  waitingParticipants = [],
  onAdmitParticipant,
  onDenyParticipant,
}: LiveKitStageProps) {
  const roomRef = useRef<Room | null>(null)
  const [connState, setConnState] = useState<ConnectionState>(ConnectionState.Connecting)
  const [tiles, setTiles] = useState<ParticipantTileData[]>([])
  const [audioTracks, setAudioTracks] = useState<Array<{ id: string; track: Track }>>([])
  const [micOn, setMicOn] = useState(false)
  const [camOn, setCamOn] = useState(false)
  const [screenOn, setScreenOn] = useState(false)
  const [expanded, setExpanded] = useState(defaultExpanded)
  const [pinnedId, setPinnedId] = useState<string | null>(null)
  const [sidePanel, setSidePanel] = useState<'chat' | 'people' | 'activities' | null>(null)
  const [reactionsOpen, setReactionsOpen] = useState(false)
  const [localMessages, setLocalMessages] = useState<ChatMessage[]>([])
  const [chatDraft, setChatDraft] = useState('')
  const [sendingChat, setSendingChat] = useState(false)
  const [floating, setFloating] = useState<FloatingReaction[]>([])
  const [mediaError, setMediaError] = useState('')
  const [presencePrompt, setPresencePrompt] = useState<{ checkId: string; expiresAt: number } | null>(null)
  const [presenceSecondsLeft, setPresenceSecondsLeft] = useState(60)
  const [confirmingPresence, setConfirmingPresence] = useState(false)
  const [clock, setClock] = useState(() => new Date().toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' }))

  useEffect(() => {
    if (!presencePrompt) return
    const updateCountdown = () => {
      const remaining = Math.max(0, Math.ceil((presencePrompt.expiresAt - Date.now()) / 1000))
      setPresenceSecondsLeft(remaining)
      if (remaining <= 0) {
        setPresencePrompt(null)
        setMediaError('Délai écoulé (1 min) : vous avez été marqué comme pas présent.')
      }
    }
    const init = window.setTimeout(updateCountdown, 0)
    const timer = window.setInterval(updateCountdown, 1000)
    const chimeTimer = window.setInterval(() => {
      playPresenceChime()
    }, 2500)
    return () => {
      window.clearTimeout(init)
      window.clearInterval(timer)
      window.clearInterval(chimeTimer)
    }
  }, [presencePrompt])

  useEffect(() => {
    const timer = window.setInterval(() => {
      setClock(new Date().toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' }))
    }, 30_000)
    return () => window.clearInterval(timer)
  }, [])

  useEffect(() => {
    if (!expanded) return
    const prev = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setExpanded(false)
    }
    document.addEventListener('keydown', onKey)
    return () => {
      document.body.style.overflow = prev
      document.removeEventListener('keydown', onKey)
    }
  }, [expanded])

  const lastReactionApiRef = useRef(0)

  const pushFloating = (emoji: string, coords?: { left: number; top: number }) => {
    const id = `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`
    const left = coords ? coords.left : 12 + Math.floor(Math.random() * 76)
    const top = coords?.top
    setFloating((curr) => [...curr.slice(-23), { id, emoji, left, top }])
    window.setTimeout(() => {
      setFloating((curr) => curr.filter((item) => item.id !== id))
    }, 2200)
  }

  const onRefreshChatRef = useRef(onRefreshChat)
  useEffect(() => {
    onRefreshChatRef.current = onRefreshChat
  }, [onRefreshChat])

  useEffect(() => {
    let cancelled = false
    const room = new Room({ adaptiveStream: true, dynacast: true })
    roomRef.current = room

    const sync = () => {
      const next = extractTiles(room)
      setTiles(next.tiles)
      setAudioTracks(next.audioTracks)
      setMicOn(room.localParticipant.isMicrophoneEnabled)
      setCamOn(room.localParticipant.isCameraEnabled)
      setScreenOn(room.localParticipant.isScreenShareEnabled)
    }

    const onData = (payload: Uint8Array, participant?: Participant) => {
      try {
        const parsed = JSON.parse(new TextDecoder().decode(payload)) as {
          kind?: string
          text?: string
          emoji?: string
          target_identity?: string
          check_id?: string
          expires_at?: string
        }
        if (parsed.kind === 'chat_sync') {
          onRefreshChatRef.current?.()
        } else if (parsed.kind === 'chat' && parsed.text) {
          setLocalMessages((curr) => [
            ...curr.slice(-49),
            {
              id: `${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
              sender: participant?.name || 'Participant',
              text: parsed.text!,
              ts: new Date().toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' }),
              isSelf: false,
            },
          ])
        } else if (parsed.kind === 'reaction' && parsed.emoji) {
          pushFloating(parsed.emoji)
        } else if (parsed.kind === 'force_mute' && parsed.target_identity === room.localParticipant.identity) {
          void room.localParticipant.setMicrophoneEnabled(false)
          setMicOn(false)
          setMediaError('Le formateur a coupé votre microphone.')
        } else if (
          parsed.kind === 'presence_check' &&
          parsed.target_identity === room.localParticipant.identity &&
          parsed.check_id &&
          parsed.expires_at
        ) {
          playPresenceChime()
          setMediaError('')
          setPresencePrompt({ checkId: parsed.check_id, expiresAt: new Date(parsed.expires_at).getTime() })
        }
      } catch {
        // Ignorer les paquets non JSON
      }
    }

    room
      .on(RoomEvent.ConnectionStateChanged, (state) => { setConnState(state); sync() })
      .on(RoomEvent.ParticipantConnected, sync)
      .on(RoomEvent.ParticipantDisconnected, sync)
      .on(RoomEvent.TrackSubscribed, sync)
      .on(RoomEvent.TrackUnsubscribed, sync)
      .on(RoomEvent.TrackMuted, sync)
      .on(RoomEvent.TrackUnmuted, sync)
      .on(RoomEvent.LocalTrackPublished, sync)
      .on(RoomEvent.LocalTrackUnpublished, sync)
      .on(RoomEvent.ActiveSpeakersChanged, sync)
      .on(RoomEvent.DataReceived, onData)

    room.connect(connection.url, connection.token)
      .then(() => {
        if (cancelled) return
        setMediaError('')
        sync()
      })
      .catch((caught: unknown) => {
        if (cancelled) return
        const raw = caught instanceof Error ? caught.message : ''
        if (raw.toLowerCase().includes('client initiated disconnect')) return
        setMediaError('Connexion à la salle vidéo impossible. Vérifiez votre réseau et réessayez.')
      })

    return () => {
      cancelled = true
      void room.disconnect()
      roomRef.current = null
    }
  }, [connection.url, connection.token])

  const toggleMic = async () => {
    const room = roomRef.current
    if (!room) return
    setMediaError('')
    try {
      await room.localParticipant.setMicrophoneEnabled(!micOn)
      setMicOn(!micOn)
    } catch {
      setMediaError('Accès au microphone refusé ou périphérique indisponible.')
    }
  }

  const toggleCam = async () => {
    const room = roomRef.current
    if (!room) return
    setMediaError('')
    try {
      await room.localParticipant.setCameraEnabled(!camOn)
      setCamOn(!camOn)
    } catch {
      setMediaError('Accès à la caméra refusé ou périphérique indisponible.')
    }
  }

  const toggleScreen = async () => {
    const room = roomRef.current
    if (!room) return
    setMediaError('')
    try {
      await room.localParticipant.setScreenShareEnabled(!screenOn)
      setScreenOn(!screenOn)
    } catch {
      setMediaError('Partage d’écran annulé ou non autorisé dans cette salle.')
    }
  }

  const sendChat = async (event: FormEvent) => {
    event.preventDefault()
    const room = roomRef.current
    const text = chatDraft.trim()
    if (!text || sendingChat) return
    setSendingChat(true)
    try {
      if (onSendChat) {
        await onSendChat(text)
        if (room && connState === ConnectionState.Connected) {
          const encoded = new TextEncoder().encode(JSON.stringify({ kind: 'chat_sync' }))
          await room.localParticipant.publishData(encoded, { reliable: true }).catch(() => undefined)
        }
      } else if (room) {
        const encoded = new TextEncoder().encode(JSON.stringify({ kind: 'chat', text }))
        await room.localParticipant.publishData(encoded, { reliable: true })
        setLocalMessages((curr) => [
          ...curr.slice(-49),
          {
            id: `${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
            sender: room.localParticipant.name || 'Vous',
            text,
            ts: new Date().toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' }),
            isSelf: true,
          },
        ])
      }
      setChatDraft('')
    } catch {
      setMediaError('Votre message n’a pas pu être envoyé.')
    } finally {
      setSendingChat(false)
    }
  }

  const triggerReaction = async (emoji: LiveReactionEmoji, coords?: { left: number; top: number }) => {
    pushFloating(emoji, coords)
    setReactionsOpen(false)
    const room = roomRef.current
    if (room && connState === ConnectionState.Connected) {
      try {
        const encoded = new TextEncoder().encode(JSON.stringify({ kind: 'reaction', emoji }))
        await room.localParticipant.publishData(encoded, { reliable: false })
      } catch {
        // Ignorer si la room n'est pas encore prête
      }
    }
    const now = Date.now()
    if (onSendReaction && now - lastReactionApiRef.current >= 800) {
      lastReactionApiRef.current = now
      await onSendReaction(emoji)
    }
  }

  const handleCanvasTap = (event: MouseEvent<HTMLDivElement>) => {
    const target = event.target as HTMLElement | null
    if (target?.closest('button, a, input, textarea, select')) return
    const rect = event.currentTarget.getBoundingClientRect()
    if (!rect.width || !rect.height) return
    const left = Math.max(6, Math.min(94, ((event.clientX - rect.left) / rect.width) * 100))
    const top = Math.max(10, Math.min(88, ((event.clientY - rect.top) / rect.height) * 100))
    void triggerReaction('❤️', { left, top })
  }

  const screenTile = tiles.find((t) => t.screenTrack)
  const pinnedTile = tiles.find((t) => t.identity === pinnedId)
  const gridTiles = pinnedTile ? tiles.filter((t) => t.identity !== pinnedTile.identity) : tiles

  const displayedMessages: ChatMessage[] = chatMessages
    ? chatMessages.map((m) => ({
        id: m.id,
        sender: m.sender_role === 'teacher' ? `${m.sender_name} · Formateur` : m.sender_name,
        text: m.message,
        ts: new Date(m.occurred_at).toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' }),
        isSelf: false,
      }))
    : localMessages

  const renderTile = (tile: ParticipantTileData, compact = false) => {
    const initial = (tile.name.trim()[0] ?? 'P').toLocaleUpperCase('fr')
    const isPinned = pinnedId === tile.identity
    return (
      <div
        key={tile.identity}
        className={`meet-tile${tile.isSpeaking ? ' is-speaking' : ''}${compact ? ' is-compact' : ''}`}
      >
        <div className="meet-tile__top">
          <button
            type="button"
            className={`meet-tile__pin${isPinned ? ' is-pinned' : ''}`}
            title={isPinned ? 'Détacher' : 'Épingler'}
            onClick={() => setPinnedId(isPinned ? null : tile.identity)}
          >
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <path d="M12 17v5M9 10.8a3 3 0 0 1 6 0v3.2l2 2H7l2-2v-3.2Z" />
            </svg>
          </button>
          <span className={`meet-tile__mic${tile.micEnabled ? ' is-on' : ''}`} aria-label={tile.micEnabled ? 'Micro actif' : 'Micro coupé'}>
            {tile.micEnabled ? (
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
                <path d="M4 12v0M8 8v8M12 5v14M16 8v8M20 12v0" />
              </svg>
            ) : (
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <line x1="2" y1="2" x2="22" y2="22" />
                <path d="M18.9 13.2A7 7 0 0 0 19 12v-1M5 11v1a7 7 0 0 0 10.6 6M9 5a3 3 0 0 1 6 0v5" />
              </svg>
            )}
          </span>
        </div>

        {tile.videoTrack ? (
          <VideoElement track={tile.videoTrack} muted={tile.isLocal} className="meet-tile__video" />
        ) : (
          <div className="meet-tile__avatar" style={{ backgroundColor: avatarColor(tile.name) }} aria-hidden="true">
            {initial}
          </div>
        )}

        <div className="meet-tile__label">
          <span>{tile.isLocal ? 'Vous' : tile.name}</span>
        </div>
      </div>
    )
  }

  const handleMuteRemote = async (identity: string) => {
    const room = roomRef.current
    if (room && connState === ConnectionState.Connected) {
      try {
        const encoded = new TextEncoder().encode(JSON.stringify({ kind: 'force_mute', target_identity: identity }))
        await room.localParticipant.publishData(encoded, { reliable: true })
      } catch {
        // Ignorer
      }
    }
    if (onMuteParticipant) {
      await onMuteParticipant(identity)
    }
  }

  const handlePresenceCheckRemote = async (identity: string) => {
    if (!onPresenceCheck) return
    const result = await onPresenceCheck(identity)
    const room = roomRef.current
    if (result && room && connState === ConnectionState.Connected) {
      try {
        const encoded = new TextEncoder().encode(JSON.stringify({
          kind: 'presence_check',
          target_identity: identity,
          check_id: result.check_id,
          expires_at: result.expires_at,
        }))
        await room.localParticipant.publishData(encoded, { reliable: true })
      } catch {
        // Ignorer
      }
    }
  }

  const stageNode = (
    <section className={`meet-stage${expanded ? ' is-expanded' : ''}`} aria-label="Salle vidéo en direct">
      {mediaError && <div className="callout callout--bad meet-error" role="alert"><p>{mediaError}</p></div>}

      {presencePrompt && (
        <div className="meet-presence-banner" role="alertdialog" aria-label="Contrôle de présence">
          <div className="meet-presence-banner__text">
            <strong>Tu es là ?</strong>
            <small>Confirmez votre présence avant {presenceSecondsLeft} s, sinon vous serez marqué pas présent.</small>
          </div>
          <button
            type="button"
            className="btn btn--primary btn--sm"
            disabled={confirmingPresence}
            onClick={() => {
              if (!onConfirmPresence) return
              setConfirmingPresence(true)
              void onConfirmPresence(presencePrompt.checkId)
                .then(() => { setPresencePrompt(null) })
                .finally(() => { setConfirmingPresence(false) })
            }}
          >
            {confirmingPresence ? 'Confirmation…' : 'Oui, je suis là'}
          </button>
        </div>
      )}

      <div className={`meet-workspace${sidePanel ? ' has-drawer' : ''}`}>
        <div className="meet-canvas" onClick={handleCanvasTap} title="Cliquez sur l’écran pour envoyer un ❤️">
          {floating.length > 0 && (
            <div className="livekit-floating-layer" aria-hidden="true">
              {floating.map((item) => (
                <span
                  key={item.id}
                  className="livekit-floating-emoji"
                  style={item.top !== undefined ? { left: `${item.left}%`, top: `${item.top}%`, bottom: 'auto' } : { left: `${item.left}%` }}
                >
                  {item.emoji}
                </span>
              ))}
            </div>
          )}

          {screenTile?.screenTrack ? (
            <div className="meet-spotlight-layout">
              <div className="meet-spotlight-main">
                <VideoElement track={screenTile.screenTrack} muted={screenTile.isLocal} className="meet-spotlight-video" />
                <span className="meet-tile__label">Partage d’écran · {screenTile.name}</span>
              </div>
              <div className="meet-spotlight-strip">
                {tiles.map((t) => renderTile(t, true))}
              </div>
            </div>
          ) : pinnedTile ? (
            <div className="meet-spotlight-layout">
              <div className="meet-spotlight-main">
                {renderTile(pinnedTile)}
              </div>
              {gridTiles.length > 0 && (
                <div className="meet-spotlight-strip">
                  {gridTiles.map((t) => renderTile(t, true))}
                </div>
              )}
            </div>
          ) : (
            <div className={`meet-grid meet-grid--${Math.min(Math.max(tiles.length, 1), 6)}`}>
              {tiles.map((t) => renderTile(t))}
            </div>
          )}
        </div>

        {sidePanel && (
          <aside
            className="meet-drawer"
            aria-label={
              sidePanel === 'chat'
                ? 'Messages de la salle'
                : sidePanel === 'activities'
                  ? 'QCM et activités'
                  : 'Participants'
            }
          >
            <div className="meet-drawer__head">
              <strong>
                {sidePanel === 'chat'
                  ? 'Messages de l’appel'
                  : sidePanel === 'activities'
                    ? `QCM & Activités (${activitiesCount})`
                    : `Participants (${tiles.length})`}
              </strong>
              <button type="button" className="meet-drawer__close" aria-label="Fermer le panneau" onClick={() => setSidePanel(null)}>×</button>
            </div>

            {sidePanel === 'activities' ? (
              <div className="meet-drawer__activities">{activitiesPanel}</div>
            ) : sidePanel === 'people' ? (
              <div className="meet-drawer__activities">
                {waitingParticipants.length > 0 && (
                  <div className="meet-drawer-card">
                    <h4>Demandes d’accès ({waitingParticipants.length})</h4>
                    <div className="form-stack mt-2" style={{ padding: 0, border: 0, boxShadow: 'none', gap: 8 }}>
                      {waitingParticipants.map((wp) => (
                        <div key={wp.id} className="flex gap-2" style={{ justifyContent: 'space-between', alignItems: 'center' }}>
                          <span style={{ fontSize: 13, fontWeight: 600 }}>{wp.name}</span>
                          <div className="flex gap-2">
                            {onAdmitParticipant && (
                              <button type="button" className="btn btn--primary btn--sm" onClick={() => onAdmitParticipant(wp.id)}>
                                Admettre
                              </button>
                            )}
                            {onDenyParticipant && (
                              <button type="button" className="btn btn--danger btn--sm" onClick={() => onDenyParticipant(wp.id)}>
                                Refuser
                              </button>
                            )}
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {pendingPresentations.length > 0 && (
                  <div className="meet-drawer-card">
                    <h4>Demandes de partage d’écran ({pendingPresentations.length})</h4>
                    <div className="form-stack mt-2" style={{ padding: 0, border: 0, boxShadow: 'none', gap: 8 }}>
                      {pendingPresentations.map((req) => (
                        <div key={req.id} className="flex gap-2" style={{ justifyContent: 'space-between', alignItems: 'center' }}>
                          <span style={{ fontSize: 13, fontWeight: 600 }}>{req.participant?.name ?? 'Participant'}</span>
                          {onReviewPresentation && (
                            <div className="flex gap-2">
                              <button type="button" className="btn btn--primary btn--sm" onClick={() => onReviewPresentation(req.participant_id, req.id, 'APPROVED')}>
                                Approuver
                              </button>
                              <button type="button" className="btn btn--danger btn--sm" onClick={() => onReviewPresentation(req.participant_id, req.id, 'DENIED')}>
                                Refuser
                              </button>
                            </div>
                          )}
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                <ul className="meet-people-list" style={{ padding: 0 }}>
                  {tiles.map((t) => (
                    <li key={t.identity} className="meet-person-row">
                      <div className="meet-person-row__top">
                        <span className="meet-people-avatar" style={{ backgroundColor: avatarColor(t.name) }}>{(t.name[0] ?? 'P').toLocaleUpperCase('fr')}</span>
                        <span>{t.name}{t.isLocal ? ' (Vous)' : ''}</span>
                        <small>{t.micEnabled ? 'Micro actif' : 'Muet'}</small>
                      </div>
                      {!t.isLocal && !t.identity.startsWith('host:') && (onMuteParticipant || onPresenceCheck || onKickParticipant) && (
                        <div className="meet-person-row__actions">
                          {onMuteParticipant && t.micEnabled && (
                            <button type="button" className="btn btn--secondary btn--sm" onClick={() => void handleMuteRemote(t.identity)}>
                              Couper micro
                            </button>
                          )}
                          {onPresenceCheck && (
                            <button type="button" className="btn btn--secondary btn--sm" onClick={() => void handlePresenceCheckRemote(t.identity)}>
                              Tu es là ?
                            </button>
                          )}
                          {onKickParticipant && (
                            <button
                              type="button"
                              className="btn btn--danger btn--sm"
                              onClick={() => void onKickParticipant(t.identity)}
                            >
                              Sortir
                            </button>
                          )}
                        </div>
                      )}
                    </li>
                  ))}
                </ul>

                {attendance.length > 0 && (
                  <div className="meet-drawer-card">
                    <h4>Liste de présence ({attendance.length})</h4>
                    <div className="form-stack mt-2" style={{ padding: 0, border: 0, boxShadow: 'none', gap: 6 }}>
                      {attendance.map((entry) => (
                        <div key={entry.participant_id ?? entry.user_id ?? entry.name} className="flex gap-2" style={{ justifyContent: 'space-between', alignItems: 'center' }}>
                          <span style={{ fontSize: 12, fontWeight: 600 }}>{entry.name}</span>
                          <span className={`badge ${
                            entry.presence_status === 'PRESENT'
                              ? 'badge--ok'
                              : entry.presence_status === 'ABSENT'
                                ? 'badge--danger'
                                : entry.presence_status === 'PENDING'
                                  ? 'badge--warn'
                                  : 'badge--neutral'
                          }`}>
                            {entry.presence_status === 'PRESENT'
                              ? 'Présent'
                              : entry.presence_status === 'ABSENT'
                                ? 'Pas présent'
                                : entry.presence_status === 'PENDING'
                                  ? 'En attente…'
                                  : 'Non connecté'}
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            ) : (
              <>
                <div className="meet-drawer__messages">
                  {displayedMessages.length === 0 ? (
                    <p className="meet-drawer__empty">Les messages envoyés pendant l’appel apparaîtront ici.</p>
                  ) : (
                    displayedMessages.map((m) => (
                      <div key={m.id} className={`meet-chat-msg${m.isSelf ? ' is-self' : ''}`}>
                        <div className="meet-chat-msg__meta"><strong>{m.sender}</strong><span>{m.ts}</span></div>
                        <p>{m.text}</p>
                      </div>
                    ))
                  )}
                </div>
                <form className="meet-drawer__form" onSubmit={(event) => void sendChat(event)}>
                  <input className="input" placeholder="Envoyer un message…" disabled={sendingChat} value={chatDraft} onChange={(e) => setChatDraft(e.target.value)} />
                  <button className="btn btn--primary btn--sm" disabled={sendingChat || !chatDraft.trim()}>Envoyer</button>
                </form>
              </>
            )}
          </aside>
        )}
      </div>

      {/* Barre de contrôle Google Meet en bas */}
      <footer className="meet-bar">
        <div className="meet-bar__left">
          <span>{clock}</span>
          <span className="meet-bar__sep" aria-hidden="true">|</span>
          <span className="meet-bar__room">{sessionTitle || connection.room_name}</span>
          {connState !== ConnectionState.Connected && <span className="meet-bar__status">Connexion…</span>}
        </div>

        <div className="meet-bar__center">
          <button
            type="button"
            className={`meet-ctrl${!micOn ? ' is-off' : ''}`}
            title={micOn ? 'Couper le micro' : 'Activer le micro'}
            aria-label={micOn ? 'Couper le micro' : 'Activer le micro'}
            onClick={() => void toggleMic()}
          >
            {micOn ? (
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><rect x="9" y="2" width="6" height="11" rx="3" /><path d="M5 10v2a7 7 0 0 0 14 0v-2M12 19v3" /></svg>
            ) : (
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><line x1="2" y1="2" x2="22" y2="22" /><path d="M18.9 13.2A7 7 0 0 0 19 12v-2M5 10v2a7 7 0 0 0 10.6 6M9 5a3 3 0 0 1 6 0v5M12 19v3" /></svg>
            )}
          </button>

          <button
            type="button"
            className={`meet-ctrl${!camOn ? ' is-off' : ''}`}
            title={camOn ? 'Couper la caméra' : 'Activer la caméra'}
            aria-label={camOn ? 'Couper la caméra' : 'Activer la caméra'}
            onClick={() => void toggleCam()}
          >
            {camOn ? (
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><rect x="2" y="6" width="14" height="12" rx="2" /><path d="m16 10 6-3v10l-6-3" /></svg>
            ) : (
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><line x1="2" y1="2" x2="22" y2="22" /><path d="M16 16v2a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h2m4 0h4a2 2 0 0 1 2 2v2l6-3v10l-3.5-1.8" /></svg>
            )}
          </button>

          {canPresent ? (
            <button
              type="button"
              className={`meet-ctrl${screenOn ? ' is-active' : ''}`}
              title={screenOn ? 'Arrêter le partage' : 'Partager l’écran'}
              aria-label={screenOn ? 'Arrêter le partage' : 'Partager l’écran'}
              onClick={() => void toggleScreen()}
            >
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><rect x="2" y="3" width="20" height="14" rx="2" /><path d="m12 13 0-6m-3 3 3-3 3 3M8 21h8" /></svg>
            </button>
          ) : onRequestPresentation ? (
            <button
              type="button"
              className={`meet-ctrl${presentationRequested ? ' is-active' : ''}`}
              disabled={presentationRequested}
              title={presentationRequested ? 'Main levée — en attente d’approbation' : 'Lever la main pour partager l’écran'}
              aria-label="Lever la main pour partager l’écran"
              onClick={() => void onRequestPresentation()}
            >
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <path d="M18 11V6a2 2 0 0 0-4 0v4" />
                <path d="M14 10V4a2 2 0 0 0-4 0v6" />
                <path d="M10 10.5V6a2 2 0 0 0-4 0v8" />
                <path d="M18 8a2 2 0 1 1 4 0v6a8 8 0 0 1-8 8h-2c-2.8 0-4.5-.9-5.9-2.5L3.3 16a2 2 0 0 1 2.8-2.8L8 15" />
              </svg>
            </button>
          ) : null}

          <div className="meet-react-wrap">
            {reactionsOpen && (
              <div className="meet-react-popover" role="menu">
                {QUICK_REACTIONS.map((emoji) => (
                  <button key={emoji} type="button" onClick={() => void triggerReaction(emoji)}>{emoji}</button>
                ))}
              </div>
            )}
            <button
              type="button"
              className={`meet-ctrl${reactionsOpen ? ' is-active' : ''}`}
              title="Envoyer une réaction"
              aria-label="Envoyer une réaction"
              onClick={() => setReactionsOpen((v) => !v)}
            >
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="12" r="10" /><path d="M8 14s1.5 2 4 2 4-2 4-2M9 9h.01M15 9h.01" /></svg>
            </button>
          </div>

          <button
            type="button"
            className={`meet-ctrl${expanded ? ' is-active' : ''}`}
            title={expanded ? 'Réduire la fenêtre' : 'Agrandir la fenêtre'}
            aria-label={expanded ? 'Réduire la fenêtre' : 'Agrandir la fenêtre'}
            onClick={() => setExpanded((v) => !v)}
          >
            {expanded ? (
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M8 3v3a2 2 0 0 1-2 2H3m18 0h-3a2 2 0 0 1-2-2V3m0 18v-3a2 2 0 0 1 2-2h3M3 16h3a2 2 0 0 1 2 2v3" /></svg>
            ) : (
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M15 3h6v6M9 21H3v-6M21 3l-7 7M3 21l7-7" /></svg>
            )}
          </button>

          {onEndLive && (
            <button
              type="button"
              className="meet-ctrl meet-ctrl--hangup"
              disabled={endingLive}
              title="Arrêter le live"
              aria-label="Arrêter le live"
              onClick={() => { void roomRef.current?.disconnect(); void onEndLive() }}
            >
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <path d="M10.68 13.31a16 16 0 0 0 3.41 2.6l1.27-1.27a2 2 0 0 1 2.11-.45c1.12.4 2.3.64 3.53.72a2 2 0 0 1 1.72 2v3a2 2 0 0 1-2.18 2A19.8 19.8 0 0 1 2 4.18 2 2 0 0 1 4 2h3a2 2 0 0 1 2 1.72c.08 1.23.32 2.41.72 3.53a2 2 0 0 1-.45 2.11l-1.27 1.27a16 16 0 0 0 2.68 2.68Z" />
              </svg>
            </button>
          )}

          {onLeave && (
            <button
              type="button"
              className="meet-ctrl meet-ctrl--hangup"
              title="Quitter l’appel"
              aria-label="Quitter l’appel"
              onClick={() => { void roomRef.current?.disconnect(); onLeave() }}
            >
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round"><path d="M10.68 13.31a16 16 0 0 0 3.41 2.6l1.27-1.27a2 2 0 0 1 2.11-.45c1.12.4 2.3.64 3.53.72a2 2 0 0 1 1.72 2v3a2 2 0 0 1-2.18 2A19.8 19.8 0 0 1 2 4.18 2 2 0 0 1 4 2h3a2 2 0 0 1 2 1.72c.08 1.23.32 2.41.72 3.53a2 2 0 0 1-.45 2.11l-1.27 1.27a16 16 0 0 0 2.68 2.68Z" /></svg>
            </button>
          )}
        </div>

        <div className="meet-bar__right">
          {activitiesPanel && (
            <button
              type="button"
              className={`meet-icon-btn${sidePanel === 'activities' ? ' is-active' : ''}`}
              title="QCM & Activités"
              aria-label="QCM et activités"
              onClick={() => setSidePanel((p) => (p === 'activities' ? null : 'activities'))}
            >
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <rect x="8" y="2" width="8" height="4" rx="1" />
                <path d="M16 4h2a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h2" />
                <path d="m9 14 2 2 4-4" />
              </svg>
              {activitiesCount > 0 && <span className="meet-icon-badge">{activitiesCount}</span>}
            </button>
          )}

          <button
            type="button"
            className={`meet-icon-btn${sidePanel === 'people' ? ' is-active' : ''}`}
            title="Participants"
            aria-label="Participants"
            onClick={() => setSidePanel((p) => (p === 'people' ? null : 'people'))}
          >
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2" /><circle cx="9" cy="7" r="4" /><path d="M22 21v-2a4 4 0 0 0-3-3.87M16 3.13a4 4 0 0 1 0 7.75" /></svg>
            <span className="meet-icon-badge">{tiles.length + waitingParticipants.length + pendingPresentations.length}</span>
          </button>

          <button
            type="button"
            className={`meet-icon-btn${sidePanel === 'chat' ? ' is-active' : ''}`}
            title="Chat"
            aria-label="Chat"
            onClick={() => setSidePanel((p) => (p === 'chat' ? null : 'chat'))}
          >
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z" /></svg>
            {displayedMessages.length > 0 && <span className="meet-icon-badge">{displayedMessages.length}</span>}
          </button>
        </div>
      </footer>

      {audioTracks.map((a) => <AudioElement key={a.id} track={a.track} />)}
    </section>
  )

  return expanded ? createPortal(stageNode, document.body) : stageNode
}
