export interface DailyDose {
  id: string
  date: string // ISO date string (YYYY-MM-DD)
  day: number // Day of month (1-31)
  title: string
  description: string
  month: number // 0-11 (JavaScript month index)
  year: number
  repeatMonthly: boolean
  completed?: boolean
  imageUrl?: string
  createdAt: string
  updatedAt: string
}

export interface DailyDoseFormData {
  date: string
  title: string
  description: string
  /** Stored https URL (e.g. from S3 after upload). */
  imageUrl?: string
}

export interface MonthYear {
  month: number
  year: number
}
