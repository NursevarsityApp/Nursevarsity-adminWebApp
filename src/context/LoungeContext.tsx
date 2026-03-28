import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
  type PropsWithChildren,
} from 'react'
import type { LoungePost, LoungePoll, CreatePostData, CreatePollData, PollOption } from '../types/lounge'
import * as api from '../api/loungeApi'
import type { ApiPost, ApiPoll } from '../api/loungeApi'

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
  return new Date(isoStr).toLocaleDateString()
}

function mapPost(raw: ApiPost): LoungePost {
  return {
    id: raw.postId,
    postId: raw.postId,
    createdAt: raw.createdAt,
    content: raw.content,
    type: raw.type,
    mediaUrl: raw.mediaUrl ?? null,
    adminProfileImg: raw.adminProfileImg ?? null,
    createdBy: raw.createdBy,
    reactions: raw.reactions ?? {},
    totalReactions: raw.totalReactions ?? 0,
    views: raw.seenCount ?? 0,
    timestamp: timeAgo(raw.createdAt),
  }
}

function mapPoll(raw: ApiPoll): LoungePoll {
  const total = raw.totalVotes ?? 0
  const options: PollOption[] = (raw.options ?? []).map((o) => ({
    id: o.optionId,
    optionId: o.optionId,
    text: o.text,
    votes: o.votes ?? 0,
    percentage: total > 0 ? Math.round(((o.votes ?? 0) / total) * 100) : 0,
  }))
  return {
    id: raw.pollId,
    pollId: raw.pollId,
    createdAt: raw.createdAt,
    question: raw.question,
    title: raw.question,
    options,
    totalVotes: total,
    isActive: raw.isActive === 'true',
    expiresAt: typeof raw.expiresAt === 'string' ? raw.expiresAt : '',
  }
}

/* ── context shape ── */

interface LoungeContextValue {
  posts: LoungePost[]
  polls: LoungePoll[]
  isLoadingPosts: boolean
  isLoadingPolls: boolean
  postsError: string | null
  pollsError: string | null
  hasMorePosts: boolean
  loadMorePosts: () => Promise<void>
  refreshPosts: () => Promise<void>
  refreshPolls: () => Promise<void>
  createPost: (data: CreatePostData) => Promise<void>
  updatePost: (id: string, data: { content: string }) => Promise<void>
  deletePost: (id: string) => Promise<void>
  createPoll:  (data: CreatePollData) => Promise<void>
  updatePoll:  (id: string, data: { question?: string; isActive?: boolean }) => Promise<void>
  deletePoll:  (id: string) => Promise<void>
}

const LoungeContext = createContext<LoungeContextValue | undefined>(undefined)

