import type { SupportTicket, SupportStats } from '../types/support'

export const supportStatsData: SupportStats[] = [
  {
    plan: 'All plans',
    total: 12,
    newToday: 6,
    newTodayIncrease: 0,
  },
  {
    plan: 'Basic',
    total: 8,
    newToday: 2,
    newTodayIncrease: 1,
  },
  {
    plan: 'Enhanced',
    total: 3,
    newToday: 3,
    newTodayIncrease: 1,
  },
  {
    plan: 'Comprehensive',
    total: 1,
    newToday: 3,
    newTodayIncrease: 2,
  },
]

export const sampleSupportTickets: SupportTicket[] = [
  {
    id: 'ticket-1',
    name: 'Mr. Jackie Corwin',
    email: 'Jackei@gmail.com',
    ticketTitle: 'Unable to sign up',
    dateLodged: 'Fri, Aug 18, 2023\n03:32:34 GMT+0100',
    status: 'open',
    plan: 'Basic',
  },
  {
    id: 'ticket-2',
    name: 'Mr. Jackie Corwin',
    email: 'Jackei@gmail.com',
    ticketTitle: '404 error',
    dateLodged: 'Fri, Aug 18, 2023\n03:32:34 GMT+0100',
    status: 'open',
    plan: 'Enhanced',
  },
  {
    id: 'ticket-3',
    name: 'Mr. Jackie Corwin',
    email: 'Jackei@gmail.com',
    ticketTitle: 'Email not valid',
    dateLodged: 'Fri, Aug 18, 2023\n03:32:34 GMT+0100',
    status: 'open',
    plan: 'All plans',
  },
  {
    id: 'ticket-4',
    name: 'Mr. Jackie Corwin',
    email: 'Jackei@gmail.com',
    ticketTitle: 'Invalid phone number',
    dateLodged: 'Fri, Aug 18, 2023\n03:32:34 GMT+0100',
    status: 'pending',
    plan: 'Comprehensive',
  },
  {
    id: 'ticket-5',
    name: 'Mr. Jackie Corwin',
    email: 'Jackei@gmail.com',
    ticketTitle: 'Username not found',
    dateLodged: 'Fri, Aug 18, 2023\n03:32:34 GMT+0100',
    status: 'open',
    plan: 'Basic',
  },
  {
    id: 'ticket-6',
    name: 'Mr. Jackie Corwin',
    email: 'Jackei@gmail.com',
    ticketTitle: 'Password Error',
    dateLodged: 'Fri, Aug 18, 2023\n03:32:34 GMT+0100',
    status: 'open',
    plan: 'Enhanced',
  },
]
