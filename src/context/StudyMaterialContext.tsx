import {
  createContext, useCallback, useContext,
  useEffect, useState, type PropsWithChildren,
} from 'react'
import type { StudyCategory, StudyTopic, StudyTopicSummary } from '../types/studyMaterial'
import * as api from '../api/studyMaterialApi'
import type { ApiCategory, ApiTopicSummary, ApiTopic } from '../api/studyMaterialApi'

/* ── Mappers ─────────────────────────────────────────────────────── */

function mapTopicSummary(t: ApiTopicSummary): StudyTopicSummary {
  return {
    id:         t.topicId,
    topicId:    t.topicId,
    categoryId: t.categoryId,
    title:      t.title,
    tags:       t.tags ?? [],
    createdAt:  t.createdAt,
    updatedAt:  t.updatedAt,
  }
}

function mapTopic(t: ApiTopic): StudyTopic {
  return {
    ...mapTopicSummary(t),
    body:       t.content ?? '',
    contentUrl: t.contentUrl ?? null,
  }
}

function mapCategory(c: ApiCategory): StudyCategory {
  return {
    id:         c.categoryId,
    categoryId: c.categoryId,
    name:       c.name,
    icon:       c.icon ?? '📁',
    createdAt:  c.createdAt,
    topics:     (c.topics ?? []).map(mapTopicSummary),
  }
}

/* ── Context shape ───────────────────────────────────────────────── */

interface StudyMaterialContextValue {
  categories:      StudyCategory[]
  isLoading:       boolean
  error:           string | null
  refresh:         () => Promise<void>

  createCategory:  (name: string, icon?: string) => Promise<void>
  updateCategory:  (id: string, name: string, icon?: string) => Promise<void>
  deleteCategory:  (id: string) => Promise<void>

  createTopic:     (data: { title: string; body: string; categoryId: string; tags: string[] }) => Promise<StudyTopic>
  updateTopic:     (id: string, data: { title?: string; body?: string; tags?: string[] }) => Promise<StudyTopic>
  deleteTopic:     (id: string) => Promise<void>
  getTopicFull:    (id: string) => Promise<StudyTopic>

  getCategoryById: (id: string) => StudyCategory | undefined
  getTopicById:    (id: string) => StudyTopicSummary | undefined
}

const StudyMaterialContext = createContext<StudyMaterialContextValue | undefined>(undefined)

/* ── Provider ────────────────────────────────────────────────────── */

export function StudyMaterialProvider({ children }: PropsWithChildren) {
  const [categories, setCategories] = useState<StudyCategory[]>([])
  const [isLoading,  setIsLoading]  = useState(true)
  const [error,      setError]      = useState<string | null>(null)

  const refresh = useCallback(async () => {
    setIsLoading(true)
    setError(null)
    try {
      const cats = await api.fetchCategories()
      setCategories(cats.map(mapCategory))
    } catch (err) {
      setError((err as Error).message)
    } finally {
      setIsLoading(false)
    }
  }, [])

  useEffect(() => { refresh() }, [refresh])

  /* ── Category CRUD ── */

  const createCategory = useCallback(async (name: string, icon = '📁') => {
    const newCat = await api.createCategory({ name, icon })
    setCategories((prev) => [...prev, mapCategory(newCat)])
  }, [])

  const updateCategory = useCallback(async (id: string, name: string, icon?: string) => {
    const updated = await api.updateCategory(id, { name, icon })
    setCategories((prev) =>
      prev.map((c) => c.id === id ? { ...c, name: updated.name, icon: updated.icon ?? c.icon } : c)
    )
  }, [])

  const deleteCategory = useCallback(async (id: string) => {
    // Optimistic
    setCategories((prev) => prev.filter((c) => c.id !== id))
    try {
      await api.deleteCategory(id)
    } catch (err) {
      await refresh()
      throw err
    }
  }, [refresh])

  /* ── Topic CRUD ── */

  const createTopic = useCallback(async (data: {
    title: string; body: string; categoryId: string; tags: string[]
  }): Promise<StudyTopic> => {
    const apiTopic = await api.createTopic({
      title: data.title,
      content: data.body,
      categoryId: data.categoryId,
      tags: data.tags,
    })
    const mapped = mapTopic(apiTopic)
    // Add summary to the matching category
    setCategories((prev) =>
      prev.map((c) =>
        c.id === data.categoryId
          ? { ...c, topics: [...c.topics, mapped] }
          : c
      )
    )
    return mapped
  }, [])

  const updateTopic = useCallback(async (id: string, data: {
    title?: string; body?: string; tags?: string[]
  }): Promise<StudyTopic> => {
    const apiTopic = await api.updateTopic(id, {
      title:   data.title,
      content: data.body,
      tags:    data.tags,
    })
    const mapped = mapTopic(apiTopic)
    setCategories((prev) =>
      prev.map((c) => ({
        ...c,
        topics: c.topics.map((t) =>
          t.id === id ? { ...t, title: mapped.title, tags: mapped.tags, updatedAt: mapped.updatedAt } : t
        ),
      }))
    )
    return mapped
  }, [])

  const deleteTopic = useCallback(async (id: string) => {
    // Optimistic
    setCategories((prev) =>
      prev.map((c) => ({ ...c, topics: c.topics.filter((t) => t.id !== id) }))
    )
    try {
      await api.deleteTopic(id)
    } catch (err) {
      await refresh()
      throw err
    }
  }, [refresh])

  const getTopicFull = useCallback(async (id: string): Promise<StudyTopic> => {
    const apiTopic = await api.getTopic(id)
    return mapTopic(apiTopic)
  }, [])

  /* ── Helpers ── */

  const getCategoryById = useCallback(
    (id: string) => categories.find((c) => c.id === id),
    [categories]
  )

  const getTopicById = useCallback((id: string) => {
    for (const c of categories) {
      const t = c.topics.find((x) => x.id === id)
      if (t) return t
    }
    return undefined
  }, [categories])

  const value: StudyMaterialContextValue = {
    categories, isLoading, error, refresh,
    createCategory, updateCategory, deleteCategory,
    createTopic, updateTopic, deleteTopic, getTopicFull,
    getCategoryById, getTopicById,
  }

  return (
    <StudyMaterialContext.Provider value={value}>
      {children}
    </StudyMaterialContext.Provider>
  )
}

export function useStudyMaterial() {
  const ctx = useContext(StudyMaterialContext)
  if (!ctx) throw new Error('useStudyMaterial must be used within StudyMaterialProvider')
  return ctx
}
