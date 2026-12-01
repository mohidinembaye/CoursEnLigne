import type { ReactNode } from 'react'
import { Navigate } from 'react-router-dom'
import type { User } from '../types'

interface ProtectedRouteProps {
  user: User | null
  isLoading: boolean
  children: (user: User) => ReactNode
}

export function ProtectedRoute({ user, isLoading, children }: ProtectedRouteProps) {
  if (isLoading) {
    return (
      <main className="auth-shell">
        <section className="auth-card">
          <div className="auth-card__head">
            <h1>Chargement…</h1>
            <p>Vérification de votre session en cours.</p>
          </div>
        </section>
      </main>
    )
  }

  if (!user) return <Navigate to="/login" replace />

  return <>{children(user)}</>
}
