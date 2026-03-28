import axios from 'axios'
import { getToken } from './adminApi'

const BASE = import.meta.env.VITE_API_BASE_URL ?? 'http://localhost:3000'

const client = axios.create({ baseURL: `${BASE}/studyMaterials` })

client.interceptors.request.use((cfg) => {
  const token = getToken()
  if (token) cfg.headers.Authorization = `Bearer ${token}`
  return cfg
})

function errorMessage(err: unknown): string {
  const e = err as { response?: { data?: { error?: string; message?: string } }; message?: string }
  return e.response?.data?.error ?? e.response?.data?.message ?? e.message ?? 'Something went wrong'
}

// ── Raw API shapes ───────────────────────────────────────────────────

export interface ApiTopicSummary {
  topicId:    string
  categoryId: string
  title:      string
  tags:       string[]
  createdAt:  string
  updatedAt:  string
}

export interface ApiTopic extends ApiTopicSummary {
  content:    string
  contentUrl: string | null
}

export interface ApiCategory {
  categoryId: string
  name:       string
  icon:       string
  createdAt:  string
  topics:     ApiTopicSummary[]
}

// ── API functions ────────────────────────────────────────────────────

export async function fetchCategories(): Promise<ApiCategory[]> {
  try {
    const { data } = await client.get<{ success: boolean; categories: ApiCategory[] }>('/admin/categories')
    return data.categories
  } catch (err) { throw new Error(errorMessage(err)) }
}

export async function getTopic(id: string): Promise<ApiTopic> {
  try {
    const { data } = await client.get<{ success: boolean; topic: ApiTopic }>(`/admin/topics/${id}`)
    return data.topic
  } catch (err) { throw new Error(errorMessage(err)) }
}

export async function createCategory(payload: { name: string; icon?: string }): Promise<ApiCategory> {
  try {
    const { data } = await client.post<{ success: boolean; category: ApiCategory }>('/admin/categories', payload)
    return data.category
  } catch (err) { throw new Error(errorMessage(err)) }
}

export async function updateCategory(id: string, payload: { name?: string; icon?: string }): Promise<ApiCategory> {
  try {
    const { data } = await client.put<{ success: boolean; category: ApiCategory }>(`/admin/categories/${id}`, payload)
    return data.category
  } catch (err) { throw new Error(errorMessage(err)) }
}

export async function deleteCategory(id: string): Promise<void> {
  try {
    await client.delete(`/admin/categories/${id}`)
  } catch (err) { throw new Error(errorMessage(err)) }
}

export async function createTopic(payload: {
  title: string; content: string; categoryId: string; tags: string[]
}): Promise<ApiTopic> {
  try {
    const { data } = await client.post<{ success: boolean; topic: ApiTopic }>('/admin/topics', payload)
    return data.topic
  } catch (err) { throw new Error(errorMessage(err)) }
}

export async function updateTopic(id: string, payload: {
  title?: string; content?: string; tags?: string[]
}): Promise<ApiTopic> {
  try {
    const { data } = await client.put<{ success: boolean; topic: ApiTopic }>(`/admin/topics/${id}`, payload)
    return data.topic
  } catch (err) { throw new Error(errorMessage(err)) }
}

export async function deleteTopic(id: string): Promise<void> {
  try {
    await client.delete(`/admin/topics/${id}`)
  } catch (err) { throw new Error(errorMessage(err)) }
}

export async function uploadImage(file: File): Promise<string> {
  const formData = new FormData()
  formData.append('image', file)
  try {
    const { data } = await client.post<{ success: boolean; url: string }>(
      '/admin/upload-image', formData,
      { headers: { 'Content-Type': 'multipart/form-data' } }
    )
    return data.url
  } catch (err) { throw new Error(errorMessage(err)) }
}
