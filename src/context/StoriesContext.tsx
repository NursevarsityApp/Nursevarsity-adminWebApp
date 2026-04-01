import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
  type PropsWithChildren,
} from 'react'
import type { Story, CreateStoryData } from '../types/stories'
import * as api from '../api/storiesApi'
import type { ApiStory } from '../api/storiesApi'
import { plainTextExcerpt, stripHtmlToPlainText } from '../utils/stripHtml'

/* ── helpers ── */

function timeAgo(isoStr: string): string {
  const diff = Date.now() - new Date(isoStr).getTime()
  const mins = Math.floor(diff / 60_000)
  if (mins < 1) return 'Just now'
  if (mins < 60) return `${mins}m ago`
  const hours = Math.floor(mins / 60)
  if (hours < 24) return `${hours}h ago`
  const days = Math.floor(hours / 24)
  if (days < 7) return `${days}d ago`
  return new Date(isoStr).toLocaleDateString('en-US', {
    weekday: 'long',
    month: 'long',
    day: 'numeric',
    year: 'numeric',
  })
}

function formatDate(isoStr: string): string {
  return new Date(isoStr).toLocaleDateString('en-US', {
    weekday: 'long',
    month: 'long',
    day: 'numeric',
    year: 'numeric',
  })
}

export function mapStory(raw: ApiStory): Story {
  const safeContent = raw.content ?? ''
  const titlePlain = stripHtmlToPlainText(raw.title ?? '').trim()
  const excerptSource =
    raw.excerpt != null && String(raw.excerpt).trim() !== '' ? String(raw.excerpt) : safeContent
  return {
    id: raw.storyId,
    storyId: raw.storyId,
    createdAt: raw.createdAt,
    updatedAt: raw.updatedAt,
    title: titlePlain || 'Untitled',
    excerpt: plainTextExcerpt(excerptSource, 200),
    content: safeContent,
    coverImage: raw.coverImage ?? null,
    author: {
      name: raw.authorName || 'Admin',
      avatar: raw.authorAvatar ?? null,
      timeAgo: timeAgo(raw.createdAt),
    },
    date: formatDate(raw.createdAt),
    stats: {
      replies: 0,
      likes: raw.likes ?? 0,
    },
    featured: raw.featured ?? false,
    published: raw.published ?? true,
    views: raw.views ?? 0,
  }
}

/* ── context shape ── */

interface StoriesContextValue {
  stories: Story[]
  isLoading: boolean
  error: string | null
  refresh: () => Promise<void>
  createStory: (data: CreateStoryData, imageFile?: File | null) => Promise<Story>
  updateStory: (id: string, data: CreateStoryData, imageFile?: File | null) => Promise<void>
  deleteStory: (id: string) => Promise<void>
  archiveStory: (id: string, published: boolean) => Promise<void>
  getStoryById: (id: string) => Story | undefined
  toggleFeatured: (id: string, featured: boolean) => Promise<void>
}

const StoriesContext = createContext<StoriesContextValue | undefined>(undefined)

export function StoriesProvider({ children }: PropsWithChildren) {
  const [stories, setStories] = useState<Story[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const refresh = useCallback(async () => {
    setIsLoading(true)
    setError(null)
    try {
      const res = await api.fetchStories()
      setStories(res.stories.map(mapStory))
    } catch (err) {
      setError((err as Error).message)
    } finally {
      setIsLoading(false)
    }
  }, [])

  useEffect(() => { refresh() }, [refresh])

  const createStory = useCallback(async (data: CreateStoryData, imageFile?: File | null): Promise<Story> => {
    let coverImage = data.coverImage ?? null

    // Upload image to S3 first if provided
    if (imageFile) {
      coverImage = await api.uploadImage(imageFile)
    }

    const res = await api.createStory({ ...data, coverImage })
    const newStory = mapStory(res.story)
    setStories((prev) => [newStory, ...prev])
    return newStory
  }, [])

  const updateStory = useCallback(async (id: string, data: CreateStoryData, imageFile?: File | null) => {
    const existing = stories.find((s) => s.id === id)
    if (!existing) throw new Error('Story not found')

    let coverImage = data.coverImage ?? existing.coverImage

    if (imageFile) {
      coverImage = await api.uploadImage(imageFile)
    }

    await api.updateStory(id, existing.createdAt, { ...data, coverImage })

    setStories((prev) =>
      prev.map((s) =>
        s.id === id
          ? {
              ...s,
              title: data.title ?? s.title,
              content: data.content ?? s.content,
              excerpt: plainTextExcerpt(data.content ?? s.content, 200),
              coverImage: coverImage ?? s.coverImage,
              featured: data.featured ?? s.featured,
              updatedAt: new Date().toISOString(),
            }
          : s
      )
    )
  }, [stories])

  const deleteStory = useCallback(async (id: string) => {
    const existing = stories.find((s) => s.id === id)
    if (!existing) return

    // optimistic
    setStories((prev) => prev.filter((s) => s.id !== id))
    try {
      await api.deleteStory(id, existing.createdAt)
    } catch (err) {
      // revert
      setStories((prev) => [existing, ...prev])
      throw err
    }
  }, [stories])

  const archiveStory = useCallback(async (id: string, published: boolean) => {
    const existing = stories.find((s) => s.id === id)
    if (!existing) return

    // optimistic update
    setStories((prev) => prev.map((s) => (s.id === id ? { ...s, published } : s)))
    try {
      await api.archiveStory(id, existing.createdAt, published)
    } catch (err) {
      // revert
      setStories((prev) => prev.map((s) => (s.id === id ? { ...s, published: !published } : s)))
      throw err
    }
  }, [stories])

  const toggleFeatured = useCallback(async (id: string, featured: boolean) => {
    const existing = stories.find((s) => s.id === id)
    if (!existing) return

    // optimistic
    setStories((prev) => prev.map((s) => (s.id === id ? { ...s, featured } : s)))
    try {
      await api.setFeatured(id, existing.createdAt, featured)
    } catch (err) {
      // revert
      setStories((prev) => prev.map((s) => (s.id === id ? { ...s, featured: !featured } : s)))
      throw err
    }
  }, [stories])

  const getStoryById = useCallback((id: string) => stories.find((s) => s.id === id), [stories])

  const value: StoriesContextValue = {
    stories,
    isLoading,
    error,
    refresh,
    createStory,
    updateStory,
    deleteStory,
    archiveStory,
    getStoryById,
    toggleFeatured,
  }

  return <StoriesContext.Provider value={value}>{children}</StoriesContext.Provider>
}

export function useStories() {
  const ctx = useContext(StoriesContext)
  if (!ctx) throw new Error('useStories must be used within StoriesProvider')
  return ctx
}