export function LoungeProvider({ children }: PropsWithChildren) {
  const [posts, setPosts] = useState<LoungePost[]>([])
  const [polls, setPolls] = useState<LoungePoll[]>([])
  const [isLoadingPosts, setIsLoadingPosts] = useState(true)
  const [isLoadingPolls, setIsLoadingPolls] = useState(true)
  const [postsError, setPostsError] = useState<string | null>(null)
  const [pollsError, setPollsError] = useState<string | null>(null)
  const [hasMorePosts, setHasMorePosts] = useState(false)
  const lastKeyRef = useRef<Record<string, unknown> | null>(null)

  /* ── fetch posts (first page) ── */
  const refreshPosts = useCallback(async () => {
    setIsLoadingPosts(true)
    setPostsError(null)
    lastKeyRef.current = null
    try {
      const res = await api.fetchPosts(20)
      setPosts(res.posts.map(mapPost))
      lastKeyRef.current = res.lastKey
      setHasMorePosts(!!res.lastKey)
    } catch (err) {
      setPostsError((err as Error).message)
    } finally {
      setIsLoadingPosts(false)
    }
  }, [])

  /* ── load next page ── */
  const loadMorePosts = useCallback(async () => {
    if (!lastKeyRef.current) return
    try {
      const res = await api.fetchPosts(20, JSON.stringify(lastKeyRef.current))
      setPosts((prev) => [...prev, ...res.posts.map(mapPost)])
      lastKeyRef.current = res.lastKey
      setHasMorePosts(!!res.lastKey)
    } catch (err) {
      setPostsError((err as Error).message)
    }
  }, [])

  /* ── fetch polls ── */
  const refreshPolls = useCallback(async () => {
    setIsLoadingPolls(true)
    setPollsError(null)
    try {
      const res = await api.fetchPolls()
      setPolls(res.polls.map(mapPoll))
    } catch (err) {
      setPollsError((err as Error).message)
    } finally {
      setIsLoadingPolls(false)
    }
  }, [])

  /* initial load */
  useEffect(() => {
    refreshPosts()
    refreshPolls()
  }, [refreshPosts, refreshPolls])

  /* ── posts CRUD ── */

  const createPost = useCallback(async (data: CreatePostData) => {
    const res = await api.createPost(data.content, data.type ?? 'text', data.mediaUrl)
    setPosts((prev) => [mapPost(res.post), ...prev])
  }, [])

  const updatePost = useCallback(async (id: string, data: { content: string }) => {
    const post = posts.find((p) => p.id === id)
    if (!post) return
    // optimistic
    setPosts((prev) => prev.map((p) => (p.id === id ? { ...p, content: data.content } : p)))
    try {
      await api.updatePost(id, post.createdAt, data.content)
    } catch (err) {
      // revert
      setPosts((prev) => prev.map((p) => (p.id === id ? post : p)))
      throw err
    }
  }, [posts])

  const deletePost = useCallback(async (id: string) => {
    const post = posts.find((p) => p.id === id)
    if (!post) return
    // optimistic
    setPosts((prev) => prev.filter((p) => p.id !== id))
    try {
      await api.deletePost(id, post.createdAt)
    } catch (err) {
      // revert
      setPosts((prev) => [post, ...prev])
      throw err
    }
  }, [posts])

  /* ── polls CRUD ── */

  const createPoll = useCallback(async (data: CreatePollData) => {
    const res = await api.createPoll(data.question, data.options, data.expiresInHours)
    setPolls((prev) => [mapPoll(res.poll), ...prev])
  }, [])

  const updatePoll = useCallback(async (id: string, data: { question?: string; isActive?: boolean }) => {
    const poll = polls.find((p) => p.id === id)
    if (!poll) return
    // Optimistic update
    setPolls((prev) => prev.map((p) => (p.id === id ? { ...p, ...data, title: data.question ?? p.title } : p)))
    try {
      await api.updatePoll(id, poll.createdAt, data)
    } catch (err) {
      // Revert on error
      setPolls((prev) => prev.map((p) => (p.id === id ? poll : p)))
      throw err
    }
  }, [polls])

  const deletePoll = useCallback(async (id: string) => {
    const poll = polls.find((p) => p.id === id)
    if (!poll) return
    // optimistic
    setPolls((prev) => prev.filter((p) => p.id !== id))
    try {
      await api.deletePoll(id, poll.createdAt)
    } catch (err) {
      // revert
      setPolls((prev) => [poll, ...prev])
      throw err
    }
  }, [polls])

  const value: LoungeContextValue = {
    posts,
    polls,
    isLoadingPosts,
    isLoadingPolls,
    postsError,
    pollsError,
    hasMorePosts,
    loadMorePosts,
    refreshPosts,
    refreshPolls,
    createPost,
    updatePost,
    deletePost,
    createPoll,
    updatePoll,
    deletePoll,
  }

  return <LoungeContext.Provider value={value}>{children}</LoungeContext.Provider>
}

export function useLounge() {
  const ctx = useContext(LoungeContext)
  if (!ctx) throw new Error('useLounge must be used within LoungeProvider')
  return ctx
}
