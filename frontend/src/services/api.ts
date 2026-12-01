import type { UserRole } from '../types'
import { refreshSession, sessionStore } from './session'

const API_BASE = import.meta.env.VITE_API_URL ?? ''

export const ROLE_HOMES: Record<UserRole, string> = {
  learner: '/learner/courses',
  teacher: '/teacher/courses',
  admin: '/admin/users',
}

export class ApiError extends Error {
  readonly status: number
  readonly code: string

  constructor(status: number, code: string, message: string) {
    super(message)
    this.name = 'ApiError'
    this.status = status
    this.code = code
  }
}

export async function apiRequestFull<T, M = undefined>(
  path: string, 
  options: RequestInit = {},
  allowRefresh = true,
): Promise<{ data: T; meta?: M }> {
  const headers = new Headers(options.headers)
  const session = sessionStore.read()
  if (session?.accessToken) headers.set('Authorization', `Bearer ${session.accessToken}`)
  if (!headers.has('Content-Type') && !(options.body instanceof FormData)) {
    headers.set('Content-Type', 'application/json')
  }

  let response: Response
  try {
    response = await fetch(`${API_BASE}${path}`, { ...options, headers })
  } catch {
    throw new ApiError(
      0,
      'NETWORK_ERROR',
      'Le service est momentanément indisponible. Réessayez dans quelques instants.',
    )
  }

  if (response.status === 401 && allowRefresh && !path.endsWith('/auth/login') && !path.endsWith('/auth/refresh')) {
    if (await refreshSession()) return apiRequestFull<T, M>(path, options, false)
  }

  const json = await response.json().catch(() => null)
  if (!response.ok || !json?.success) {
    const fieldErrors = json?.error?.details?.fieldErrors as Record<string, string[] | undefined> | undefined
    const firstFieldError = fieldErrors
      ? Object.values(fieldErrors).flat().find((item): item is string => typeof item === 'string' && item.trim().length > 0)
      : undefined
    throw new ApiError(
      response.status,
      json?.error?.code ?? 'API_ERROR',
      firstFieldError ?? json?.error?.message ?? 'Une erreur est survenue lors de la requête.',
    )
  }

  return {
    data: (json.data !== undefined ? json.data : json) as T,
    meta: json.meta as M | undefined,
  }
}

export async function apiFetch<T>(
  path: string,
  options: RequestInit = {},
  allowRefresh = true,
): Promise<T> {
  const response = await apiRequestFull<T>(path, options, allowRefresh)
  return response.data
}
