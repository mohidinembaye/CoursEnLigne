import { useEffect, useState } from 'react'
import { BrowserRouter } from 'react-router-dom'
import { AppRoutes } from './routes/routes'
import { ROLE_HOMES } from './services/api'
import { loginSession, logoutSession, restoreSession } from './services/session'
import type { User } from './types'

export default function App() {
  const [user, setUser] = useState<User | null>(null)
  const [isLoading, setIsLoading] = useState(true)

  useEffect(() => {
    let cancelled = false
    restoreSession()
      .then((currentUser) => {
        if (!cancelled) setUser(currentUser)
      })
      .finally(() => {
        if (!cancelled) setIsLoading(false)
      })

    return () => {
      cancelled = true
    }
  }, [])

  const handleLogin = async (email: string, password: string) => {
    const currentUser = await loginSession(email, password)
    setUser(currentUser)
    return { destination: ROLE_HOMES[currentUser.role] }
  }

  const handleLogout = async () => {
    setUser(null)
    await logoutSession()
  }

  return (
    <BrowserRouter>
      <AppRoutes
        user={user}
        isLoading={isLoading}
        onLogin={handleLogin}
        onLogout={handleLogout}
      />
    </BrowserRouter>
  )
}
