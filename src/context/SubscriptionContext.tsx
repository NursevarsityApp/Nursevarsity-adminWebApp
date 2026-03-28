import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
  type PropsWithChildren,
} from 'react'
import type { Subscriber, PlanStats, SubscriptionFilters } from '../types/subscription'
import * as api from '../api/subscriptionsApi'

const PAGE_SIZE = 50

/* ── default values ─────────────────────────────────────────────────── */

const defaultStats: PlanStats = {
  all: { total: 0, newToday: 0 },
  Basic: { total: 0, newToday: 0 },
  Enhanced: { total: 0, newToday: 0 },
  Comprehensive: { total: 0, newToday: 0 },
}

/* ── context shape ──────────────────────────────────────────────────── */

interface SubscriptionContextValue {
  // Data
  stats: PlanStats
  subscribers: Subscriber[]
  total: number
  totalPages: number

  // State flags
  isLoadingStats: boolean
  isLoadingSubscribers: boolean
  statsError: string | null
  subsError: string | null

  // Filters / pagination
  filters: SubscriptionFilters
  setFilters: (f: Partial<SubscriptionFilters>) => void

  // Actions
  refreshStats: () => Promise<void>
  refreshSubscribers: () => Promise<void>

  // User history (for detail drawer)
  userHistory: Subscriber[]
  isLoadingHistory: boolean
  loadUserHistory: (userId: string) => Promise<void>
  clearUserHistory: () => void
}

const SubscriptionContext = createContext<SubscriptionContextValue | undefined>(undefined)

/* ── provider ───────────────────────────────────────────────────────── */

export function SubscriptionProvider({ children }: PropsWithChildren) {
  const [stats, setStats] = useState<PlanStats>(defaultStats)
  const [subscribers, setSubscribers] = useState<Subscriber[]>([])
  const [total, setTotal] = useState(0)
  const [totalPages, setTotalPages] = useState(1)

  const [isLoadingStats, setIsLoadingStats] = useState(true)
  const [isLoadingSubscribers, setIsLoadingSubscribers] = useState(true)
  const [statsError, setStatsError] = useState<string | null>(null)
  const [subsError, setSubsError] = useState<string | null>(null)

  const [filters, _setFilters] = useState<SubscriptionFilters>({
    plan: '',
    search: '',
    page: 1,
  })

  const [userHistory, setUserHistory] = useState<Subscriber[]>([])
  const [isLoadingHistory, setIsLoadingHistory] = useState(false)

  // Debounce search changes
  const searchTimer = useRef<ReturnType<typeof setTimeout> | null>(null)

  const setFilters = useCallback((patch: Partial<SubscriptionFilters>) => {
    _setFilters((prev) => {
      const next = { ...prev, ...patch }
      // Reset to page 1 whenever filters (not page) change
      if ('plan' in patch || 'search' in patch) next.page = 1
      return next
    })
  }, [])

  /* ── fetch stats ── */
  const refreshStats = useCallback(async () => {
    setIsLoadingStats(true)
    setStatsError(null)
    try {
      const s = await api.fetchStats()
      setStats(s)
    } catch (err) {
      setStatsError((err as Error).message)
    } finally {
      setIsLoadingStats(false)
    }
  }, [])

  /* ── fetch subscribers ── */
  const refreshSubscribers = useCallback(async () => {
    setIsLoadingSubscribers(true)
    setSubsError(null)
    try {
      const res = await api.fetchSubscribers({
        plan: filters.plan || undefined,
        search: filters.search || undefined,
        page: filters.page,
        limit: PAGE_SIZE,
      })
      setSubscribers(res.items as Subscriber[])
      setTotal(res.total)
      setTotalPages(res.totalPages)
    } catch (err) {
      setSubsError((err as Error).message)
    } finally {
      setIsLoadingSubscribers(false)
    }
  }, [filters])

  /* ── user history ── */
  const loadUserHistory = useCallback(async (userId: string) => {
    setIsLoadingHistory(true)
    try {
      const items = await api.fetchUserHistory(userId)
      setUserHistory(items as Subscriber[])
    } catch {
      setUserHistory([])
    } finally {
      setIsLoadingHistory(false)
    }
  }, [])

  const clearUserHistory = useCallback(() => setUserHistory([]), [])

  /* ── effects ── */
  useEffect(() => { refreshStats() }, [refreshStats])

  // Debounce subscriber fetch when search changes; immediate for plan/page changes
  useEffect(() => {
    if (searchTimer.current) clearTimeout(searchTimer.current)
    const delay = filters.search ? 400 : 0
    searchTimer.current = setTimeout(() => refreshSubscribers(), delay)
    return () => {
      if (searchTimer.current) clearTimeout(searchTimer.current)
    }
  }, [filters, refreshSubscribers])

  const value: SubscriptionContextValue = {
    stats,
    subscribers,
    total,
    totalPages,
    isLoadingStats,
    isLoadingSubscribers,
    statsError,
    subsError,
    filters,
    setFilters,
    refreshStats,
    refreshSubscribers,
    userHistory,
    isLoadingHistory,
    loadUserHistory,
    clearUserHistory,
  }

  return <SubscriptionContext.Provider value={value}>{children}</SubscriptionContext.Provider>
}

export function useSubscriptions() {
  const ctx = useContext(SubscriptionContext)
  if (!ctx) throw new Error('useSubscriptions must be used within SubscriptionProvider')
  return ctx
}
