export type UserSubscription = 'Basic' | 'Enhanced' | 'Comprehensive'
export type UserSegment = 'all' | 'basic' | 'enhanced' | 'comprehensive'

export interface UserRecord {
  id: string                          // PostgreSQL _id as string
  name: string                        // first_name + last_name
  email: string
  username: string                    // user_name
  subscription: UserSubscription
  userType: string
  gender: 'Male' | 'Female' | 'Prefer not to say'
  location: string                    // country + state
  educationLevel: string
  phoneNumber: string
  joinedAt: string                    // formatted created_at
  accountStatus: 'Active' | 'Suspended' | 'Deleted'
  imageUrl: string
  status: 'online' | 'offline'
  isDeleted: boolean                  // true when account_status = 'admin_deleted'
  // Raw fields for the edit form
  firstName: string
  lastName: string
  country: string
  state: string
}

export interface UserStats {
  total: number
  onlineCount: number
  activeCount: number
  inactiveCount: number
  deletedCount: number
  femaleCount: number
  maleCount: number
  preferNotSayCount: number
  newToday: number
  basicCount: number
  enhancedCount: number
  comprehensiveCount: number
  basicFemaleCount: number
  basicMaleCount: number
  basicPreferNotSayCount: number
  enhancedFemaleCount: number
  enhancedMaleCount: number
  enhancedPreferNotSayCount: number
  comprehensiveFemaleCount: number
  comprehensiveMaleCount: number
  comprehensivePreferNotSayCount: number
}

export interface SegmentStats {
  title: string
  totalUsers: string
  newUsers: string
  liveRate: string
  activeRate: string
  inactiveRate: string
  deletedCount: string
  femaleCount: string
  maleCount: string
  preferNotSayCount: string
}

export interface SubscriptionHistoryItem {
  id: string
  plan: string
  period: string
  amount: string
  paymentPlatform: string
  expiresAt: string
  isCurrent?: boolean
}
