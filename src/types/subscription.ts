export type SubscriptionPlan = 'Basic' | 'Enhanced' | 'Comprehensive'

/** Current subscription state per user (latest record, deduplicated by backend) */
export interface Subscriber {
  userId: string
  historyId: string
  planType: SubscriptionPlan | string
  planPeriod: string
  planAmount: number
  startDate: string
  endDate: string
  action: string
  createdAt: string
  timezone: string
  paymentIntent: string | null
  customerId: string | null
  // Optional user metadata (populated if caller embedded it when recording)
  userName?: string
  userEmail?: string
  userAvatar?: string
}

export interface PlanStatEntry {
  total: number
  newToday: number
}

export interface PlanStats {
  all: PlanStatEntry
  Basic: PlanStatEntry
  Enhanced: PlanStatEntry
  Comprehensive: PlanStatEntry
}

export interface SubscriptionFilters {
  plan: string  // '' | 'Basic' | 'Enhanced' | 'Comprehensive'
  search: string
  page: number
}
