import { useCallback, useMemo, useState } from 'react'
import { useSubscriptions } from '../context/SubscriptionContext'
import { useUsers } from '../context/UsersContext'
import type { Subscriber } from '../types/subscription'
import type { UserStats } from '../types/users'
import UpIcon from '../assets/icons/up.svg'
import DownIcon from '../assets/icons/down.svg'
import folderLibrary from '../assets/icons/folderLibrary.svg'
import folderLibraryActive from '../assets/icons/folderLibraryActive.svg'
import searchIcon from '../assets/icons/search.svg'

/* ── Toast ─────────────────────────────────────────────────────────── */
type ToastType = 'success' | 'error' | 'info'
interface ToastMsg { id: number; type: ToastType; text: string }

function Toast({ toasts, onDismiss }: { toasts: ToastMsg[]; onDismiss: (id: number) => void }) {
  return (
    <div className="fixed bottom-6 right-6 z-200 flex flex-col gap-2">
      {toasts.map((t) => (
        <div key={t.id}
          className={`flex items-center gap-3 rounded-[10px] px-4 py-3 text-[13px] font-medium text-white shadow-lg
            ${t.type === 'success' ? 'bg-[#22c55e]' : t.type === 'error' ? 'bg-[#ef4444]' : 'bg-[#6366f1]'}`}>
          <span>{t.text}</span>
          <button type="button" onClick={() => onDismiss(t.id)} className="ml-2 opacity-70 hover:opacity-100">
            <svg width="12" height="12" viewBox="0 0 14 14" fill="none">
              <path d="M1 1L13 13M1 13L13 1" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
            </svg>
          </button>
        </div>
      ))}
    </div>
  )
}

/* ── Spinner ────────────────────────────────────────────────────────── */
function Spinner({ size = 6 }: { size?: number }) {
  return (
    <svg className={`h-${size} w-${size} animate-spin text-[#ef62a4]`} viewBox="0 0 24 24" fill="none">
      <circle cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="3" strokeDasharray="32" strokeDashoffset="12" />
    </svg>
  )
}

/* ── Plan badge ─────────────────────────────────────────────────────── */
function PlanBadge({ plan }: { plan: string }) {
  const colors: Record<string, string> = {
    Basic: 'bg-[#fce8ef] text-[#ef62a4]',
    Enhanced: 'bg-[#d4f4dd] text-[#0e9348]',
    Comprehensive: 'bg-[#e8eaff] text-[#4f46e5]',
  }
  return (
    <span className={`inline-block rounded-[6px] px-2 py-0.5 text-[9px] font-semibold ${colors[plan] ?? 'bg-[#f3f4f6] text-[#6b7280]'}`}>
      {plan || '—'}
    </span>
  )
}

/* ── Avatar with initials fallback ─────────────────────────────────── */
function Avatar({ src, name, size = 8 }: { src?: string; name: string; size?: number }) {
  const [err, setErr] = useState(false)
  const initials = name.split(' ').map((w) => w[0]).join('').slice(0, 2).toUpperCase() || '?'
  if (!src || err) {
    return (
      <div className={`flex h-${size} w-${size} shrink-0 items-center justify-center rounded-full bg-[#ef62a4] text-[9px] font-bold text-white`}>
        {initials}
      </div>
    )
  }
  return (
    <img src={src} alt={name} onError={() => setErr(true)}
      className={`h-${size} w-${size} shrink-0 rounded-full object-cover`} />
  )
}

/* ── Helpers ────────────────────────────────────────────────────────── */


function formatDate(iso: string): string {
  if (!iso) return '—'
  return new Date(iso).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })
}

function displayName(sub: Subscriber): string {
  return sub.userName || `User ${sub.userId.slice(0, 8)}`
}

function isExpired(sub: Subscriber): boolean {
  if (!sub.endDate) return false
  return new Date(sub.endDate) < new Date()
}

