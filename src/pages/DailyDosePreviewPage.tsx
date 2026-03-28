import { useNavigate } from 'react-router-dom'
import { useDailyDose } from '../context/DailyDoseContext'
import { useState } from 'react'
import EditBoostModal from '../components/dailyDose/EditBoostModal'
import NewBoostModal from '../components/dailyDose/NewBoostModal'
import type { DailyDose } from '../types/dailyDose'

const DAYS_OF_WEEK = ['SUN', 'MON', 'TUE', 'WED', 'THU', 'FRI', 'SAT']
const MONTH_NAMES = [
  'January',
  'February',
  'March',
  'April',
  'May',
  'June',
  'July',
  'August',
  'September',
  'October',
  'November',
  'December',
]

export default function DailyDosePreviewPage() {
  const navigate = useNavigate()
  const { getDosesForMonth, selectedMonth, selectedYear, setSelectedMonth } = useDailyDose()
  const [editingDose, setEditingDose] = useState<DailyDose | null>(null)
  const [isNewBoostOpen, setIsNewBoostOpen] = useState(false)
  const [showMonthDropdown, setShowMonthDropdown] = useState(false)

  const doses = getDosesForMonth(selectedMonth, selectedYear)
  
  // Get all days in the selected month
  const daysInMonth = new Date(selectedYear, selectedMonth + 1, 0).getDate()
  const allDays = Array.from({ length: daysInMonth }, (_, i) => i + 1)

  const getDayOfWeek = (day: number): string => {
    const date = new Date(selectedYear, selectedMonth, day)
    return DAYS_OF_WEEK[date.getDay()]
  }

  return (
    <div className="min-h-screen space-y-6">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center md:justify-between">
        <div className="flex items-center justify-between md:justify-start gap-3">
      <div className="flex items-center gap-3">
      <button
            type="button"
            onClick={() => navigate('/daily-dose')}
            className="flex h-9 w-9 items-center justify-center text-[#220814] transition-colors hover:bg-[#fafafa]"
          >
 <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none">
  <path d="M5 12L20 11.9998" stroke="#141B34" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/>
  <path d="M9 7L4.70711 11.2929C4.37377 11.6262 4.20711 11.7929 4.20711 12C4.20711 12.2071 4.37377 12.3738 4.70711 12.7071L9 17" stroke="#141B34" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/>
</svg>
          </button>
          <h1 className="text-[14px] font-medium text-[#220814]">Daily Dose • Full preview</h1>
      </div>
          <button
            type="button"
            onClick={() => setIsNewBoostOpen(true)}
            className="flex md:hidden h-[32px] items-center gap-2 rounded-[8px] bg-linear-to-br from-[#ef62a4] to-[#fc298c] px-3 text-[13px] font-medium text-white transition-opacity hover:opacity-90"
          >
            <span>New Boost</span>
            <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
              <path
                d="M8 3V13M3 8H13"
                stroke="currentColor"
                strokeWidth="1.5"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
          </button>
        </div>
  
        <div className="flex items-center gap-2 mt-4 md:mt-0">
          {/* Month Dropdown */}
          <div className="relative">
            <button
              type="button"
              onClick={() => setShowMonthDropdown(!showMonthDropdown)}
              className="flex h-[32px] items-center gap-2 rounded-[8px] border border-[#ebe7e9] bg-white px-3 text-[13px] text-[#220814] transition-colors hover:bg-[#fafafa]"
            >
              <span>Month</span>
              <svg
                width="16"
                height="16"
                viewBox="0 0 16 16"
                fill="none"
                className={`transition-transform ${showMonthDropdown ? 'rotate-180' : ''}`}
              >
                <path
                  d="M4 6L8 10L12 6"
                  stroke="currentColor"
                  strokeWidth="1.5"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </svg>
            </button>

            {showMonthDropdown && (
              <div className="absolute md:right-0 -right-18 top-full z-10 mt-1 w-[160px] rounded-[8px] border border-[#ebe7e9] bg-white py-1 shadow-lg">
                {MONTH_NAMES.map((month, index) => (
                  <button
                    key={month}
                    type="button"
                    onClick={() => {
                      setSelectedMonth(index)
                      setShowMonthDropdown(false)
                    }}
                    className={`w-full px-3 py-2 text-left text-[13px] transition-colors hover:bg-[#fafafa] ${
                      index === selectedMonth ? 'bg-[#fff8fc] text-[#ef62a4]' : 'text-[#220814]'
                    }`}
                  >
                    {month}
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Date Display */}
          <div className="flex h-[32px] items-center gap-2 rounded-[8px] border border-[#ebe7e9] bg-white px-3 text-[13px] text-[#220814]">
            <span>Thursday, August 22, 2024</span>
            <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
              <path
                d="M4 6L8 10L12 6"
                stroke="currentColor"
                strokeWidth="1.5"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
          </div>

          {/* New Boost Button */}
          <button
  type="button"
  onClick={() => setIsNewBoostOpen(true)}
  className="hidden md:flex h-[32px] items-center gap-2 rounded-[8px] bg-linear-to-br from-[#ef62a4] to-[#fc298c] px-3 text-[13px] font-medium text-white transition-opacity"
>
  <span>New Boost</span>
  <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
    <path
      d="M8 3V13M3 8H13"
      stroke="currentColor"
      strokeWidth="1.5"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  </svg>
</button>
        </div>
      </div>

      {/* Daily Doses List */}
      <div className="space-y-3">
        {allDays.map((day) => {
          const dose = doses.find((d) => d.day === day)
          const dayOfWeek = getDayOfWeek(day)

          if (dose) {
            return (
              <div
                key={day}
                className="group flex items-start gap-4 rounded-[12px] border border-[#ebe7e9] bg-white p-4 transition-all hover:border-[#ef62a4] hover:shadow-sm"
              >
                {/* Date */}
                <div className="flex shrink-0 flex-col items-center">
                  <span className="text-[10px] font-medium text-[#8a7c82]">{dayOfWeek}</span>
                  <span className="text-[20px] font-bold text-[#220814]">{day}</span>
                </div>

                {/* Image */}
                <div className="h-[80px] w-[80px] shrink-0 overflow-hidden rounded-[12px] bg-gradient-to-br from-[#ef62a4] to-[#fc298c]">
                  {dose.imageUrl ? (
                    <img
                      src={dose.imageUrl}
                      alt={dose.title}
                      className="h-full w-full object-cover"
                    />
                  ) : (
                    <div className="flex h-full w-full items-center justify-center">
                      <svg width="32" height="32" viewBox="0 0 32 32" fill="none">
                        <path
                          d="M16 8V24M8 16H24"
                          stroke="white"
                          strokeWidth="2"
                          strokeLinecap="round"
                          strokeLinejoin="round"
                        />
                      </svg>
                    </div>
                  )}
                </div>

                {/* Content */}
                <div className="min-w-0 flex-1">
                  <p className="text-[14px] leading-relaxed text-[#220814]">{dose.description}</p>
                </div>

                {/* Edit Button */}
                <button
                  type="button"
                  onClick={() => setEditingDose(dose)}
                  className="shrink-0 text-[#8a7c82] opacity-0 transition-all hover:text-[#ef62a4] group-hover:opacity-100"
                >
                  <svg width="20" height="20" viewBox="0 0 20 20" fill="none">
                    <path
                      d="M14.1667 2.49993C14.3856 2.28106 14.6454 2.10744 14.9314 1.98899C15.2173 1.87054 15.5238 1.80957 15.8334 1.80957C16.1429 1.80957 16.4494 1.87054 16.7353 1.98899C17.0213 2.10744 17.2811 2.28106 17.5 2.49993C17.7189 2.7188 17.8925 2.97863 18.011 3.2646C18.1294 3.55057 18.1904 3.85706 18.1904 4.16659C18.1904 4.47612 18.1294 4.78262 18.011 5.06859C17.8925 5.35455 17.7189 5.61439 17.5 5.83326L6.25002 17.0833L1.66669 18.3333L2.91669 13.7499L14.1667 2.49993Z"
                      stroke="currentColor"
                      strokeWidth="1.5"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    />
                  </svg>
                </button>
              </div>
            )
          }

          // Empty slot
          return (
            <div
              key={day}
              className="flex items-center gap-4 rounded-[12px] border border-dashed border-[#ebe7e9] bg-[#fafafa] p-4"
            >
              {/* Date */}
              <div className="flex shrink-0 flex-col items-center">
                <span className="text-[10px] font-medium text-[#8a7c82]">{dayOfWeek}</span>
                <span className="text-[20px] font-bold text-[#220814]">{day}</span>
              </div>

              {/* Empty State */}
              <button
                type="button"
                onClick={() => setIsNewBoostOpen(true)}
                className="flex flex-1 items-center justify-center gap-2 py-4 text-[13px] text-[#8a7c82] transition-colors hover:text-[#ef62a4]"
              >
                <svg width="20" height="20" viewBox="0 0 20 20" fill="none">
                  <path
                    d="M10 4V16M4 10H16"
                    stroke="currentColor"
                    strokeWidth="1.5"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                </svg>
                <span>Add dose</span>
              </button>
            </div>
          )
        })}
      </div>

      {/* Modals */}
      <EditBoostModal isOpen={!!editingDose} onClose={() => setEditingDose(null)} dose={editingDose} />
      <NewBoostModal isOpen={isNewBoostOpen} onClose={() => setIsNewBoostOpen(false)} />
    </div>
  )
}
