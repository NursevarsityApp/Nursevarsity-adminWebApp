export type StatCardData = {
  title: string
  total: string
  newToday: string
  activeNow: string
}

export type AdminStatData = {
  role: string
  total: string
  activeNow: string
}

export type UserRowData = {
  id: number
  name: string
  subscription: 'Basic' | 'Enhanced' | 'Comprehensive'
  userType: string
  gender: string
  location: string
  education: string
  date: string
}

export type RecentUpdateData = {
  id: number
  title: string
  description: string
  timeAgo: string
}
