import { useMemo, useState, useEffect } from 'react'
import AdminsCard from '../components/dashboard/AdminsCard'
import RecentUpdatesPanel from '../components/dashboard/RecentUpdatesPanel'
import StatCard, { StatCardSkeleton } from '../components/dashboard/StatCard'
import UsersTable from '../components/dashboard/UsersTable'
import { getToken } from '../api/adminApi'
import { fetchUsers } from '../api/usersApi'
import { useAuth } from '../context/AuthContext'
import { useAdmins } from '../context/AdminContext'
import { mapUser, useUsers } from '../context/UsersContext'
import {recentUpdates } from '../data/dashboardData'
import { aggregateAdminStatsForDashboard } from '../utils/dashboardAdminStats'
import { buildDashboardStatCards } from '../utils/dashboardStatCards'
import {
  firstNameFromFullName,
  formatDashboardLongDate,
  greetingPhrase,
} from '../utils/dashboardGreeting'
import { userRecordToDashboardRow } from '../utils/dashboardUserRows'
import type { UserRowData } from '../types/dashboard'
import DailyDoseCard from '../components/dashboard/DailyDoseCard'
import { formatLocalDateKey } from '../utils/localCalendarDate'

const RECENT_USERS_LIMIT = 10

export default function DashboardPage() {
  const { currentAdmin } = useAuth()
  const { admins, isLoading: adminsLoading } = useAdmins()
  const { stats: userStats, isLoadingStats: userStatsLoading, statsError: userStatsError } =
    useUsers()

  const [recentRows, setRecentRows] = useState<UserRowData[]>([])
  const [recentLoading, setRecentLoading] = useState(true)
  const [recentError, setRecentError] = useState<string | null>(null)

  const [todayWire, setTodayWire] = useState(() => {
    const n = new Date()
    return { label: formatDashboardLongDate(n), iso: formatLocalDateKey(n) }
  })

  const adminStatsLive = useMemo(
    () => aggregateAdminStatsForDashboard(admins),
    [admins]
  )

  const statCardsLive = useMemo(() => buildDashboardStatCards(userStats), [userStats])

  const statsSectionLoading = userStatsLoading
  const statsSectionError = userStatsError

  useEffect(() => {
    const tick = () => {
      const n = new Date()
      setTodayWire({ label: formatDashboardLongDate(n), iso: formatLocalDateKey(n) })
    }
    tick()
    const id = window.setInterval(tick, 60_000)
    return () => window.clearInterval(id)
  }, [])

  useEffect(() => {
    if (!getToken()) {
      setRecentLoading(false)
      return
    }
    let cancelled = false
    ;(async () => {
      setRecentLoading(true)
      setRecentError(null)
      try {
        const res = await fetchUsers({ page: 1, limit: RECENT_USERS_LIMIT })
        if (cancelled) return
        const rows = res.users
          .filter((u) => u.account_status !== 'admin_deleted')
          .map(mapUser)
          .map(userRecordToDashboardRow)
        setRecentRows(rows)
      } catch (e) {
        if (!cancelled) {
          setRecentError(e instanceof Error ? e.message : 'Failed to load users')
          setRecentRows([])
        }
      } finally {
        if (!cancelled) setRecentLoading(false)
      }
    })()
    return () => {
      cancelled = true
    }
  }, [])

  return (
    <div className="space-y-2 md:space-y-2 bg-white">
      <section className="flex flex-col gap-3 lg:flex-row lg:items-end lg:justify-between">
        <div className="min-w-0 transition-opacity duration-300 ease-out">
          <h2 className="text-3xl font-semibold leading-tight text-[#220814]">
            {greetingPhrase()}, {firstNameFromFullName(currentAdmin?.name)}!
          </h2>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <span className="rounded-lg border border-[#ebe7e9] bg-white px-3 py-1.5 text-xs text-[#613d4e]">
            Today
          </span>
          <time
            dateTime={todayWire.iso}
            className="rounded-lg border border-[#ebe7e9] bg-white px-3 py-1.5 text-xs text-[#613d4e] tabular-nums"
          >
            {todayWire.label}
          </time>
        </div>
      </section>

      <section className="rounded-xl border border-[#ebe7e9] bg-white">
        <div className="mb-4 bg-[#FAFAFA] flex items-center justify-between px-3 py-2 rounded-t-xl">
          <h3 className="text-[12px] font-semibold text-[#220814]">Users/Subscriptions</h3>
        </div>
        {statsSectionError && !statsSectionLoading && (
          <p className="px-4 pb-2 text-[11px] text-red-600">
            {statsSectionError}
          </p>
        )}
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4 p-4 sm:divide-x sm:divide-gray-200">
          {statsSectionLoading
            ? Array.from({ length: 4 }, (_, i) => <StatCardSkeleton key={i} />)
            : statCardsLive.map((card) => <StatCard key={card.title} card={card} />)}
        </div>
      </section>

      <section className="grid grid-cols-1 gap-2 xl:grid-cols-[2fr_1fr]">
        <div className="grid grid-cols-1 gap-2 md:grid-cols-2">
          <AdminsCard admins={adminStatsLive} isLoading={adminsLoading} />
          {/* <EngagementChart values={engagementSeries} /> */}
          <DailyDoseCard />
        </div>
        <RecentUpdatesPanel updates={recentUpdates} />
      </section>

      <UsersTable
        rows={recentRows}
        isLoading={recentLoading}
        error={recentError}
        newTodayCount={userStats?.newToday ?? null}
      />
    </div>
  )
}
