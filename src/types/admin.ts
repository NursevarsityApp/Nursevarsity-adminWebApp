export type AdminRole = 'Super Admin' | 'General Admin' | 'Management Admin' | 'Custom'

export type AdminStatus = 'Online' | 'Offline' | 'Suspended'

export interface AdminPermissions {
  dashboard: boolean
  users: boolean
  dailyDose: boolean
  questionBank: boolean
  studyMaterial: boolean
  lounge: boolean
  subscriptions: boolean
  storiesUpdate: boolean
  support: boolean
}

export interface Admin {
  id: string
  name: string
  email: string
  phone: string
  location: string
  role: AdminRole
  customRoleName?: string
  status: AdminStatus
  avatar: string
  permissions: AdminPermissions
}

export interface AdminStats {
  role: string
  total: number
  online: number
}

export interface AddAdminFormData {
  name: string
  email: string
  role: AdminRole
  customRoleName?: string
  permissions: AdminPermissions
}
