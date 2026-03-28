import axios from 'axios'
import { getToken } from './adminApi'

const BASE = import.meta.env.VITE_API_BASE_URL ?? 'http://localhost:3000'

const client = axios.create({ baseURL: BASE })

client.interceptors.request.use((config) => {
  const token = getToken()
  if (token) config.headers.Authorization = `Bearer ${token}`
  return config
})

function errorMessage(err: unknown): string {
  const e = err as { response?: { data?: { error?: string; message?: string } }; message?: string }
  return (
    e.response?.data?.error ??
    e.response?.data?.message ??
    e.message ??
    'Something went wrong'
  )
}

/* ── Raw backend shape ── */
export interface ApiStory {
  storyId: string
  createdAt: string
  updatedAt: string
  title: string
  content: string
  excerpt: string
  coverImage: string | null
  authorId: string
  authorName: string
  authorAvatar: string | null
  featured: boolean
  published: boolean
  views: number
  likes: number
}

/* ── API functions ── */

export async function fetchStories() {
  try {
    const { data } = await client.get('/stories/admin')
    return data as { success: boolean; stories: ApiStory[] }
  } catch (err) {
    throw new Error(errorMessage(err))
  }
}

export async function getStory(id: string) {
  try {
    const { data } = await client.get(`/stories/admin/${id}`)
    return data as { success: boolean; story: ApiStory }
  } catch (err) {
    throw new Error(errorMessage(err))
  }
}

export async function uploadImage(file: File): Promise<string> {
  const formData = new FormData()
  formData.append('image', file)
  try {
    const { data } = await client.post('/stories/admin/upload-image', formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    })
    return (data as { success: boolean; url: string }).url
  } catch (err) {
    throw new Error(errorMessage(err))
  }
}

export async function createStory(payload: {
  title: string
  content: string
  coverImage?: string | null
  featured?: boolean
}) {
  try {
    const { data } = await client.post('/stories/admin', payload)
    return data as { success: boolean; story: ApiStory }
  } catch (err) {
    throw new Error(errorMessage(err))
  }
}

export async function updateStory(
  id: string,
  createdAt: string,
  payload: { title?: string; content?: string; coverImage?: string | null; featured?: boolean }
) {
  try {
    const { data } = await client.put(`/stories/admin/${id}`, { ...payload, createdAt })
    return data as { success: boolean; story?: ApiStory }
  } catch (err) {
    throw new Error(errorMessage(err))
  }
}

export async function setFeatured(id: string, createdAt: string, featured: boolean) {
  try {
    const { data } = await client.put(`/stories/admin/${id}/feature`, { featured, createdAt })
    return data as { success: boolean }
  } catch (err) {
    throw new Error(errorMessage(err))
  }
}

export async function archiveStory(id: string, createdAt: string, published: boolean) {
  try {
    const { data } = await client.put(`/stories/admin/${id}/archive`, { createdAt, published })
    return data as { success: boolean }
  } catch (err) {
    throw new Error(errorMessage(err))
  }
}

export async function deleteStory(id: string, createdAt: string) {
  try {
    const { data } = await client.delete(`/stories/admin/${id}`, { data: { createdAt } })
    return data as { success: boolean }
  } catch (err) {
    throw new Error(errorMessage(err))
  }
}
