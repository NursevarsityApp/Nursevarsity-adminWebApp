import type { UserStats } from '../types/users'
import type { StatCardData } from '../types/dashboard'

const EM = '—'

/**
 * Dashboard Users/Subscriptions cards use the same source as the Users sidebar:
 * GET /users/admin/stats (Postgres `Nurse-users`, `selected_plan` → planType).
 * Subscription-history totals in DynamoDB can differ; we do not use them here.
 */
export function buildDashboardStatCards(users: UserStats | null): StatCardData[] {
  const fmt = (n: number) => n.toLocaleString()
  const plus = (n: number) => `+${n.toLocaleString()}`

  if (!users) {
    return [
      { title: 'All Users', total: EM, newToday: EM, activeNow: EM },
      { title: 'Basic Users', total: EM, newToday: EM, activeNow: EM },
      { title: 'Enhanced Users', total: EM, newToday: EM, activeNow: EM },
      { title: 'Comprehensive Users', total: EM, newToday: EM, activeNow: EM },
    ]
  }

  return [
    {
      title: 'All Users',
      total: fmt(users.total),
      newToday: plus(users.newToday),
      activeNow: fmt(users.onlineCount),
    },
    {
      title: 'Basic Users',
      total: fmt(users.basicCount),
      newToday: EM,
      activeNow: EM,
    },
    {
      title: 'Enhanced Users',
      total: fmt(users.enhancedCount),
      newToday: EM,
      activeNow: EM,
    },
    {
      title: 'Comprehensive Users',
      total: fmt(users.comprehensiveCount),
      newToday: EM,
      activeNow: EM,
    },
  ]
}
