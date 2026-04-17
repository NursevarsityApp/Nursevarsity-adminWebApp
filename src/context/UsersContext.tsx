import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
  type PropsWithChildren,
} from 'react'
import type { UserRecord, UserStats, UserSegment } from '../types/users'
import * as api from '../api/usersApi'
import type { ApiUser } from '../api/usersApi'

/* ── Map API → UserRecord ─────────────────────────────────────────── */

function fmtDate(iso: string): string {
  if (!iso) return '—'
  return new Date(iso).toLocaleDateString('en-US', {
    weekday: 'short', month: 'short', day: 'numeric', year: 'numeric',
  })
}

export function mapUser(u: ApiUser): UserRecord {
  let subscription: UserRecord['subscription'] = 'Basic'
  try {
    // pg driver returns jsonb as a parsed JS value (object or array); may also arrive as a JSON string
    const raw     = u.selected_plan
    const parsed  = typeof raw === 'string' ? JSON.parse(raw || 'null') : raw
    // Support both shapes: {"planType":"Basic"} and [{"planType":"Basic"}]
    const plan    = Array.isArray(parsed) ? parsed[0] : parsed
    const pt: string = plan?.planType ?? ''
    if (pt === 'Enhanced')          subscription = 'Enhanced'
    else if (pt === 'Comprehensive') subscription = 'Comprehensive'
    else if (pt)                    subscription = 'Basic'
  } catch { /* keep Basic */ }

  const acctStatus = u.account_status
  const displayStatus: UserRecord['accountStatus'] =
    acctStatus === 'Active'        ? 'Active'    :
    acctStatus === 'admin_deleted' ? 'Deleted'   : 'Suspended'

  return {
    id:            String(u._id),
    name:          `${u.first_name ?? ''} ${u.last_name ?? ''}`.trim(),
    email:         u.email ?? '',
    username:      u.user_name ?? '',
    subscription,
    userType:      u.user_type ?? '',
    gender:        (u.gender as UserRecord['gender']) ?? 'Prefer not to say',
    location:      [u.country, u.state].filter(Boolean).join(', '),
    educationLevel: u.education_level ?? '',
    phoneNumber:   u.mobile ?? '',
    joinedAt:      fmtDate(u.created_at),
    accountStatus: displayStatus,
    imageUrl:      u.profile_img ||
      `https://ui-avatars.com/api/?name=${encodeURIComponent((u.first_name ?? '?') + ' ' + (u.last_name ?? ''))}&background=ef62a4&color=fff&size=100`,
    status:        (u.status === 'online' ? 'online' : 'offline') as 'online' | 'offline',
    isDeleted:     u.account_status === 'admin_deleted',
    firstName:     u.first_name ?? '',
    lastName:      u.last_name  ?? '',
    country:       u.country    ?? '',
    state:         u.state      ?? '',
  }
}

function mapStats(s: api.ApiUserStats): UserStats {
  return {
    total:          parseInt(s.total,          10) || 0,
    onlineCount:    parseInt(s.online_count,   10) || 0,
    activeCount:    parseInt(s.active_count,   10) || 0,
    inactiveCount:  parseInt(s.inactive_count, 10) || 0,
    deletedCount:   parseInt(s.deleted_count,  10) || 0,
    femaleCount:    parseInt(s.female_count,   10) || 0,
    maleCount:      parseInt(s.male_count,     10) || 0,
    preferNotSayCount: parseInt(s.prefer_not_say_count, 10) || 0,
    newToday:       parseInt(s.new_today,      10) || 0,
    basicCount:     parseInt(s.basic_count,    10) || 0,
    enhancedCount:  parseInt(s.enhanced_count, 10) || 0,
    comprehensiveCount: parseInt(s.comprehensive_count, 10) || 0,
    basicFemaleCount: parseInt(s.basic_female_count, 10) || 0,
    basicMaleCount: parseInt(s.basic_male_count, 10) || 0,
    basicPreferNotSayCount: parseInt(s.basic_prefer_not_say_count, 10) || 0,
    enhancedFemaleCount: parseInt(s.enhanced_female_count, 10) || 0,
    enhancedMaleCount: parseInt(s.enhanced_male_count, 10) || 0,
    enhancedPreferNotSayCount: parseInt(s.enhanced_prefer_not_say_count, 10) || 0,
    comprehensiveFemaleCount: parseInt(s.comprehensive_female_count, 10) || 0,
    comprehensiveMaleCount: parseInt(s.comprehensive_male_count, 10) || 0,
    comprehensivePreferNotSayCount: parseInt(s.comprehensive_prefer_not_say_count, 10) || 0,
  }
}

/* ── Context shape ────────────────────────────────────────────────── */

export interface UsersFilters {
  segment: UserSegment
  search:  string
  page:    number
}

