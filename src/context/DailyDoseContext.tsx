import { createContext, type PropsWithChildren, useContext, useState, useCallback } from 'react'
import type { DailyDose, DailyDoseFormData } from '../types/dailyDose'
import { initialDailyDoses } from '../data/dailyDoseData'

interface DailyDoseContextValue {
  doses: DailyDose[]
  selectedMonth: number
  selectedYear: number
  setSelectedMonth: (month: number) => void
  setSelectedYear: (year: number) => void
  addDose: (formData: DailyDoseFormData) => void
  addMultipleDoses: (formDataArray: DailyDoseFormData[]) => void
  updateDose: (id: string, formData: Partial<DailyDoseFormData>) => void
  deleteDose: (id: string) => void
  toggleDoseCompletion: (id: string) => void
  getDosesForMonth: (month: number, year: number) => DailyDose[]
  getDoseByDate: (date: string) => DailyDose | undefined
}

const DailyDoseContext = createContext<DailyDoseContextValue | undefined>(undefined)

export function DailyDoseProvider({ children }: PropsWithChildren) {
  const [doses, setDoses] = useState<DailyDose[]>(initialDailyDoses)
  const currentDate = new Date()
  const [selectedMonth, setSelectedMonth] = useState(currentDate.getMonth())
  const [selectedYear, setSelectedYear] = useState(currentDate.getFullYear())

  const addDose = useCallback((formData: DailyDoseFormData) => {
    const date = new Date(formData.date)
    const newDose: DailyDose = {
      id: `dd-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
      date: formData.date,
      day: date.getDate(),
      title: formData.title,
      description: formData.description,
      month: date.getMonth(),
      year: date.getFullYear(),
      repeatMonthly: true,
      completed: false,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    }
    setDoses((prev) => [...prev, newDose].sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime()))
  }, [])

  const addMultipleDoses = useCallback((formDataArray: DailyDoseFormData[]) => {
    const newDoses = formDataArray.map((formData) => {
      const date = new Date(formData.date)
      return {
        id: `dd-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
        date: formData.date,
        day: date.getDate(),
        title: formData.title,
        description: formData.description,
        month: date.getMonth(),
        year: date.getFullYear(),
        repeatMonthly: true,
        completed: false,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      }
    })
    setDoses((prev) => [...prev, ...newDoses].sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime()))
  }, [])

  const updateDose = useCallback((id: string, formData: Partial<DailyDoseFormData>) => {
    setDoses((prev) =>
      prev.map((dose) => {
        if (dose.id !== id) return dose
        
        const updatedDose = { ...dose }
        
        if (formData.date) {
          const date = new Date(formData.date)
          updatedDose.date = formData.date
          updatedDose.day = date.getDate()
          updatedDose.month = date.getMonth()
          updatedDose.year = date.getFullYear()
        }
        
        if (formData.title !== undefined) updatedDose.title = formData.title
        if (formData.description !== undefined) updatedDose.description = formData.description
        updatedDose.updatedAt = new Date().toISOString()
        
        return updatedDose
      }).sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime())
    )
  }, [])

  const deleteDose = useCallback((id: string) => {
    setDoses((prev) => prev.filter((dose) => dose.id !== id))
  }, [])

  const toggleDoseCompletion = useCallback((id: string) => {
    setDoses((prev) =>
      prev.map((dose) =>
        dose.id === id
          ? { ...dose, completed: !dose.completed, updatedAt: new Date().toISOString() }
          : dose
      )
    )
  }, [])

  const getDosesForMonth = useCallback((month: number, year: number) => {
    return doses.filter((dose) => dose.month === month && dose.year === year)
  }, [doses])

  const getDoseByDate = useCallback((date: string) => {
    return doses.find((dose) => dose.date === date)
  }, [doses])

  const value: DailyDoseContextValue = {
    doses,
    selectedMonth,
    selectedYear,
    setSelectedMonth,
    setSelectedYear,
    addDose,
    addMultipleDoses,
    updateDose,
    deleteDose,
    toggleDoseCompletion,
    getDosesForMonth,
    getDoseByDate,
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
