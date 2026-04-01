import axios, {
  type AxiosInstance,
  type AxiosError,
  type InternalAxiosRequestConfig,
} from 'axios'
import type { Admin, AdminPermissions, AdminRole } from '../types/admin'
import { EMPTY_PERMISSIONS } from '../utils/adminPermissions'

const BASE = import.meta.env.VITE_API_BASE_URL ?? 'https://api.nursevarsity.com'

/* ── token helpers ── */
export function getToken(): string | null {
  return localStorage.getItem('adminToken')
}
export function getRefreshToken(): string | null {
  return localStorage.getItem('adminRefreshToken')
}
export function setTokens(token: string, refreshToken: string) {
  localStorage.setItem('adminToken', token)
  localStorage.setItem('adminRefreshToken', refreshToken)
}
export function clearTokens() {
  localStorage.removeItem('adminToken')
  localStorage.removeItem('adminRefreshToken')
  localStorage.removeItem('adminUser')
}

/* The backend stores `adminId`; frontend Admin type uses `id`. */
function mapAdmin(raw: Record<string, unknown>): Admin {
  const base = raw as unknown as Admin
  const perms = raw.permissions as Partial<AdminPermissions> | undefined
  return {
    ...base,
    id: (raw.adminId as string) ?? (raw.id as string),
    permissions: { ...EMPTY_PERMISSIONS, ...perms },
  }
}

/* Extract a human-readable message from an axios error */
function errorMessage(err: unknown): string {
  const axErr = err as AxiosError<{ message?: string }>
  return (
    axErr.response?.data?.message ??
    axErr.message ??
    'Something went wrong. Please try again.'
  )
}

/* ─────────────────────────────────────────
   Unauthenticated client
   Used for /login, /refresh — no token, no redirect logic
───────────────────────────────────────── */
const publicClient: AxiosInstance = axios.create({
  baseURL: BASE,
  headers: { 'Content-Type': 'application/json' },
})

/* ─────────────────────────────────────────
   Shared access-token refresh (all admin API clients)
   One in-flight refresh; concurrent 401s wait then retry with new token from localStorage.
───────────────────────────────────────── */

let isRefreshing = false
/** Wait for refresh: `null` = success (retry); Error = refresh failed */
type RefreshWaiter = (err: Error | null) => void
let refreshWaiters: RefreshWaiter[] = []

function subscribeRefresh(cb: RefreshWaiter) {
  refreshWaiters.push(cb)
}

function resolveRefreshWaiters() {
  refreshWaiters.forEach((cb) => cb(null))
  refreshWaiters = []
}

function rejectRefreshWaiters(err: Error) {
  refreshWaiters.forEach((cb) => cb(err))
  refreshWaiters = []
}

async function refreshAccessToken(): Promise<void> {
  const refreshToken = getRefreshToken()
  if (!refreshToken) throw new Error('No refresh token')
  const { data } = await publicClient.post<{ token: string }>('/admins/refresh', {
    refreshToken,
  })
  localStorage.setItem('adminToken', data.token)
}

function shouldSkipAuthRefresh(config: InternalAxiosRequestConfig | undefined): boolean {
  if (!config?.url) return false
  const path = `${config.baseURL ?? ''}${config.url}`
  return path.includes('/admins/login') || path.includes('/admins/refresh')
}

function createUnauthorizedRetryHandler(client: AxiosInstance) {
  return async (error: AxiosError) => {
    const original = error.config as InternalAxiosRequestConfig & { _retry?: boolean }

    if (
      error.response?.status !== 401 ||
      !original ||
      original._retry ||
      shouldSkipAuthRefresh(original)
    ) {
      return Promise.reject(error)
    }

    original._retry = true

    if (!isRefreshing) {
      isRefreshing = true
      try {
        await refreshAccessToken()
        resolveRefreshWaiters()
      } catch {
        rejectRefreshWaiters(new Error('Session expired'))
        clearTokens()
        window.dispatchEvent(new CustomEvent('auth:expired'))
        return Promise.reject(error)
      } finally {
        isRefreshing = false
      }
      return client.request(original)
    }

    return new Promise((resolve, reject) => {
      subscribeRefresh((refreshErr) => {
        if (refreshErr) {
          reject(refreshErr)
          return
        }
        client.request(original).then(resolve).catch(reject)
      })
    })
  }
}

