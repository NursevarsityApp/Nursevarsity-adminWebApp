import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useDailyDose } from '../context/DailyDoseContext'
import NewBoostModal from '../components/dailyDose/NewBoostModal'
import EditBoostModal from '../components/dailyDose/EditBoostModal'
import type { DailyDose } from '../types/dailyDose'
import Book from '../assets/images/book.png'

const DAYS_OF_WEEK = ['SUN', 'MON', 'TUE', 'WED', 'THUR', 'FRI', 'SAT']
const DAYS_OF_WEEK_SHORT = ['SU', 'MO', 'TU', 'WE', 'TH', 'FR', 'SA']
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

export default function DailyDosePage() {
  const navigate = useNavigate()
  const {
    getDosesForMonth,
    getDoseByDate,
    selectedMonth,
    selectedYear,
    setSelectedMonth,
    setSelectedYear,
  } = useDailyDose()

  const [showNewBoostModal, setShowNewBoostModal] = useState(false)
  const [editingDose, setEditingDose] = useState<DailyDose | null>(null)

  const doses = getDosesForMonth(selectedMonth, selectedYear)

  // Get today's information
  const today = new Date()
  const todayStr = today.toISOString().split('T')[0]
  const todayDose = getDoseByDate(todayStr)
  const todayDayName = today.toLocaleDateString('en-US', { weekday: 'long' })
  const todayFormatted = today.toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' })

  const getDaysInMonth = (month: number, year: number): number => {
    return new Date(year, month + 1, 0).getDate()
  }

  const getFirstDayOfMonth = (month: number, year: number): number => {
    return new Date(year, month, 1).getDay()
  }

  const handlePreviousMonth = () => {
    if (selectedMonth === 0) {
      setSelectedMonth(11)
      setSelectedYear(selectedYear - 1)
    } else {
      setSelectedMonth(selectedMonth - 1)
    }
  }

  const handleNextMonth = () => {
    if (selectedMonth === 11) {
      setSelectedMonth(0)
      setSelectedYear(selectedYear + 1)
    } else {
      setSelectedMonth(selectedMonth + 1)
    }
  }

  const getDoseForDay = (day: number): DailyDose | undefined => {
    return doses.find((dose) => dose.day === day)
  }

  // Create calendar grid for mini calendar widget
  const renderMiniCalendar = () => {
    const daysInMonth = getDaysInMonth(selectedMonth, selectedYear)
    const firstDay = getFirstDayOfMonth(selectedMonth, selectedYear)
    const calendarDays: (number | null)[] = []

    for (let i = 0; i < firstDay; i++) {
      calendarDays.push(null)
    }

    for (let day = 1; day <= daysInMonth; day++) {
      calendarDays.push(day)
    }

    const todayDate = new Date()
    const isCurrentMonth = selectedMonth === todayDate.getMonth() && selectedYear === todayDate.getFullYear()
    const todayDay = isCurrentMonth ? todayDate.getDate() : null

    return (
      <div className="rounded-[12px] border border-[#ebe7e9] bg-white p-4">
        <div className="mb-3 flex items-center justify-between">
          <button
            type="button"
            onClick={handlePreviousMonth}
            className="flex h-6 w-6 items-center justify-center rounded-[4px] text-[#8a7c82] hover:bg-[#fafafa]"
          >
            ‹
          </button>
          <h3 className="text-[13px] font-semibold text-[#220814]">
            {MONTH_NAMES[selectedMonth]} {selectedYear}
          </h3>
          <button
            type="button"
            onClick={handleNextMonth}
            className="flex h-6 w-6 items-center justify-center rounded-[4px] text-[#8a7c82] hover:bg-[#fafafa]"
          >
            ›
          </button>
        </div>

        <div className="mb-2 grid grid-cols-7 gap-1">
          {DAYS_OF_WEEK_SHORT.map((day) => (
            <div key={day} className="text-center text-[9px] font-medium text-[#8a7c82]">
              {day}
            </div>
          ))}
        </div>

        <div className="grid grid-cols-7 gap-1">
          {calendarDays.map((day, index) => {
            if (day === null) {
              return <div key={`empty-${index}`} className="aspect-square" />
            }

            const dose = getDoseForDay(day)
            const isToday = day === todayDay

            return (
              <button
                key={day}
                type="button"
                onClick={() => {
                  if (dose) setEditingDose(dose)
                }}
                className={`flex aspect-square items-center justify-center rounded-[4px] text-[10px] font-normal ${
                  isToday
                    ? 'bg-[#ef62a4] font-semibold text-white'
                    : dose
                    ? 'bg-[#fafafa] text-[#220814]'
                    : 'text-[#8a7c82]'
                }`}
              >
                {day}
              </button>
            )
          })}
        </div>
      </div>
    )
  }

  // Create weekly grid of dose cards
  const renderWeeklyGrid = () => {
    const daysInMonth = getDaysInMonth(selectedMonth, selectedYear)
    const firstDay = getFirstDayOfMonth(selectedMonth, selectedYear)
    // Create array with empty slots for days before the month starts
    const gridDays: (number | null)[] = []
    for (let i = 0; i < firstDay; i++) {
      gridDays.push(null)
    }
    for (let day = 1; day <= daysInMonth; day++) {
      gridDays.push(day)
    }

    // Calculate number of complete weeks needed
    const totalCells = Math.ceil(gridDays.length / 7) * 7
    while (gridDays.length < totalCells) {
      gridDays.push(null)
    }

    return (
      <div className="space-y-2">
        {/* Day headers */}
        <div className="grid grid-cols-7 gap-2">
          {DAYS_OF_WEEK.map((day) => (
            <div
              key={day}
              className="flex h-8 items-center justify-center rounded-[8px] bg-[#fafafa]"
            >
              <span className="text-[11px] font-medium text-[#8a7c82]">{day}</span>
            </div>
          ))}
        </div>

        {/* Dose cards grid */}
        <div className="grid grid-cols-7 gap-2">
          {gridDays.map((day, index) => {
            if (day === null) {
              return <div key={`empty-${index}`} className="h-[80px]" />
            }

            const dose = getDoseForDay(day)
            // const isPastDay = day < 28 // Simplified check - in real app, compare with current month's last days

            return (
              <button
                key={day}
                type="button"
                onClick={() => {
                  if (dose) setEditingDose(dose)
                }}
                className={`group relative flex h-[80px] flex-col items-start justify-between rounded-[8px] border p-2 text-left transition-all ${
                  dose
                    ? 'border-[#d4cfd1]  hover:border-[#ef62a4]'
                    : 'border-[#ebe7e9] bg-[#fafafa]'
                } ${!dose ? 'cursor-default' : 'cursor-pointer'}`}
              >
                {dose ? (
                  <>
                    <div className="flex w-full items-start justify-between">
                      <span className="text-[11px] font-normal text-[#220814]">{String(day).padStart(2, '0')}</span>
                      {/* <div className="h-3 w-3 shrink-0">
                        <svg width="12" height="12" viewBox="0 0 12 12" fill="none">
                          <rect x="0.5" y="0.5" width="11" height="11" rx="2" stroke="#220814" strokeWidth="1"/>
                          <path d="M3 6L5 8L9 4" stroke="#220814" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
                        </svg>
                      </div> */}
                    </div>
                    <p className="line-clamp-3 text-[8px] leading-[12px] text-[#220814]">
                      {dose.description}
                    </p>
                  </>
                ) : (
                  <span className="text-[11px] font-normal text-[#d4cfd1]">{String(day).padStart(2, '0')}</span>
                )}
              </button>
            )
          })}
        </div>
      </div>
    )
  }

  return (
    <div className="space-y-4">
      {/* Header with buttons */}
      <div className="flex items-start justify-between">
        <div>
          <h1 className="text-[24px] font-bold text-[#220814]">Daily Dose</h1>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => navigate('/daily-dose/preview')}
            className="flex h-8 items-center gap-2 rounded-[8px] border border-[#8a7c82] bg-white px-4 text-[13px] font-medium text-[#220814] shadow-[0px_1px_4px_0px_rgba(0,0,0,0.1)] hover:bg-[#fafafa]"
          >
            Full preview
          </button>
          <button
            type="button"
            onClick={() => setShowNewBoostModal(true)}
            className="flex h-8 items-center gap-2 rounded-[8px] bg-linear-to-br from-[#ef62a4] to-[#fc298c] px-4 text-[13px] font-medium text-white shadow-[0px_1px_4px_0px_rgba(0,0,0,0.1)]"
          >
            <span>New Boost</span>
            <span className="text-lg leading-none">+</span>
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-[1fr_280px]">
        {/* Main content */}
        <div className="rounded-[12px] border border-[#ebe7e9] bg-white">
  
  {/* Header */}
  <p className="mb-6 text-[12px] rounded-t-[12px] font-medium px-4 py-2 text-[#220814] bg-[#FAFAFA]">
    Today. {todayDayName}, {todayFormatted}
  </p>

  {todayDose ? (
   <div className="flex flex-col gap-6 px-4 py-6 lg:flex-row lg:items-center lg:gap-8 lg:px-6">

      {/* LEFT ARROW */}
      <button
        type="button"
        className="flex h-9 w-9 shrink-0 items-center justify-center rounded-[10px] border border-[#e5e1e3] bg-white hover:bg-[#fafafa]"
      >
        <span className="text-[#6f6368] text-lg">‹</span>
      </button>

      {/* Illustration */}
      <div className="flex h-[120px] w-[120px] shrink-0 items-center justify-center rounded-[16px] bg-[#f8eaf1]">
        {/* Your SVG Here */}
        <img src={Book} alt="today" className="w-full h-full" />
      </div>

      {/* Text Content (TOP ALIGNED) */}
      <div className="flex-1 self-start">
        <p className="text-[14px] leading-[1.7] text-[#2b1b23]">
          {todayDose.description}
        </p>
      </div>

      {/* RIGHT ARROW */}
      <button
        type="button"
        className="flex h-9 w-9 shrink-0 items-center justify-center rounded-[10px] border border-[#e5e1e3] bg-white hover:bg-[#fafafa]"
      >
        <span className="text-[#6f6368] text-lg">›</span>
      </button>

    </div>
  ) : (
    <div className="flex items-center justify-center py-16">
      <p className="text-[14px] text-[#8a7c82]">
        No dose for today. Create one!
      </p>
    </div>
  )}
</div>

        {/* Right sidebar - Calendar widget */}
        <div>{renderMiniCalendar()}</div>
      </div>
      {renderWeeklyGrid()}
      <NewBoostModal isOpen={showNewBoostModal} onClose={() => setShowNewBoostModal(false)} />
      <EditBoostModal isOpen={!!editingDose} onClose={() => setEditingDose(null)} dose={editingDose} />
    </div>
  )
}
