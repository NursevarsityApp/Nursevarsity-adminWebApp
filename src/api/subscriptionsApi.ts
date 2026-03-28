import axios from 'axios'
import { getToken } from './adminApi'

const BASE = import.meta.env.VITE_API_BASE_URL ?? 'http://localhost:3000'

const client = axios.create({ baseURL: `${BASE}/subscriptionHistory` })

client.interceptors.request.use((config) => {
  const token = getToken()
  if (token) config.headers.Authorization = `Bearer ${token}`
  return config
})

// ── Types ────────────────────────────────────────────────────────────────

export interface ApiSubscriber {
  userId: string
  historyId: string
  planType: string
  planPeriod: string
  planAmount: number
  startDate: string
  endDate: string
  action: string
  createdAt: string
  timezone: string
  paymentIntent: string | null
  customerId: string | null
  SK: string
  PK: string
  // optional user metadata (if caller stored it)
  userName?: string
  userEmail?: string
  userAvatar?: string
}

export interface ApiStats {
  all: { total: number; newToday: number }
  Basic: { total: number; newToday: number }
  Enhanced: { total: number; newToday: number }
  Comprehensive: { total: number; newToday: number }
}

export interface SubscribersResponse {
  success: boolean
  items: ApiSubscriber[]
  total: number
  page: number
  totalPages: number
}

// ── Helpers ──────────────────────────────────────────────────────────────

function errorMessage(err: unknown): string {
  if (axios.isAxiosError(err)) {
    return err.response?.data?.error ?? err.response?.data?.message ?? err.message
  }
  return (err as Error).message ?? 'Unknown error'
}

// ── API functions ─────────────────────────────────────────────────────────

export async function fetchStats(): Promise<ApiStats> {
  try {
    const { data } = await client.get<{ success: boolean; stats: ApiStats }>('/admin/stats')
    return data.stats
  } catch (err) {
    throw new Error(errorMessage(err))
  }
}

export async function fetchSubscribers(params: {
  plan?: string
  search?: string
  page?: number
  limit?: number
}): Promise<SubscribersResponse> {
  try {
    const { data } = await client.get<SubscribersResponse>('/admin/subscribers', { params })
    return data
  } catch (err) {
    throw new Error(errorMessage(err))
  }
}

export async function fetchUserHistory(userId: string): Promise<ApiSubscriber[]> {
  try {
    const { data } = await client.get<{ success: boolean; items: ApiSubscriber[] }>(
      `/admin/subscribers/${encodeURIComponent(userId)}`
    )
    return data.items
  } catch (err) {
    throw new Error(errorMessage(err))
  }
}
