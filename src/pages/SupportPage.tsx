import { useState } from 'react'
import { useSupport } from '../context/SupportContext'
import { supportStatsData } from '../data/supportData'

export default function SupportPage() {
  const { tickets, searchQuery, setSearchQuery } = useSupport()
  const [showFilterDropdown, setShowFilterDropdown] = useState(false)

  const filteredTickets = tickets.filter(
    (ticket) =>
      ticket.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      ticket.email.toLowerCase().includes(searchQuery.toLowerCase()) ||
      ticket.ticketTitle.toLowerCase().includes(searchQuery.toLowerCase())
  )

  const formatDate = (dateStr: string) => {
    return dateStr.split('\n')
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <h1 className="text-[23px] font-semibold text-[#220814]">Support</h1>
      </div>

      {/* In-App Support Section */}
      <div>
        <h2 className="mb-4 text-[16px] font-medium text-[#220814]">In-App Support</h2>
        
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-4">
          {supportStatsData.map((stat) => (
            <div
              key={stat.plan}
              className="rounded-[12px] border border-[#ebe7e9] bg-white p-4"
            >
              {/* Plan Name & New Today */}
              <div className="mb-3 flex items-center justify-between">
                <span className="text-[13px] text-[#8a7c82]">{stat.plan}</span>
                <div className="flex items-center gap-1 text-[11px]">
                  <span className="text-[#8a7c82]">New today</span>
                </div>
              </div>

              {/* Total & New Counts */}
              <div className="flex items-center justify-between">
                <h3 className="text-[32px] font-bold text-[#220814]">{stat.total}</h3>
                <div className="flex items-center gap-2">
                  {/* New Today Count with Icon */}
                  <div className="flex items-center gap-1">
                    <div
                      className={`flex h-5 w-5 items-center justify-center rounded-full ${
                        stat.newTodayIncrease > 0 ? 'bg-[#ff2727]' : 'bg-[#0e9348]'
                      }`}
                    >
                      <svg width="12" height="12" viewBox="0 0 12 12" fill="none">
                        <path
                          d="M6 3V9M3 6H9"
                          stroke="white"
                          strokeWidth="1.5"
                          strokeLinecap="round"
                          strokeLinejoin="round"
                        />
                      </svg>
                    </div>
                    <span
                      className={`text-[16px] font-semibold ${
                        stat.newTodayIncrease > 0 ? 'text-[#ff2727]' : 'text-[#0e9348]'
                      }`}
                    >
                      {stat.newToday}
                    </span>
                  </div>

                  {/* Increase Indicator */}
                  {stat.newTodayIncrease > 0 && (
                    <div className="flex items-center gap-1">
                      <div className="flex h-5 w-5 items-center justify-center rounded-full bg-[#ff2727]">
                        <svg width="12" height="12" viewBox="0 0 12 12" fill="none">
                          <circle cx="6" cy="6" r="1" fill="white" />
                        </svg>
                      </div>
                      <span className="text-[16px] font-semibold text-[#ff2727]">
                        {stat.newTodayIncrease}
                      </span>
                    </div>
                  )}
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Filter Button */}
      <div className="flex items-center justify-between">
        <div className="relative">
          <button
            type="button"
            onClick={() => setShowFilterDropdown(!showFilterDropdown)}
            className="flex h-[32px] items-center gap-2 rounded-[8px] border border-[#ebe7e9] bg-white px-3 text-[13px] text-[#220814] transition-colors hover:bg-[#fafafa]"
          >
            <svg width="20" height="20" viewBox="0 0 20 20" fill="none">
              <path
                d="M4 6H16M6 10H14M8 14H12"
                stroke="currentColor"
                strokeWidth="1.5"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
            <span>Filter</span>
          </button>

          {showFilterDropdown && (
            <div className="absolute left-0 top-full z-10 mt-1 w-[160px] rounded-[8px] border border-[#ebe7e9] bg-white py-1 shadow-lg">
              <button
                type="button"
                onClick={() => {
                  setSearchQuery('')
                  setShowFilterDropdown(false)
                }}
                className="w-full px-3 py-2 text-left text-[13px] text-[#220814] transition-colors hover:bg-[#fafafa]"
              >
                All Tickets
              </button>
              <button
                type="button"
                onClick={() => setShowFilterDropdown(false)}
                className="w-full px-3 py-2 text-left text-[13px] text-[#220814] transition-colors hover:bg-[#fafafa]"
              >
                Open
              </button>
              <button
                type="button"
                onClick={() => setShowFilterDropdown(false)}
                className="w-full px-3 py-2 text-left text-[13px] text-[#220814] transition-colors hover:bg-[#fafafa]"
              >
                Closed
              </button>
            </div>
          )}
        </div>
      </div>

      {/* General Support Table */}
      <div className="overflow-hidden rounded-[12px] border border-[#ebe7e9] bg-white">
        {/* Table Header */}
        <div className="flex items-center justify-between border-b border-[#ebe7e9] px-6 py-4">
          <div className="flex items-center gap-2">
            <h3 className="text-[16px] font-medium text-[#220814]">General Support</h3>
            <span className="text-[14px] text-[#8a7c82]">22</span>
          </div>
          <button
            type="button"
            className="text-[13px] font-medium text-[#ef62a4] transition-colors hover:text-[#fc298c]"
          >
            See all Ticket
          </button>
        </div>

        {/* Table */}
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead>
              <tr className="border-b border-[#ebe7e9] bg-[#fafafa]">
                <th className="px-6 py-3 text-left text-[13px] font-medium text-[#8a7c82]">
                  Name
                </th>
                <th className="px-6 py-3 text-left text-[13px] font-medium text-[#8a7c82]">
                  Email Address
                </th>
                <th className="px-6 py-3 text-left text-[13px] font-medium text-[#8a7c82]">
                  Ticket Title
                </th>
                <th className="px-6 py-3 text-left text-[13px] font-medium text-[#8a7c82]">
                  Date Lodged
                </th>
                <th className="px-6 py-3 text-left text-[13px] font-medium text-[#8a7c82]">
                  Action
                </th>
              </tr>
            </thead>
            <tbody>
              {filteredTickets.map((ticket) => {
                const [dateLine1, dateLine2] = formatDate(ticket.dateLodged)
                return (
                  <tr
                    key={ticket.id}
                    className="border-b border-[#ebe7e9] transition-colors hover:bg-[#fafafa]"
                  >
                    <td className="px-6 py-4 text-[13px] text-[#220814]">{ticket.name}</td>
                    <td className="px-6 py-4 text-[13px] text-[#220814]">{ticket.email}</td>
                    <td className="px-6 py-4 text-[13px] text-[#220814]">{ticket.ticketTitle}</td>
                    <td className="px-6 py-4 text-[13px] text-[#8a7c82]">
                      <div className="flex flex-col">
                        <span>{dateLine1}</span>
                        <span>{dateLine2}</span>
                      </div>
                    </td>
                    <td className="px-6 py-4">
                      <button
                        type="button"
                        className="text-[13px] font-medium text-[#ef62a4] transition-colors hover:text-[#fc298c]"
                      >
                        View ticket
                      </button>
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  )
}
