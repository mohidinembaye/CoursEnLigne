import { useEffect, useRef, useState, type FormEvent } from 'react'
import type { LiveChatMessage } from '../types'

interface LiveChatPanelProps {
  messages: LiveChatMessage[]
  onSend: (message: string) => Promise<void>
  disabled?: boolean
  roleLabel?: 'teacher' | 'participant'
}

export function LiveChatPanel({ messages, onSend, disabled = false }: LiveChatPanelProps) {
  const [draft, setDraft] = useState('')
  const [sending, setSending] = useState(false)
  const listRef = useRef<HTMLDivElement | null>(null)

  useEffect(() => {
    const el = listRef.current
    if (el) el.scrollTop = el.scrollHeight
  }, [messages.length])

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault()
    const clean = draft.trim()
    if (!clean || sending || disabled) return
    setSending(true)
    try {
      await onSend(clean)
      setDraft('')
    } finally {
      setSending(false)
    }
  }

  return (
    <section className="panel live-chat-panel" aria-label="Chat en direct">
      <div className="panel__head">
        <div>
          <h2>Chat de la classe</h2>
          <p>Échangez en direct avec les participants et le formateur.</p>
        </div>
        <span className="data-panel__count">{messages.length}</span>
      </div>

      <div ref={listRef} className="live-chat-messages">
        {messages.length === 0 ? (
          <div className="live-chat-empty">
            <strong>Aucun message pour le moment</strong>
            <span>Posez une question ou lancez la discussion ci-dessous.</span>
          </div>
        ) : (
          messages.map((msg) => (
            <article key={msg.id} className={`live-chat-msg${msg.sender_role === 'teacher' ? ' is-teacher' : ''}`}>
              <div className="live-chat-msg__head">
                <div className="flex gap-2" style={{ alignItems: 'center' }}>
                  <strong>{msg.sender_name}</strong>
                  {msg.sender_role === 'teacher' && <span className="badge badge--accent badge--plain">Formateur</span>}
                </div>
                <small>{new Date(msg.occurred_at).toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' })}</small>
              </div>
              <p>{msg.message}</p>
            </article>
          ))
        )}
      </div>

      <form className="live-chat-form" onSubmit={(event) => void handleSubmit(event)}>
        <input
          className="input"
          placeholder={disabled ? 'Chat fermé' : 'Écrire un message au formateur ou à la classe…'}
          maxLength={1000}
          disabled={disabled || sending}
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
        />
        <button className="btn btn--primary" disabled={disabled || sending || !draft.trim()}>
          {sending ? 'Envoi…' : 'Envoyer'}
        </button>
      </form>
    </section>
  )
}
