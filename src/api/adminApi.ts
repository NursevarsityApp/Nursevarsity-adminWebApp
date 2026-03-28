import axios, { type AxiosInstance, type AxiosError } from 'axios'
import type { Admin, AdminPermissions, AdminRole } from '../types/admin'

const BASE = import.meta.env.VITE_API_BASE_URL ?? 'http://localhost:3000'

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
  return {
    ...(raw as unknown as Admin),
    id: (raw.adminId as string) ?? (raw.id as string),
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
   Authenticated client
   Attaches Bearer token; handles 401 with
   token-refresh + auth:expired event (no page reload).
───────────────────────────────────────── */
const authClient: AxiosInstance = axios.create({
  baseURL: BASE,
  headers: { 'Content-Type': 'application/json' },
})

/* Request interceptor — inject current token */
authClient.interceptors.request.use((config) => {
  const token = getToken()
  if (token) config.headers['Authorization'] = `Bearer ${token}`
  return config
})

/* Response interceptor — handle 401 */
let isRefreshing = false
let refreshQueue: Array<(token: string) => void> = []

authClient.interceptors.response.use(
  (res) => res,
  async (error: AxiosError) => {
    const original = error.config as typeof error.config & { _retry?: boolean }

    if (error.response?.status === 401 && !original._retry) {
      original._retry = true

      if (isRefreshing) {
        /* Wait for the in-flight refresh to finish */
        return new Promise((resolve, reject) => {
          refreshQueue.push((newToken) => {
            original.headers!['Authorization'] = `Bearer ${newToken}`
            resolve(authClient(original))
          })
          refreshQueue.push(() => reject(error))
        })
      }

      isRefreshing = true
      try {
        const refreshToken = getRefreshToken()
        if (!refreshToken) throw new Error('No refresh token')

        const { data } = await publicClient.post<{ token: string }>('/admins/refresh', {
          refreshToken,
        })
        const newToken = data.token
        localStorage.setItem('adminToken', newToken)

        /* Retry all queued requests */
        refreshQueue.forEach((cb) => cb(newToken))
        refreshQueue = []

        original.headers!['Authorization'] = `Bearer ${newToken}`
        return authClient(original)
      } catch {
        /* Refresh failed — notify the app without a hard reload */
        refreshQueue = []
        clearTokens()
        window.dispatchEvent(new CustomEvent('auth:expired'))
        return Promise.reject(error)
      } finally {
        isRefreshing = false
      }
    }

    return Promise.reject(error)
  }
)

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
