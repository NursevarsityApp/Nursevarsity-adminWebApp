export type TicketStatus = 'open' | 'closed' | 'pending'

export interface SupportTicket {
  id: string
  name: string
  email: string
  ticketTitle: string
  dateLodged: string
  status: TicketStatus
  plan: 'All plans' | 'Basic' | 'Enhanced' | 'Comprehensive'
}

export interface SupportStats {
  plan: string
  total: number
  newToday: number
  newTodayIncrease: number
}