/* ── Tab definition ─────────────────────────────────────────────────── */
type TabKey = 'dashboard' | 'all' | 'Basic' | 'Enhanced' | 'Comprehensive'
const TABS: Array<{ key: TabKey; label: string }> = [
  { key: 'all', label: 'All Users' },
  { key: 'Basic', label: 'Basic' },
  { key: 'Enhanced', label: 'Enhanced' },
  { key: 'Comprehensive', label: 'Comprehensive' },
]

/** Plan totals + new today from Postgres (same as Users / Overview). */
function subscriptionCardMetrics(
  key: 'all' | 'Basic' | 'Enhanced' | 'Comprehensive',
  u: UserStats | null
): { total: number; newToday: number | null } {
  if (!u) return { total: 0, newToday: null }
  switch (key) {
    case 'all':
      return { total: u.total, newToday: u.newToday }
    case 'Basic':
      return { total: u.basicCount, newToday: null }
    case 'Enhanced':
      return { total: u.enhancedCount, newToday: null }
    case 'Comprehensive':
      return { total: u.comprehensiveCount, newToday: null }
  }
}

function tabPlanTotal(tabKey: TabKey, u: UserStats | null): number {
  if (!u || tabKey === 'dashboard') return 0
  switch (tabKey) {
    case 'all':
      return u.total
    case 'Basic':
      return u.basicCount
    case 'Enhanced':
      return u.enhancedCount
    case 'Comprehensive':
      return u.comprehensiveCount
    default:
      return 0
  }
}

/* ═══════════════════════════════════════════════════════════════════
   Main Page
═══════════════════════════════════════════════════════════════════ */