interface UsersContextValue {
  users:           UserRecord[]
  total:           number
  totalPages:      number
  stats:           UserStats | null
  isLoading:       boolean
  isLoadingStats:  boolean
  error:           string | null
  statsError:      string | null
  filters:         UsersFilters
  setFilters:      (patch: Partial<UsersFilters>) => void
  refreshUsers:    () => Promise<void>
  refreshStats:    () => Promise<void>
  deleteUser:      (id: string) => Promise<void>
  restoreUser:     (id: string) => Promise<void>
  updateUser:      (id: string, fields: Record<string, string>) => Promise<UserRecord>
}

const UsersContext = createContext<UsersContextValue | undefined>(undefined)

/* ── Provider ─────────────────────────────────────────────────────── */

export function UsersProvider({ children }: PropsWithChildren) {
  const [users,          setUsers]         = useState<UserRecord[]>([])
  const [total,          setTotal]         = useState(0)
  const [totalPages,     setTotalPages]    = useState(1)
  const [stats,          setStats]         = useState<UserStats | null>(null)
  const [isLoading,      setIsLoading]     = useState(true)
  const [isLoadingStats, setIsLoadingStats]= useState(true)
  const [error,          setError]         = useState<string | null>(null)
  const [statsError,     setStatsError]    = useState<string | null>(null)
  const [filters,        _setFilters]      = useState<UsersFilters>({
    segment: 'all', search: '', page: 1,
  })

  const searchTimer = useRef<ReturnType<typeof setTimeout> | null>(null)

  const setFilters = useCallback((patch: Partial<UsersFilters>) => {
    _setFilters((prev) => {
      const next = { ...prev, ...patch }
      if ('segment' in patch || 'search' in patch) next.page = 1
      return next
    })
  }, [])

  const refreshStats = useCallback(async () => {
    setIsLoadingStats(true)
    setStatsError(null)
    try {
      const s = await api.fetchUserStats()
      setStats(mapStats(s))
    } catch (err) {
      setStatsError((err as Error).message)
    } finally {
      setIsLoadingStats(false)
    }
  }, [])

  const refreshUsers = useCallback(async () => {
    setIsLoading(true)
    setError(null)
    try {
      const planMap: Record<UserSegment, string> = {
        all: '', basic: 'Basic', enhanced: 'Enhanced', comprehensive: 'Comprehensive',
      }
      const res = await api.fetchUsers({
        plan:   planMap[filters.segment] || undefined,
        search: filters.search || undefined,
        page:   filters.page,
        limit:  50,
      })
      setUsers(res.users.map(mapUser))
      setTotal(res.total)
      setTotalPages(res.totalPages)
    } catch (err) {
      setError((err as Error).message)
    } finally {
      setIsLoading(false)
    }
  }, [filters])

  useEffect(() => { refreshStats() }, [refreshStats])

  useEffect(() => {
    if (searchTimer.current) clearTimeout(searchTimer.current)
    const delay = filters.search ? 400 : 0
    searchTimer.current = setTimeout(() => refreshUsers(), delay)
    return () => { if (searchTimer.current) clearTimeout(searchTimer.current) }
  }, [filters, refreshUsers])

  const deleteUser = useCallback(async (id: string) => {
    // Optimistic update
    setUsers((prev) => prev.map((u) => u.id === id ? { ...u, isDeleted: true, accountStatus: 'Deleted' } : u))
    try {
      await api.deleteUser(id)
    } catch (err) {
      setUsers((prev) => prev.map((u) => u.id === id ? { ...u, isDeleted: false, accountStatus: 'Active' } : u))
      throw err
    }
  }, [])

  const restoreUser = useCallback(async (id: string) => {
    setUsers((prev) => prev.map((u) => u.id === id ? { ...u, isDeleted: false, accountStatus: 'Suspended' } : u))
    try {
      await api.restoreUser(id)
    } catch (err) {
      setUsers((prev) => prev.map((u) => u.id === id ? { ...u, isDeleted: true, accountStatus: 'Deleted' } : u))
      throw err
    }
  }, [])

  const updateUser = useCallback(async (id: string, fields: Record<string, string>): Promise<UserRecord> => {
    const updated = await api.updateUser(id, fields)
    const mapped = mapUser(updated as ApiUser)
    setUsers((prev) => prev.map((u) => u.id === id ? mapped : u))
    return mapped
  }, [])

  const value: UsersContextValue = {
    users, total, totalPages, stats,
    isLoading, isLoadingStats, error, statsError,
    filters, setFilters,
    refreshUsers, refreshStats,
    deleteUser, restoreUser, updateUser,
  }

  return <UsersContext.Provider value={value}>{children}</UsersContext.Provider>
}

export function useUsers() {
  const ctx = useContext(UsersContext)
  if (!ctx) throw new Error('useUsers must be used within UsersProvider')
  return ctx
}
