import { createContext, useContext, useState, type ReactNode } from 'react'
import type { SupportTicket } from '../types/support'
import { sampleSupportTickets } from '../data/supportData'

interface SupportContextType {
  tickets: SupportTicket[]
  searchQuery: string
  setSearchQuery: (query: string) => void
  getTicketsByPlan: (plan: string) => SupportTicket[]
}

const SupportContext = createContext<SupportContextType | undefined>(undefined)

export function useSupport() {
  const context = useContext(SupportContext)
  if (!context) {
    throw new Error('useSupport must be used within SupportProvider')
  }
  return context
}

export function SupportProvider({ children }: { children: ReactNode }) {
  const [tickets] = useState<SupportTicket[]>(sampleSupportTickets)
  const [searchQuery, setSearchQuery] = useState('')

  const getTicketsByPlan = (plan: string) => {
    if (plan === 'All plans') {
      return tickets
    }
    return tickets.filter((ticket) => ticket.plan === plan)
  }

  return (
    <SupportContext.Provider
      value={{
        tickets,
        searchQuery,
        setSearchQuery,
        getTicketsByPlan,
      }}
    >
      {children}
    </SupportContext.Provider>
  )
}
