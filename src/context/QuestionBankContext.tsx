import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react'
import type { QBModule, QBStats } from '../types/questionBank'
import * as api from '../api/questionBankApi'

interface QuestionBankContextValue {
  stats: QBStats | null
  isLoadingStats: boolean
  statsError: string | null
  refreshStats: () => Promise<void>
  modulesByCourse: Record<string, QBModule[]>
  loadModules: (courseId: string) => Promise<QBModule[]>
  clearModuleCache: (courseId?: string) => void
  createCourse: (program: 'MODULE_MASTERY' | 'COURSE_COMPLETE', name: string) => Promise<void>
  updateCourse: (program: 'MODULE_MASTERY' | 'COURSE_COMPLETE', courseId: string, name: string) => Promise<void>
  deleteCourse: (program: 'MODULE_MASTERY' | 'COURSE_COMPLETE', courseId: string) => Promise<void>
  createModule: (courseId: string, name: string) => Promise<void>
  updateModule: (courseId: string, moduleId: string, name: string) => Promise<void>
  deleteModule: (courseId: string, moduleId: string) => Promise<void>
  deleteQuestion: (questionId: string) => Promise<void>
}

const QuestionBankContext = createContext<QuestionBankContextValue | null>(null)

export function QuestionBankProvider({ children }: { children: ReactNode }) {
  const [stats, setStats] = useState<QBStats | null>(null)
  const [isLoadingStats, setIsLoadingStats] = useState(true)
  const [statsError, setStatsError] = useState<string | null>(null)
  const [modulesByCourse, setModulesByCourse] = useState<Record<string, QBModule[]>>({})

  const refreshStats = useCallback(async () => {
    setIsLoadingStats(true)
    setStatsError(null)
    try {
      const s = await api.fetchStats()
      setStats(s)
    } catch (e) {
      setStatsError(api.questionBankErrorMessage(e))
    } finally {
      setIsLoadingStats(false)
    }
  }, [])

  useEffect(() => {
    void refreshStats()
  }, [refreshStats])

  const loadModules = useCallback(async (courseId: string) => {
    const rows = await api.fetchModules(courseId)
    const list = rows as QBModule[]
    setModulesByCourse((prev) => ({ ...prev, [courseId]: list }))
    return list
  }, [])

  const clearModuleCache = useCallback((courseId?: string) => {
    if (!courseId) setModulesByCourse({})
    else setModulesByCourse((prev) => {
      const next = { ...prev }
      delete next[courseId]
      return next
    })
  }, [])

  const createCourse = useCallback(async (program: 'MODULE_MASTERY' | 'COURSE_COMPLETE', name: string) => {
    await api.createCourse(program, name)
    await refreshStats()
  }, [refreshStats])

  const updateCourse = useCallback(async (program: 'MODULE_MASTERY' | 'COURSE_COMPLETE', courseId: string, name: string) => {
    await api.updateCourse(program, courseId, name)
    await refreshStats()
  }, [refreshStats])

  const deleteCourse = useCallback(async (program: 'MODULE_MASTERY' | 'COURSE_COMPLETE', courseId: string) => {
    await api.deleteCourse(program, courseId)
    clearModuleCache(courseId)
    await refreshStats()
  }, [refreshStats, clearModuleCache])

  const createModule = useCallback(async (courseId: string, name: string) => {
    await api.createModule(courseId, name)
    await loadModules(courseId)
    await refreshStats()
  }, [loadModules, refreshStats])

  const updateModule = useCallback(async (courseId: string, moduleId: string, name: string) => {
    await api.updateModule(courseId, moduleId, name)
    await loadModules(courseId)
    await refreshStats()
  }, [loadModules, refreshStats])

  const deleteModule = useCallback(async (courseId: string, moduleId: string) => {
    await api.deleteModule(courseId, moduleId)
    await loadModules(courseId)
    await refreshStats()
  }, [loadModules, refreshStats])

  const deleteQuestion = useCallback(async (questionId: string) => {
    await api.deleteQuestion(questionId)
    await refreshStats()
  }, [refreshStats])

  const value = useMemo(
    () => ({
      stats,
      isLoadingStats,
      statsError,
      refreshStats,
      modulesByCourse,
      loadModules,
      clearModuleCache,
      createCourse,
      updateCourse,
      deleteCourse,
      createModule,
      updateModule,
      deleteModule,
      deleteQuestion,
    }),
    [
      stats,
      isLoadingStats,
      statsError,
      refreshStats,
      modulesByCourse,
      loadModules,
      clearModuleCache,
      createCourse,
      updateCourse,
      deleteCourse,
      createModule,
      updateModule,
      deleteModule,
      deleteQuestion,
    ],
  )

  return <QuestionBankContext.Provider value={value}>{children}</QuestionBankContext.Provider>
}

export function useQuestionBank() {
  const ctx = useContext(QuestionBankContext)
  if (!ctx) throw new Error('useQuestionBank must be used within QuestionBankProvider')
  return ctx
}
