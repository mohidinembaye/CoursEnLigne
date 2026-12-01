import type { LoginResponse, User } from '../types'

const API_BASE = import.meta.env.VITE_API_URL ?? ''
const SESSION_KEY = 'cours-en-ligne-session'
const VALID_ROLES = new Set(['learner', 'teacher', 'admin'])

export interface StoredSession {
  user: User
  accessToken: string
  refreshToken: string
}

interface ApiEnvelope<T> {
  success?: boolean
  data?: T
  error?: { message?: string }
}

interface RefreshedTokens {
  access_token: string
  refresh_token: string
}

class SessionRequestError extends Error {
  readonly status: number

  constructor(status: number, message: string) {
    super(message)
    this.name = 'SessionRequestError'
    this.status = status
  }
}

export const sessionStore = {
  read(): StoredSession | null {
    try {
      const raw = sessionStorage.getItem(SESSION_KEY) ?? localStorage.getItem(SESSION_KEY)
      if (!raw) return null
      const parsed = JSON.parse(raw) as StoredSession
      if (!parsed?.user || !VALID_ROLES.has(parsed.user.role) || !parsed.accessToken) return null
      return parsed
    } catch {
      return null
    }
  },
  save(session: StoredSession): void {
    const serialized = JSON.stringify(session)
    sessionStorage.setItem(SESSION_KEY, serialized)
    localStorage.setItem(SESSION_KEY, serialized)
  },
  clear(): void {
    sessionStorage.removeItem(SESSION_KEY)
    localStorage.removeItem(SESSION_KEY)
  },
}

async function requestData<T>(
  path: string,
  options: RequestInit = {},
  accessToken?: string,
): Promise<T> {
  const headers = new Headers(options.headers)
  if (!headers.has('Content-Type') && !(options.body instanceof FormData)) {
    headers.set('Content-Type', 'application/json')
  }
  if (accessToken) headers.set('Authorization', `Bearer ${accessToken}`)

  let response: Response
  try {
    response = await fetch(`${API_BASE}${path}`, { ...options, headers })
  } catch {
    throw new SessionRequestError(0, 'Le service est momentanément indisponible.')
  }

  const json = (await response.json().catch(() => null)) as ApiEnvelope<T> | null
  if (!response.ok || !json?.success) {
    throw new SessionRequestError(
      response.status,
      json?.error?.message ?? 'Une erreur est survenue lors de la session.',
    )
  }
  return json.data as T
}

let refreshPromise: Promise<boolean> | null = null

export function refreshSession(): Promise<boolean> {
  if (refreshPromise) return refreshPromise

  refreshPromise = (async () => {
    try {
      const current = sessionStore.read()
      if (!current?.refreshToken) {
        sessionStore.clear()
        return false
      }

      const tokens = await requestData<RefreshedTokens>(
        '/api/auth/refresh',
        {
          method: 'POST',
          body: JSON.stringify({ refresh_token: current.refreshToken }),
        },
      )

      sessionStore.save({
        user: current.user,
        accessToken: tokens.access_token,
        refreshToken: tokens.refresh_token,
      })
      return true
    } catch {
      sessionStore.clear()
      return false
    } finally {
      refreshPromise = null
    }
  })()

  return refreshPromise
}

export async function loginSession(email: string, password: string): Promise<User> {
  const result = await requestData<LoginResponse>('/api/auth/login', {
    method: 'POST',
    body: JSON.stringify({ email, password }),
  })

  sessionStore.save({
    user: result.user,
    accessToken: result.access_token,
    refreshToken: result.refresh_token,
  })
  return result.user
}

export async function restoreSession(): Promise<User | null> {
  const current = sessionStore.read()
  if (!current) return null

  try {
    const user = await requestData<User>('/api/auth/me', {}, current.accessToken)
    sessionStore.save({ ...current, user })
    return user
  } catch (error) {
    if (!(error instanceof SessionRequestError) || error.status !== 401) {
      if (error instanceof SessionRequestError && error.status === 0) return null
      sessionStore.clear()
      return null
    }

    if (!(await refreshSession())) return null
    const refreshed = sessionStore.read()
    if (!refreshed) return null

    try {
      const user = await requestData<User>('/api/auth/me', {}, refreshed.accessToken)
      sessionStore.save({ ...refreshed, user })
      return user
    } catch {
      sessionStore.clear()
      return null
    }
  }
}

export async function logoutSession(): Promise<void> {
  const current = sessionStore.read()
  sessionStore.clear()
  if (!current?.refreshToken) return

  try {
    await requestData('/api/auth/logout', {
      method: 'POST',
      body: JSON.stringify({ refresh_token: current.refreshToken }),
    })
  } catch {
  }
}
