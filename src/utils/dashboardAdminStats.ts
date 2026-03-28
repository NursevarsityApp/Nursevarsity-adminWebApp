import type { Admin, AdminRole } from '../types/admin'
import type { AdminStatData } from '../types/dashboard'

const ROLE_ORDER: AdminRole[] = ['General Admin', 'Super Admin', 'Management Admin', 'Custom']

function displayRoleLabel(admin: Admin): string {
  switch (admin.role) {
    case 'Super Admin':
      return 'Supr. Admin'
    case 'Management Admin':
      return 'Mgmt. Admin'
    case 'General Admin':
      return 'General Admin'
    case 'Custom':
      return admin.customRoleName?.trim() || 'Custom'
    default:
      return admin.role
  }
}

/**
 * Aggregates admin counts by role for the dashboard Admins card.
 * Uses the same display labels as the original mock (Supr. / Mgmt.).
 */
export function aggregateAdminStatsForDashboard(admins: Admin[]): AdminStatData[] {
  const buckets = new Map<string, { total: number; online: number; sort: number }>()

  for (const a of admins) {
    const label = displayRoleLabel(a)
    const prev = buckets.get(label) ?? {
      total: 0,
      online: 0,
      sort: ROLE_ORDER.indexOf(a.role) >= 0 ? ROLE_ORDER.indexOf(a.role) : 99,
    }
    prev.total += 1
    if (a.status === 'Online') prev.online += 1
    buckets.set(label, prev)
  }

  const entries = [...buckets.entries()].sort((a, b) => {
    const sa = a[1].sort
    const sb = b[1].sort
    if (sa !== sb) return sa - sb
    return a[0].localeCompare(b[0])
  })

  if (entries.length === 0) {
    return [
      { role: 'General Admin', total: '0', activeNow: '0' },
      { role: 'Supr. Admin', total: '0', activeNow: '0' },
      { role: 'Mgmt. Admin', total: '0', activeNow: '0' },
    ]
  }

  return entries.map(([role, { total, online }]) => ({
    role,
    total: String(total),
    activeNow: String(online),
  }))
}
