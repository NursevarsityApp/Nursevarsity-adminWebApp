import type { UserRowData } from '../types/dashboard'
import type { UserRecord } from '../types/users'

export function userRecordToDashboardRow(r: UserRecord): UserRowData {
  const idNum = Number.parseInt(r.id, 10)
  return {
    id: Number.isFinite(idNum) ? idNum : 0,
    name: r.name.trim() || r.username || '—',
    subscription: r.subscription,
    userType: r.userType || '—',
    gender: r.gender,
    location: r.location || '—',
    education: r.educationLevel || '—',
    date: r.joinedAt,
  }
}
