import axios from 'axios'
import { getToken } from './adminApi'

const BASE = import.meta.env.VITE_API_BASE_URL ?? 'http://localhost:3000'

const client = axios.create({ baseURL: BASE })

client.interceptors.request.use((config) => {
  const token = getToken()
  if (token) config.headers.Authorization = `Bearer ${token}`
  return config
})

/* ── Raw backend shapes ── */
export interface ApiPost {
  postId: string
  content: string
  type: string
  mediaUrl?: string | null
  adminProfileImg?: string | null
  createdBy: string
  feedType: string
  createdAt: string
  reactions: Record<string, number>
  totalReactions: number
  seenCount: number
  ttl: number
}

export interface ApiPollOption {
  optionId: string
  text: string
  votes: number
}

export interface ApiPoll {
  pollId: string
  question: string
  options: ApiPollOption[]
  createdBy: string
  adminProfileImg?: string | null
  createdAt: string
  expiresAt: string
  isActive: string
  totalVotes: number
  ttl: number
}

function errorMessage(err: unknown): string {
  const e = err as { response?: { data?: { error?: string; message?: string } }; message?: string }
  return (
    e.response?.data?.error ??
    e.response?.data?.message ??
    e.message ??
    'Something went wrong'
  )
}

/* ── Posts ── */

export async function fetchPosts(limit = 20, lastKey?: string | null) {
  const params: Record<string, string> = { limit: String(limit) }
  if (lastKey) params.lastKey = JSON.stringify(lastKey)
  try {
    const { data } = await client.get('/lounge/admin/posts', { params })
    return data as { success: boolean; posts: ApiPost[]; lastKey: Record<string, unknown> | null }
  } catch (err) {
    throw new Error(errorMessage(err))
  }
}

export async function createPost(content: string, type = 'text', mediaUrl?: string) {
  try {
    const { data } = await client.post('/lounge/admin/posts', { content, type, mediaUrl })
    return data as { success: boolean; post: ApiPost }
  } catch (err) {
    throw new Error(errorMessage(err))
  }
}

export async function updatePost(postId: string, createdAt: string, content: string) {
  try {
    const { data } = await client.put(`/lounge/admin/posts/${postId}`, { content, createdAt })
    return data as { success: boolean }
  } catch (err) {
    throw new Error(errorMessage(err))
  }
}

export async function deletePost(postId: string, createdAt: string) {
  try {
    const { data } = await client.delete(`/lounge/admin/posts/${postId}`, { data: { createdAt } })
    return data as { success: boolean }
  } catch (err) {
    throw new Error(errorMessage(err))
  }
}

/* ── Polls ── */

export async function fetchPolls() {
  try {
    const { data } = await client.get('/lounge/admin/polls')
    return data as { success: boolean; polls: ApiPoll[] }
  } catch (err) {
    throw new Error(errorMessage(err))
  }
}

export async function createPoll(question: string, options: string[], expiresInHours = 168) {
  try {
    const { data } = await client.post('/lounge/admin/polls', { question, options, expiresInHours })
    return data as { success: boolean; poll: ApiPoll }
  } catch (err) {
    throw new Error(errorMessage(err))
  }
}

export async function updatePoll(
  pollId: string,
  createdAt: string,
  payload: { question?: string; isActive?: boolean }
) {
  try {
    const { data } = await client.put(`/lounge/admin/polls/${pollId}`, { createdAt, ...payload })
    return data as { success: boolean; poll: ApiPoll }
  } catch (err) {
    throw new Error(errorMessage(err))
  }
}

export async function deletePoll(pollId: string, createdAt: string) {
  try {
    const { data } = await client.delete(`/lounge/admin/polls/${pollId}`, { data: { createdAt } })
    return data as { success: boolean }
  } catch (err) {
    throw new Error(errorMessage(err))
  }
}