export default function SubscriptionsPage() {
  const {
    subscribers,
    total,
    totalPages,
    isLoadingSubscribers,
    subsError,
    filters,
    setFilters,
    refreshSubscribers,
    userHistory,
    isLoadingHistory,
    loadUserHistory,
    clearUserHistory,
  } = useSubscriptions()

  const {
    stats: userStats,
    isLoadingStats: userStatsLoading,
    statsError: userStatsError,
    refreshStats: refreshUserStats,
  } = useUsers()

  const [activeTab, setActiveTab] = useState<TabKey>('dashboard')
  const [expandedUserId, setExpandedUserId] = useState<string | null>(null)
  const [toasts, setToasts] = useState<ToastMsg[]>([])
  /* ── toasts ── */
  const addToast = useCallback((type: ToastType, text: string) => {
    const id = Date.now()
    setToasts((prev) => [...prev, { id, type, text }])
    setTimeout(() => setToasts((prev) => prev.filter((t) => t.id !== id)), 4000)
  }, [])
  const dismissToast = (id: number) => setToasts((prev) => prev.filter((t) => t.id !== id))

  /* ── switch to list tab ── */
  const switchToTab = (key: TabKey) => {
    setActiveTab(key)
    if (key === 'dashboard') {
      setFilters({ plan: '', page: 1 })
    } else {
      setFilters({ plan: key === 'all' ? '' : key, page: 1 })
    }
    setExpandedUserId(null)
    clearUserHistory()
  }

  /* ── row expand / history ── */
  const handleRowClick = async (userId: string) => {
    if (expandedUserId === userId) {
      setExpandedUserId(null)
      clearUserHistory()
    } else {
      setExpandedUserId(userId)
      await loadUserHistory(userId)
    }
  }

  /* ── refresh ── */
  const handleRefresh = async () => {
    try {
      await Promise.all([refreshUserStats(), refreshSubscribers()])
      addToast('success', 'Data refreshed')
    } catch {
      addToast('error', 'Failed to refresh')
    }
  }

  const dashboardCardKeys = useMemo(
    () =>
      [
        { label: 'All Plans', key: 'all' as const, goto: 'all' as TabKey },
        { label: 'Basic', key: 'Basic' as const, goto: 'Basic' as TabKey },
        { label: 'Enhanced', key: 'Enhanced' as const, goto: 'Enhanced' as TabKey },
        { label: 'Comprehensive', key: 'Comprehensive' as const, goto: 'Comprehensive' as TabKey },
      ] as const,
    []
  )

  /* ─────────────────────────────────────────
     DASHBOARD VIEW
  ───────────────────────────────────────── */
  if (activeTab === 'dashboard') {
    return (
      <div className="space-y-4">
        <Toast toasts={toasts} onDismiss={dismissToast} />

        {/* Header */}
        <div className="flex items-center justify-between">
          <h1 className="text-[22px] font-bold text-[#220814]">Subscriptions</h1>
          <button type="button" onClick={handleRefresh}
            className="flex items-center gap-1.5 text-[11px] text-[#8a7c82] hover:text-[#ef62a4] transition-colors">
            <svg width="13" height="13" viewBox="0 0 24 24" fill="none">
              <path d="M1 4v6h6M23 20v-6h-6" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
              <path d="M20.49 9A9 9 0 0 0 5.64 5.64L1 10m22 4-4.64 4.36A9 9 0 0 1 3.51 15" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
            </svg>
            Refresh
          </button>
        </div>

        {/* Plan stats: Postgres user counts (same source as Users / Overview). */}
        {userStatsLoading ? (
          <div className="flex items-center justify-center py-8"><Spinner /></div>
        ) : userStatsError ? (
          <div className="rounded-[12px] bg-red-50 p-4 text-[13px] text-red-600">
            {userStatsError} —{' '}
            <button type="button" onClick={() => refreshUserStats()} className="underline">
              Retry
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
            {dashboardCardKeys.map(({ label, key, goto }) => {
              const s = subscriptionCardMetrics(key, userStats)
              return (
                <button key={key} type="button"
                  onClick={() => switchToTab(goto)}
                  className="rounded-[12px] border border-[#D7D7D7] bg-white p-4 text-left transition-shadow hover:shadow-md">
                  <div className="flex items-center justify-between">
                    <p className="text-[11px] text-[#8a7c82]">{label}</p>
                    <p className="text-[10px] text-[#8a7c82]">New today</p>
                  </div>
                  <div className="mt-1 flex items-end justify-between">
                    <h2 className="text-[20px] font-bold text-[#220814] tabular-nums">
                      {s.total.toLocaleString()}
                    </h2>
                    <div className="flex items-center gap-2">
                      {s.newToday != null ? (
                        <span className="flex items-center gap-1 text-[11px] text-[#0e9348] tabular-nums">
                          <img src={UpIcon} alt="" className="h-3.5 w-3.5" />
                          +{s.newToday.toLocaleString()}
                        </span>
                      ) : (
                        <span className="text-[11px] text-[#ac9ba3]">—</span>
                      )}
                      {key === 'all' && userStats && userStats.onlineCount > 0 && (
                        <span className="flex items-center gap-1 text-[11px] text-[#ef62a4] tabular-nums" title="Online now">
                          <img src={DownIcon} alt="" className="h-3.5 w-3.5" />
                          {userStats.onlineCount.toLocaleString()}
                        </span>
                      )}
                    </div>
                  </div>
                </button>
              )
            })}
          </div>
        )}

        {/* Recent Subscribers Table */}
        <div className="rounded-[12px] border border-[#ebe7e9] bg-white">
          <div className="flex items-center justify-between bg-[#FAFAFA] px-4 py-3">
            <div className="flex items-center gap-2">
              <h3 className="text-[12px] font-semibold text-[#220814]">Recent Subscribers</h3>
              {!isLoadingSubscribers && (
                <span className="text-[11px] font-medium text-[#ef62a4]">{total.toLocaleString()} total</span>
              )}
            </div>
            <button type="button" onClick={() => switchToTab('all')}
              className="text-[12px] font-medium text-[#ef62a4] hover:underline">
              See All Users →
            </button>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="border-b border-[#ebe7e9]">
                  {['User', 'Plan', 'Period', 'Amount', 'Start Date', 'End Date', 'Status'].map((h) => (
                    <th key={h} className="px-4 py-2.5 text-left text-[11px] font-medium text-[#8a7c82]">{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {isLoadingSubscribers ? (
                  <tr><td colSpan={7} className="py-8 text-center"><div className="flex justify-center"><Spinner /></div></td></tr>
                ) : subsError ? (
                  <tr><td colSpan={7} className="py-6 text-center text-[12px] text-red-500">{subsError}</td></tr>
                ) : subscribers.length === 0 ? (
                  <tr>
                    <td colSpan={7} className="py-10 text-center">
                      <p className="text-[13px] font-medium text-[#220814]">No subscribers yet</p>
                      <p className="mt-1 text-[12px] text-[#8a7c82]">Subscription data will appear here once users subscribe.</p>
                    </td>
                  </tr>
                ) : (
                  subscribers.slice(0, 8).map((sub) => (
                    <tr key={sub.userId} className="border-b border-[#ebe7e9] hover:bg-[#fafafa]">
                      <td className="px-4 py-2">
                        <div className="flex items-center gap-2.5">
                          <Avatar src={sub.userAvatar} name={displayName(sub)} size={7} />
                          <div>
                            <p className="text-[12px] font-medium text-[#220814]">{displayName(sub)}</p>
                            {sub.userEmail && <p className="text-[10px] text-[#8a7c82]">{sub.userEmail}</p>}
                          </div>
                        </div>
                      </td>
                      <td className="px-4 py-2"><PlanBadge plan={sub.planType} /></td>
                      <td className="px-4 py-2 text-[11px] capitalize text-[#613d4e]">{sub.planPeriod || '—'}</td>
                      <td className="px-4 py-2 text-[11px] font-medium text-[#220814]">{sub.planAmount}</td>
                      <td className="px-4 py-2 text-[11px] text-[#613d4e]">{formatDate(sub.startDate)}</td>
                      <td className="px-4 py-2 text-[11px] text-[#613d4e]">{formatDate(sub.endDate)}</td>
                      <td className="px-4 py-2">
                        {isExpired(sub) ? (
                          <span className="rounded-full bg-[#fee2e2] px-2 py-0.5 text-[9px] font-semibold text-[#ef4444]">Expired</span>
                        ) : (
                          <span className="rounded-full bg-[#d4f4dd] px-2 py-0.5 text-[9px] font-semibold text-[#0e9348]">Active</span>
                        )}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    )
  }

  /* ─────────────────────────────────────────
     LIST VIEW  (All / Basic / Enhanced / Comprehensive)
  ───────────────────────────────────────── */
  return (
    <div className="space-y-4">
      <Toast toasts={toasts} onDismiss={dismissToast} />

      {/* Breadcrumb */}
      <div className="flex items-center gap-2 text-[13px]">
        <button type="button" onClick={() => switchToTab('dashboard')}
          className="flex items-center text-[#220814] hover:text-[#ef62a4]">
          <svg width="22" height="22" viewBox="0 0 24 24" fill="none">
            <path d="M5 12L20 12" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
            <path d="M9 7L4.70711 11.2929C4.37377 11.6262 4.20711 11.7929 4.20711 12C4.20711 12.2071 4.37377 12.3738 4.70711 12.7071L9 17"
              stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
          </svg>
        </button>
        <span className="text-[#8a7c82]">Subscriptions</span>
        <span className="text-[#8a7c82]">›</span>
        <span className="text-[#220814] font-medium">
          {activeTab === 'all' ? 'All Users' : `${activeTab} Users`}
        </span>
      </div>

      {/* Plan Tabs */}
      <div className="border-b border-[#ebe7e9]">
        <div className="flex overflow-x-auto">
          {TABS.map((tab) => (
            <button key={tab.key} type="button"
              onClick={() => switchToTab(tab.key)}
              className={`flex min-w-[120px] items-center justify-center gap-2 border-b-2 px-4 py-3 text-[12px] transition-colors
                ${activeTab === tab.key
                  ? 'border-[#ef62a4] font-semibold text-[#220814]'
                  : 'border-transparent text-[#8a7c82] hover:text-[#613d4e]'}`}>
              <img src={activeTab === tab.key ? folderLibraryActive : folderLibrary} alt="" className="h-4 w-4" />
              {tab.label}
              {activeTab === tab.key && !userStatsLoading && (
                <span className="rounded-full bg-[#fce8ef] px-1.5 text-[9px] font-semibold text-[#ef62a4] tabular-nums">
                  {tabPlanTotal(tab.key, userStats).toLocaleString()}
                </span>
              )}
            </button>
          ))}
        </div>
      </div>

      {/* Search + Pagination controls */}
      <div className="flex flex-wrap items-center gap-3">
        {/* Search */}
        <div className="relative">
          <input type="text" placeholder="Search by user ID, email, plan…"
            value={filters.search}
            onChange={(e) => setFilters({ search: e.target.value })}
            className="h-9 w-[280px] rounded-[10px] border border-[#F0F0F0] bg-[#FAFAFA] pl-3 pr-9 text-[12px] text-[#220814] placeholder:text-[#ac9ba3] focus:outline-none focus:border-[#ef62a4]"
          />
          <img src={searchIcon} alt="search"
            className="absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 pointer-events-none opacity-50" />
        </div>

        {/* Refresh */}
        <button type="button" onClick={handleRefresh}
          className="flex items-center gap-1.5 text-[11px] text-[#8a7c82] hover:text-[#ef62a4] transition-colors">
          <svg width="13" height="13" viewBox="0 0 24 24" fill="none">
            <path d="M1 4v6h6M23 20v-6h-6" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
            <path d="M20.49 9A9 9 0 0 0 5.64 5.64L1 10m22 4-4.64 4.36A9 9 0 0 1 3.51 15" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
          </svg>
          Refresh
        </button>

        {/* Pagination info + controls */}
        <div className="ml-auto flex items-center gap-2">
          {!isLoadingSubscribers && (
            <span className="text-[12px] text-[#8a7c82]">
              Page {filters.page} of {totalPages} ({total.toLocaleString()} subscribers)
            </span>
          )}
          <button type="button"
            disabled={filters.page <= 1 || isLoadingSubscribers}
            onClick={() => setFilters({ page: filters.page - 1 })}
            className="flex h-7 w-7 items-center justify-center rounded-[8px] border border-[#ebe7e9] bg-white text-[#8a7c82] hover:bg-[#fafafa] disabled:opacity-40">
            <svg width="14" height="14" viewBox="0 0 16 16" fill="none">
              <path d="M10 12L6 8L10 4" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
            </svg>
          </button>
          <button type="button"
            disabled={filters.page >= totalPages || isLoadingSubscribers}
            onClick={() => setFilters({ page: filters.page + 1 })}
            className="flex h-7 w-7 items-center justify-center rounded-[8px] border border-[#ebe7e9] bg-white text-[#8a7c82] hover:bg-[#fafafa] disabled:opacity-40">
            <svg width="14" height="14" viewBox="0 0 16 16" fill="none">
              <path d="M6 12L10 8L6 4" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
            </svg>
          </button>
        </div>
      </div>

      {/* Subscribers Table */}
      <div className="rounded-[12px] border border-[#ebe7e9] bg-white">
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead>
              <tr className="border-b border-[#ebe7e9] bg-[#fafafa]">
                <th className="w-10 px-3 py-2.5" />
                <th className="px-4 py-2.5 text-left text-[11px] font-medium text-[#8a7c82]">User</th>
                <th className="px-4 py-2.5 text-left text-[11px] font-medium text-[#8a7c82]">Plan</th>
                <th className="px-4 py-2.5 text-left text-[11px] font-medium text-[#8a7c82]">Period</th>
                <th className="px-4 py-2.5 text-left text-[11px] font-medium text-[#8a7c82]">Amount</th>
                <th className="px-4 py-2.5 text-left text-[11px] font-medium text-[#8a7c82]">Start</th>
                <th className="px-4 py-2.5 text-left text-[11px] font-medium text-[#8a7c82]">Expires</th>
                <th className="px-4 py-2.5 text-left text-[11px] font-medium text-[#8a7c82]">Status</th>
              </tr>
            </thead>
            <tbody>
              {isLoadingSubscribers ? (
                <tr>
                  <td colSpan={8} className="py-12 text-center">
                    <div className="flex justify-center"><Spinner /></div>
                    <p className="mt-2 text-[12px] text-[#8a7c82]">Loading subscribers…</p>
                  </td>
                </tr>
              ) : subsError ? (
                <tr>
                  <td colSpan={8} className="py-10 text-center">
                    <p className="text-[13px] text-red-500">{subsError}</p>
                    <button type="button" onClick={refreshSubscribers}
                      className="mt-2 rounded-[8px] border border-[#ebe7e9] px-4 py-1.5 text-[12px] text-[#220814] hover:bg-[#fafafa]">
                      Try again
                    </button>
                  </td>
                </tr>
              ) : subscribers.length === 0 ? (
                <tr>
                  <td colSpan={8} className="py-12 text-center">
                    <p className="text-[14px] font-semibold text-[#220814]">
                      {filters.search ? 'No results found' : 'No subscribers yet'}
                    </p>
                    <p className="mt-1 text-[12px] text-[#8a7c82]">
                      {filters.search
                        ? `No subscribers match "${filters.search}"`
                        : 'Subscription data will appear here once users subscribe.'}
                    </p>
                  </td>
                </tr>
              ) : (
                subscribers.map((sub) => (
                  <SubscriberRow
                    key={sub.userId}
                    sub={sub}
                    isExpanded={expandedUserId === sub.userId}
                    history={expandedUserId === sub.userId ? userHistory : []}
                    isLoadingHistory={expandedUserId === sub.userId && isLoadingHistory}
                    onRowClick={handleRowClick}
                  />
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Bottom pagination */}
      {totalPages > 1 && !isLoadingSubscribers && (
        <div className="flex items-center justify-between">
          <span className="text-[12px] text-[#8a7c82]">
            Showing {((filters.page - 1) * 50) + 1}–{Math.min(filters.page * 50, total)} of {total.toLocaleString()}
          </span>
          <div className="flex items-center gap-1">
            {Array.from({ length: Math.min(7, totalPages) }, (_, i) => {
              let p = i + 1
              if (totalPages > 7) {
                if (filters.page <= 4) p = i + 1
                else if (filters.page >= totalPages - 3) p = totalPages - 6 + i
                else p = filters.page - 3 + i
              }
              return (
                <button key={p} type="button"
                  onClick={() => setFilters({ page: p })}
                  className={`flex h-7 w-7 items-center justify-center rounded-[6px] text-[12px] transition-colors
                    ${filters.page === p
                      ? 'bg-[#ef62a4] font-semibold text-white'
                      : 'border border-[#ebe7e9] bg-white text-[#8a7c82] hover:bg-[#fafafa]'}`}>
                  {p}
                </button>
              )
            })}
          </div>
        </div>
      )}
    </div>
  )
}

/* ── Subscriber Row (with expandable history) ─────────────────────── */
function SubscriberRow({
  sub,
  isExpanded,
  history,
  isLoadingHistory,
  onRowClick,
}: {
  sub: Subscriber
  isExpanded: boolean
  history: Subscriber[]
  isLoadingHistory: boolean
  onRowClick: (userId: string) => void
}) {
  const expired = isExpired(sub)

  return (
    <>
      <tr
        onClick={() => onRowClick(sub.userId)}
        className={`cursor-pointer border-b border-[#ebe7e9] transition-colors hover:bg-[#fafafa] ${isExpanded ? 'bg-[#fff8fc]' : ''}`}
      >
        {/* Chevron */}
        <td className="px-3 py-2.5 text-center">
          <svg width="14" height="14" viewBox="0 0 16 16" fill="none"
            className={`transition-transform ${isExpanded ? 'rotate-180' : ''} text-[#8a7c82]`}>
            <path d="M4 6L8 10L12 6" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
          </svg>
        </td>
        {/* User */}
        <td className="px-4 py-2.5">
          <div className="flex items-center gap-2.5">
            <Avatar src={sub.userAvatar} name={displayName(sub)} size={8} />
            <div>
              <p className="text-[12px] font-medium text-[#220814]">{displayName(sub)}</p>
              <p className="text-[10px] text-[#8a7c82]">
                {sub.userEmail || `ID: ${sub.userId.slice(0, 12)}…`}
              </p>
            </div>
          </div>
        </td>
        <td className="px-4 py-2.5"><PlanBadge plan={sub.planType} /></td>
        <td className="px-4 py-2.5 text-[11px] capitalize text-[#613d4e]">{sub.planPeriod || '—'}</td>
        <td className="px-4 py-2.5 text-[11px] font-semibold text-[#220814]">{sub.planAmount}</td>
        <td className="px-4 py-2.5 text-[11px] text-[#613d4e]">{formatDate(sub.startDate)}</td>
        <td className="px-4 py-2.5 text-[11px] text-[#613d4e]">{formatDate(sub.endDate)}</td>
        <td className="px-4 py-2.5">
          {expired ? (
            <span className="rounded-full bg-[#fee2e2] px-2 py-0.5 text-[9px] font-semibold text-[#ef4444]">Expired</span>
          ) : (
            <span className="rounded-full bg-[#d4f4dd] px-2 py-0.5 text-[9px] font-semibold text-[#0e9348]">Active</span>
          )}
        </td>
      </tr>

      {/* Expanded: subscription history */}
      {isExpanded && (
        <tr className="border-b border-[#ebe7e9] bg-[#fffbfd]">
          <td colSpan={8} className="px-6 py-3">
            <p className="mb-2 text-[11px] font-semibold text-[#8a7c82] uppercase tracking-wide">
              Subscription History
            </p>
            {isLoadingHistory ? (
              <div className="flex items-center gap-2 py-2">
                <svg className="h-4 w-4 animate-spin text-[#ef62a4]" viewBox="0 0 24 24" fill="none">
                  <circle cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="3" strokeDasharray="32" strokeDashoffset="12" />
                </svg>
                <span className="text-[12px] text-[#8a7c82]">Loading history…</span>
              </div>
            ) : history.length === 0 ? (
              <p className="text-[12px] text-[#8a7c82]">No history entries found.</p>
            ) : (
              <div className="space-y-1">
                {history.map((h, i) => (
                  <div key={h.historyId ?? i}
                    className="flex flex-wrap items-center gap-3 rounded-[8px] bg-white px-3 py-2 text-[11px]">
                    <span className="font-semibold text-[#220814]">{h.action || 'event'}</span>
                    <PlanBadge plan={h.planType} />
                    <span className="text-[#613d4e]">{h.planAmount} / {h.planPeriod || '—'}</span>
                    <span className="text-[#8a7c82]">{formatDate(h.startDate)} → {formatDate(h.endDate)}</span>
                    <span className="ml-auto text-[#8a7c82]">{formatDate(h.createdAt)}</span>
                  </div>
                ))}
              </div>
            )}
          </td>
        </tr>
      )}
    </>
  )
}
