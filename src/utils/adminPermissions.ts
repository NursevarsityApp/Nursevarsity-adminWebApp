import type { Admin, AdminPermissions } from '../types/admin'

export const EMPTY_PERMISSIONS: AdminPermissions = {
  dashboard: false,
  users: false,
  dailyDose: false,
  questionBank: false,
  studyMaterial: false,
  lounge: false,
  subscriptions: false,
  storiesUpdate: false,
  support: false,
}

/** Merge stored permissions with defaults (older DB rows may omit keys). */
export function normalizePermissions(admin: Admin | null): AdminPermissions {
  if (!admin?.permissions) return { ...EMPTY_PERMISSIONS }
  return { ...EMPTY_PERMISSIONS, ...admin.permissions }
}

export function isSuperAdmin(admin: Admin | null): boolean {
  return admin?.role === 'Super Admin'
}

const ROUTE_PERM: Array<{ prefix: string; key: keyof AdminPermissions }> = [
  { prefix: '/dashboard', key: 'dashboard' },
  { prefix: '/users', key: 'users' },
  { prefix: '/daily-dose', key: 'dailyDose' },
  { prefix: '/question-bank', key: 'questionBank' },
  { prefix: '/study-material', key: 'studyMaterial' },
  { prefix: '/lounge', key: 'lounge' },
  { prefix: '/subscriptions', key: 'subscriptions' },
  { prefix: '/stories', key: 'storiesUpdate' },
  { prefix: '/support', key: 'support' },
]

/** First navigable section for limited admins (sidebar order). */
export function getFirstAccessibleSectionPath(admin: Admin | null): string | null {
  if (!admin || isSuperAdmin(admin)) return null
  const p = normalizePermissions(admin)
  for (const { prefix, key } of ROUTE_PERM) {
    if (p[key]) return prefix
  }
  return null
}

/** Where to send the user right after login. */
export function getDefaultLandingPath(admin: Admin): string {
  if (isSuperAdmin(admin)) return '/dashboard'
  return getFirstAccessibleSectionPath(admin) ?? '/settings'
}

/**
 * Whether the admin may open this pathname (settings always; Admins only for Super Admin).
 */
export function canAccessRoute(admin: Admin | null, pathname: string): boolean {
  if (!admin) return false
  if (isSuperAdmin(admin)) return true

  const path = pathname.split('?')[0] || ''

  if (path === '/settings' || path.startsWith('/settings/')) return true

  if (path === '/admins' || path.startsWith('/admins/')) return false

  for (const { prefix, key } of ROUTE_PERM) {
    if (path === prefix || path.startsWith(`${prefix}/`)) {
      return normalizePermissions(admin)[key]
    }
  }

  return false
}