/**
 * Use on every axios instance that calls the backend with the admin JWT
 * (so expired access tokens trigger one shared refresh, then retries).
 */
export function attachAdminAuthInterceptors(client: AxiosInstance): void {
  client.interceptors.request.use((config) => {
    const token = getToken()
    if (token) {
      config.headers = config.headers ?? {}
      ;(config.headers as Record<string, string>)['Authorization'] = `Bearer ${token}`
    }
    return config
  })
  client.interceptors.response.use((res) => res, createUnauthorizedRetryHandler(client))
}

/** Convenience for feature API modules (users, stories, dailyDose, …). */
export function createAuthenticatedApiClient(baseURL: string): AxiosInstance {
  const c = axios.create({ baseURL })
  attachAdminAuthInterceptors(c)
  return c
}

/* ─────────────────────────────────────────
   Authenticated client (/admins/*)
───────────────────────────────────────── */
const authClient: AxiosInstance = axios.create({
  baseURL: BASE,
  headers: { 'Content-Type': 'application/json' },
})
attachAdminAuthInterceptors(authClient)

/* ─────────────────────────────────────────
   Types
───────────────────────────────────────── */
export interface LoginResponse {
  token: string
  refreshToken: string
  admin: Admin
}

export interface CreateAdminPayload {
  name: string
  email: string
  password: string
  phone?: string
  location?: string
  role?: AdminRole
  customRoleName?: string
  permissions?: AdminPermissions
}

/* ─────────────────────────────────────────
   Auth (public — no token needed)
───────────────────────────────────────── */
export async function loginAdmin(email: string, password: string): Promise<LoginResponse> {
  try {
    const { data } = await publicClient.post<{
      token: string
      refreshToken: string
      admin: Record<string, unknown>
    }>('/admins/login', { email, password })
    return { token: data.token, refreshToken: data.refreshToken, admin: mapAdmin(data.admin) }
  } catch (err) {
    throw new Error(errorMessage(err))
  }
}

/** Public: request password reset email (always succeeds with generic message if no account). */
export async function requestAdminPasswordResetEmail(email: string): Promise<string> {
  try {
    const { data } = await publicClient.post<{ message: string }>('/admins/forgot-password', {
      email: email.trim(),
    })
    return data.message
  } catch (err) {
    throw new Error(errorMessage(err))
  }
}

/** Public: complete reset with token from email. */
export async function resetAdminPasswordWithToken(
  email: string,
  token: string,
  newPassword: string,
): Promise<string> {
  try {
    const { data } = await publicClient.post<{ message: string }>('/admins/reset-password', {
      email: email.trim(),
      token: token.trim(),
      newPassword,
    })
    return data.message
  } catch (err) {
    throw new Error(errorMessage(err))
  }
}

/** Logged-in: send reset link to session email (Account Settings). */
export async function requestPasswordResetForLoggedInAdmin(): Promise<string> {
  try {
    const { data } = await authClient.post<{ message: string }>(
      '/admins/me/request-password-reset',
    )
    return data.message
  } catch (err) {
    throw new Error(errorMessage(err))
  }
}

export async function logoutAdmin(): Promise<void> {
  try {
    await authClient.post('/admins/logout')
  } finally {
    clearTokens()
  }
}

/* ─────────────────────────────────────────
   Profile
───────────────────────────────────────── */
export async function getMe(): Promise<Admin> {
  try {
    const { data } = await authClient.get<{ admin: Record<string, unknown> }>('/admins/me')
    return mapAdmin(data.admin)
  } catch (err) {
    throw new Error(errorMessage(err))
  }
}

