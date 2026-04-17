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
    selectedMonth,
    selectedYear,
    setSelectedMonth,
    setSelectedYear,
    isLoading,
    loadError,
    refreshDoses,
    localTodayDateKey,
    localTodayDose,
    localTodayError,
  } = useDailyDose()

  const [showNewBoostModal, setShowNewBoostModal] = useState(false)
  const [editingDose, setEditingDose] = useState<DailyDose | null>(null)

  const doses = getDosesForMonth(selectedMonth, selectedYear)

  const today = new Date()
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
            const cellDateKey = `${selectedYear}-${String(selectedMonth + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`
            const isToday = cellDateKey === localTodayDateKey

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
            const cellDateKey = `${selectedYear}-${String(selectedMonth + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`
            const isTodayCell = cellDateKey === localTodayDateKey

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
                } ${!dose ? 'cursor-default' : 'cursor-pointer'} ${
                  isTodayCell ? 'ring-2 ring-[#ef62a4] ring-offset-1' : ''
                }`}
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
      <div className="flex md:hidden items-right justify-end gap-2">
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
      <div className="flex items-start justify-between">
        <div>
          <h1 className="text-[24px] font-bold text-[#220814]">Daily Dose</h1>
          <p className="mt-1 max-w-xl text-[12px] text-[#8a7c82]">
            Doses are stored by calendar date (YYYY-MM-DD). This screen&apos;s &quot;Today&quot; uses your device
            timezone. The 6:00 UTC job sends each app user their own local &quot;today&quot; dose. One push per user per
            day.
          </p>
        </div>
        <div className="hidden md:flex items-center gap-2">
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

      {loadError && (
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-[8px] border border-red-200 bg-red-50 px-4 py-3 text-[13px] text-red-800">
          <span>{loadError}</span>
          <button
            type="button"
            onClick={() => void refreshDoses()}
            className="shrink-0 font-medium text-[#ef62a4] hover:underline"
          >
            Retry
          </button>
        </div>
      )}

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-[1fr_280px]">
        {/* Main content */}
        <div className="rounded-[12px] border border-[#ebe7e9] bg-white">
  
  {/* Header */}
  <div className="mb-4 rounded-t-[12px] bg-[#FAFAFA] px-4 py-2">
    <p className="text-[12px] font-medium text-[#220814]">
      Today · {todayDayName}, {todayFormatted}
    </p>
    <p className="mt-0.5 text-[10px] text-[#8a7c82]">
      Your local date {localTodayDateKey} (device timezone)
    </p>
  </div>

  {localTodayError && (
    <p className="border-b border-red-100 bg-red-50/80 px-4 py-2 text-[11px] text-red-700">{localTodayError}</p>
  )}

  {localTodayDose === undefined ? (
    <div className="flex items-center justify-center py-16">
      <p className="text-[14px] text-[#8a7c82]">Loading today&apos;s dose…</p>
    </div>
  ) : localTodayDose ? (
    <div className="flex flex-col gap-5 px-4 py-6 lg:flex-row lg:items-start lg:gap-8 lg:px-6">
      <div className="flex h-[120px] w-[120px] shrink-0 items-center justify-center overflow-hidden rounded-[16px] bg-[#f8eaf1]">
        <img
          src={localTodayDose.imageUrl || Book}
          alt=""
          className="h-full w-full object-cover"
        />
      </div>

      <div className="min-w-0 flex-1 space-y-2 self-start">
        <p className="text-[11px] font-medium uppercase tracking-wide text-[#ef62a4]">Scheduled {localTodayDose.date}</p>
        <h2 className="text-[18px] font-semibold leading-snug text-[#220814]">{localTodayDose.title}</h2>
        <p className="text-[14px] leading-[1.7] text-[#2b1b23]">{localTodayDose.description}</p>
        <button
          type="button"
          onClick={() => setEditingDose(localTodayDose)}
          className="text-[12px] font-medium text-[#ef62a4] hover:underline"
        >
          Edit this dose
        </button>
      </div>
    </div>
  ) : (
    <div className="flex flex-col items-center justify-center gap-2 py-16 px-4 text-center">
      <p className="text-[14px] text-[#8a7c82]">No dose scheduled for your local today ({localTodayDateKey}).</p>
      <button
        type="button"
        onClick={() => setShowNewBoostModal(true)}
        className="text-[13px] font-medium text-[#ef62a4] hover:underline"
      >
        Create a boost
      </button>
    </div>
  )}
</div>

        {/* Right sidebar - Calendar widget */}
        <div>{renderMiniCalendar()}</div>
      </div>
      <div className="relative min-h-[120px]">
        {isLoading && (
          <div className="absolute inset-0 z-10 flex items-center justify-center rounded-[12px] bg-white/75">
            <svg className="h-8 w-8 animate-spin text-[#ef62a4]" viewBox="0 0 24 24" fill="none">
              <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
              <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v8H4z" />
            </svg>
          </div>
        )}
        {renderWeeklyGrid()}
      </div>
      <NewBoostModal isOpen={showNewBoostModal} onClose={() => setShowNewBoostModal(false)} />
      <EditBoostModal isOpen={!!editingDose} onClose={() => setEditingDose(null)} dose={editingDose} />
    </div>
  )
}
