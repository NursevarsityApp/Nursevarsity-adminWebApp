import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
  type PropsWithChildren,
} from 'react'
import type { DailyDose, DailyDoseFormData } from '../types/dailyDose'
import * as api from '../api/dailyDoseApi'
import { formatLocalDateKey } from '../utils/localCalendarDate'

interface DailyDoseContextValue {
  doses: DailyDose[]
  selectedMonth: number
  selectedYear: number
  setSelectedMonth: (month: number) => void
  setSelectedYear: (year: number) => void
  isLoading: boolean
  loadError: string | null
  refreshDoses: () => Promise<void>
  addDose: (formData: DailyDoseFormData) => Promise<void>
  addMultipleDoses: (formDataArray: DailyDoseFormData[]) => Promise<void>
  updateDose: (id: string, formData: Partial<DailyDoseFormData>) => Promise<void>
  deleteDose: (id: string) => Promise<void>
  toggleDoseCompletion: (id: string) => void
  getDosesForMonth: (month: number, year: number) => DailyDose[]
  getDoseByDate: (date: string) => DailyDose | undefined
  /** Local YYYY-MM-DD for "today" on this device (timezone-aware). */
  localTodayDateKey: string
  /** Today’s dose for `localTodayDateKey`, loaded independently of the calendar month. */
  localTodayDose: DailyDose | null | undefined
  localTodayError: string | null
  refreshLocalTodayDose: (opts?: { silent?: boolean }) => Promise<void>
}

const DailyDoseContext = createContext<DailyDoseContextValue | undefined>(undefined)

export function DailyDoseProvider({ children }: PropsWithChildren) {
  const [doses, setDoses] = useState<DailyDose[]>([])
  const currentDate = new Date()
  const [selectedMonth, setSelectedMonth] = useState(currentDate.getMonth())
  const [selectedYear, setSelectedYear] = useState(currentDate.getFullYear())
  const [isLoading, setIsLoading] = useState(true)
  const [loadError, setLoadError] = useState<string | null>(null)
  const [localTodayDose, setLocalTodayDose] = useState<DailyDose | null | undefined>(undefined)
  const [localTodayError, setLocalTodayError] = useState<string | null>(null)

  const localTodayDateKey = formatLocalDateKey(new Date())

  const refreshLocalTodayDose = useCallback(async (opts?: { silent?: boolean }) => {
    const dateKey = formatLocalDateKey(new Date())
    if (!opts?.silent) {
      setLocalTodayDose(undefined)
      setLocalTodayError(null)
    }
    try {
      const dose = await api.fetchDailyDoseByDate(dateKey)
      setLocalTodayDose(dose ?? null)
      setLocalTodayError(null)
    } catch (e) {
      setLocalTodayDose(null)
      setLocalTodayError(api.dailyDoseErrorMessage(e))
    }
  }, [])

  const refreshDoses = useCallback(async () => {
    setIsLoading(true)
    setLoadError(null)
    try {
      const list = await api.fetchDailyDosesForMonth(selectedYear, selectedMonth + 1)
      setDoses(list)
    } catch (e) {
      setLoadError(api.dailyDoseErrorMessage(e))
      setDoses([])
    } finally {
      setIsLoading(false)
      void refreshLocalTodayDose({ silent: true })
    }
  }, [selectedYear, selectedMonth, refreshLocalTodayDose])

  useEffect(() => {
    void refreshDoses()
  }, [refreshDoses])

  useEffect(() => {
    const id = window.setInterval(() => {
      void refreshLocalTodayDose({ silent: true })
    }, 60_000)
    return () => window.clearInterval(id)
  }, [refreshLocalTodayDose])

  const addDose = useCallback(
    async (formData: DailyDoseFormData) => {
      await api.upsertDailyDose(formData.date, {
        title: formData.title,
        description: formData.description,
        imageUrl: formData.imageUrl,
      })
      await refreshDoses()
    },
    [refreshDoses],
  )

  const addMultipleDoses = useCallback(
    async (formDataArray: DailyDoseFormData[]) => {
      await Promise.all(
        formDataArray.map((fd) =>
          api.upsertDailyDose(fd.date, {
            title: fd.title,
            description: fd.description,
            imageUrl: fd.imageUrl,
          }),
        ),
      )
      await refreshDoses()
    },
    [refreshDoses],
  )

  const updateDose = useCallback(
    async (id: string, formData: Partial<DailyDoseFormData>) => {
      const current = doses.find((d) => d.id === id)
      if (!current) return
      const nextDate = formData.date ?? current.date
      const body = {
        title: formData.title ?? current.title,
        description: formData.description ?? current.description,
        imageUrl: formData.imageUrl !== undefined ? formData.imageUrl : current.imageUrl,
      }
      if (nextDate !== current.date) {
        await api.upsertDailyDose(nextDate, body)
        await api.deleteDailyDose(current.date, { keepS3Image: true })
      } else {
        await api.upsertDailyDose(nextDate, body)
      }
      await refreshDoses()
    },
    [doses, refreshDoses],
  )

  const deleteDose = useCallback(
    async (id: string) => {
      const current = doses.find((d) => d.id === id)
      if (!current) return
      await api.deleteDailyDose(current.date)
      await refreshDoses()
    },
    [doses, refreshDoses],
  )

  const toggleDoseCompletion = useCallback((id: string) => {
    setDoses((prev) =>
      prev.map((dose) =>
        dose.id === id
          ? { ...dose, completed: !dose.completed, updatedAt: new Date().toISOString() }
          : dose,
      ),
    )
  }, [])

  const getDosesForMonth = useCallback(
    (month: number, year: number) => {
      if (month === selectedMonth && year === selectedYear) return doses
      return doses.filter((dose) => dose.month === month && dose.year === year)
    },
    [doses, selectedMonth, selectedYear],
  )

  const getDoseByDate = useCallback(
    (date: string) => doses.find((dose) => dose.date === date),
    [doses],
  )

  const value: DailyDoseContextValue = {
    doses,
    selectedMonth,
    selectedYear,
    setSelectedMonth,
    setSelectedYear,
    isLoading,
    loadError,
    refreshDoses,
    addDose,
    addMultipleDoses,
    updateDose,
    deleteDose,
    toggleDoseCompletion,
    getDosesForMonth,
    getDoseByDate,
    localTodayDateKey,
    localTodayDose,
    localTodayError,
    refreshLocalTodayDose,
  }

  return <DailyDoseContext.Provider value={value}>{children}</DailyDoseContext.Provider>
}

// eslint-disable-next-line react-refresh/only-export-components
export function useDailyDose() {
  const context = useContext(DailyDoseContext)
  if (!context) {
    throw new Error('useDailyDose must be used within DailyDoseProvider')
  }
  return context
}