/* ─────────────────────────────────────────
   CRUD
───────────────────────────────────────── */
export async function fetchAdmins(): Promise<Admin[]> {
  try {
    const { data } = await authClient.get<{ admins: Record<string, unknown>[] }>('/admins')
    return (data.admins ?? []).map(mapAdmin)
  } catch (err) {
    throw new Error(errorMessage(err))
  }
}

export async function fetchAdmin(id: string): Promise<Admin> {
  try {
    const { data } = await authClient.get<{ admin: Record<string, unknown> }>(`/admins/${id}`)
    return mapAdmin(data.admin)
  } catch (err) {
    throw new Error(errorMessage(err))
  }
}

export async function createAdmin(payload: CreateAdminPayload): Promise<Admin> {
  try {
    const { data } = await authClient.post<{ admin: Record<string, unknown> }>(
      '/admins/create',
      payload
    )
    return mapAdmin(data.admin)
  } catch (err) {
    throw new Error(errorMessage(err))
  }
}

export async function updateAdmin(
  id: string,
  payload: Partial<
    Pick<Admin, 'name' | 'phone' | 'location' | 'role' | 'customRoleName' | 'avatar' | 'permissions'>
  >
): Promise<Admin> {
  try {
    const { data } = await authClient.put<{ admin: Record<string, unknown> }>(
      `/admins/${id}`,
      payload
    )
    return mapAdmin(data.admin)
  } catch (err) {
    throw new Error(errorMessage(err))
  }
}

export async function suspendAdmin(id: string): Promise<Admin> {
  try {
    const { data } = await authClient.put<{ admin: Record<string, unknown> }>(
      `/admins/${id}/suspend`
    )
    return mapAdmin(data.admin)
  } catch (err) {
    throw new Error(errorMessage(err))
  }
}

export async function reactivateAdmin(id: string): Promise<Admin> {
  try {
    const { data } = await authClient.put<{ admin: Record<string, unknown> }>(
      `/admins/${id}/reactivate`
    )
    return mapAdmin(data.admin)
  } catch (err) {
    throw new Error(errorMessage(err))
  }
}

export async function deleteAdmin(id: string): Promise<void> {
  try {
    await authClient.delete(`/admins/${id}`)
  } catch (err) {
    throw new Error(errorMessage(err))
  }
}

export async function changePassword(
  id: string,
  currentPassword: string,
  newPassword: string
): Promise<void> {
  try {
    await authClient.put(`/admins/${id}/password`, { currentPassword, newPassword })
  } catch (err) {
    throw new Error(errorMessage(err))
  }
}

export async function sendCredentials(id: string, plainPassword?: string): Promise<string> {
  try {
    const { data } = await authClient.post<{ message: string }>(
      `/admins/${id}/send-credentials`,
      { plainPassword }
    )
    return data.message
  } catch (err) {
    throw new Error(errorMessage(err))
  }
}

export async function uploadAvatar(id: string, file: File): Promise<string> {
  try {
    const form = new FormData()
    form.append('avatar', file)
    const { data } = await authClient.post<{ avatarUrl: string }>(
      `/admins/${id}/avatar`,
      form,
      { headers: { 'Content-Type': 'multipart/form-data' } }
    )
    return data.avatarUrl
  } catch (err) {
    throw new Error(errorMessage(err))
  }
}

export interface NotificationPrefs {
  dailyActivities: boolean
  weeklyActivities: boolean
  signIn: boolean
  newPost: boolean
  newComments: boolean
}

export async function saveNotifications(
  id: string,
  notifications: NotificationPrefs
): Promise<void> {
  try {
    await authClient.put(`/admins/${id}`, { notifications })
  } catch (err) {
    throw new Error(errorMessage(err))
  }
}
