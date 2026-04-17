import axios from 'axios'
import { createAuthenticatedApiClient } from './adminApi'

const BASE = import.meta.env.VITE_API_BASE_URL ?? 'https://api.nursevarsity.com'

const client = createAuthenticatedApiClient(`${BASE}/users`)

// ── Types ───────────────────────────────────────────────────────────────

export interface ApiUser {
  _id: number
  first_name: string
  last_name: string
  email: string
  mobile: string
  user_type: string
  education_level: string
  institution: string | null
  graduation_year: number | null
  gender: string
  country: string
  state: string
  user_name: string
  profile_img: string | null
  unique_id: string
  selected_plan: string | object | null   // jsonb — pg driver may return object or string
  status: string                 // 'online' | 'offline'
  account_status: string         // 'Active' | 'disabled' | 'admin_deleted'
  created_at: string
  timezone: string
}

export interface ApiUserStats {
  total: string
  online_count: string
  active_count: string
  inactive_count: string
  deleted_count: string
  female_count: string
  male_count: string
  prefer_not_say_count: string
  new_today: string
  basic_count: string
  enhanced_count: string
  comprehensive_count: string
  basic_female_count: string
  basic_male_count: string
  basic_prefer_not_say_count: string
  enhanced_female_count: string
  enhanced_male_count: string
  enhanced_prefer_not_say_count: string
  comprehensive_female_count: string
  comprehensive_male_count: string
  comprehensive_prefer_not_say_count: string
}

export interface UsersListResponse {
  success: boolean
  users: ApiUser[]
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

export async function fetchUserStats(): Promise<ApiUserStats> {
  try {
    const { data } = await client.get<{ success: boolean; stats: ApiUserStats }>('/admin/stats')
    return data.stats
  } catch (err) {
    throw new Error(errorMessage(err))
  }
}

export async function fetchUsers(params: {
  search?: string
  plan?: string
  page?: number
  limit?: number
  includeDeleted?: boolean
}): Promise<UsersListResponse> {
  try {
    const { data } = await client.get<UsersListResponse>('/admin/list', { params })
    return data
  } catch (err) {
    throw new Error(errorMessage(err))
  }
}

export async function fetchUser(id: string): Promise<ApiUser> {
  try {
    const { data } = await client.get<{ success: boolean; user: ApiUser }>(`/admin/${id}`)
    return data.user
  } catch (err) {
    throw new Error(errorMessage(err))
  }
}

export async function deleteUser(id: string): Promise<void> {
  try {
    await client.put(`/admin/${id}/delete`)
  } catch (err) {
    throw new Error(errorMessage(err))
  }
}

export async function restoreUser(id: string): Promise<void> {
  try {
    await client.put(`/admin/${id}/restore`)
  } catch (err) {
    throw new Error(errorMessage(err))
  }
}

export async function updateUser(id: string, fields: Record<string, string>): Promise<ApiUser> {
  try {
    const { data } = await client.put<{ success: boolean; user: ApiUser }>(`/admin/${id}/update`, fields)
    return data.user
  } catch (err) {
    throw new Error(errorMessage(err))
  }
}
