import { useCallback, useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import * as api from '../api/questionBankApi'
import { useQuestionBank } from '../context/QuestionBankContext'
import type { QBModule, QBQuestionListItem, QBCourse, QuestionProgram, QuestionTypeFilterChip } from '../types/questionBank'
import { QUESTION_TYPE_CHIPS, EXAM_TYPE_LABELS } from '../types/questionBank'
import type { ExamQuestionType } from '../types/examQuestion'
import filterIcon from '../assets/icons/filter.svg'
import alertIcon from '../assets/icons/alert.svg'
import QuestionBankBulkUpload from '../components/questionBank/QuestionBankBulkUpload'

type ViewMode = 'dashboard' | 'select-course' | 'select-module' | 'questions' | 'bulk-upload'
type CategoryKey = 'All Questions' | 'Module Mastery' | 'Course Complete' | 'NCLEX Ready'

const PAGE_SIZE = 40

function Spinner() {
  return (
    <svg className="h-6 w-6 animate-spin text-[#ef62a4]" viewBox="0 0 24 24" fill="none">
      <circle cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="3" strokeDasharray="32" strokeDashoffset="12" />
    </svg>
  )
}

function ConfirmModal({
  title,
  body,
  onConfirm,
  onClose,
  busy,
}: {
  title: string
  body: string
  onConfirm: () => void
  onClose: () => void
  busy: boolean
}) {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#5c5c5c]/60 p-4">
      <div className="relative w-full max-w-sm rounded-[12px] bg-white p-6 shadow-[0px_8px_40px_rgba(0,0,0,0.18)]">
        <button type="button" onClick={onClose} disabled={busy} className="absolute right-4 top-4 text-[#8a7c82] hover:text-[#220814]">
          <svg width="14" height="14" viewBox="0 0 14 14" fill="none">
            <path d="M1 1L13 13M1 13L13 1" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
          </svg>
        </button>
        <div className="mb-4 flex justify-center">
          <img src={alertIcon} alt="" className="mx-auto mb-5 h-12 w-12" />
        </div>
        <p className="mb-6 text-center text-[14px] text-[#220814]">
          {title}
          <br />
          <span className="font-semibold">{body}</span>
        </p>
        <div className="flex gap-3">
          <button
            type="button"
            onClick={onConfirm}
            disabled={busy}
            className="flex flex-1 items-center justify-center gap-2 rounded-[8px] bg-linear-to-br from-[#ef62a4] to-[#fc298c] py-2 text-[13px] font-medium text-white disabled:opacity-60"
          >
            {busy && <Spinner />}
            Confirm
          </button>
          <button
            type="button"
            onClick={onClose}
            disabled={busy}
            className="flex-1 rounded-[8px] border border-[#ebe7e9] bg-white py-2 text-[13px] font-medium text-[#220814]"
          >
            Cancel
          </button>
        </div>
      </div>
    </div>
  )
}

function SimplePromptModal({
  title,
  initial,
  onSave,
  onClose,
  busy,
}: {
  title: string
  initial: string
  onSave: (v: string) => void
  onClose: () => void
  busy: boolean
}) {
  const [v, setV] = useState(initial)
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#5c5c5c]/60 p-4">
      <div className="w-full max-w-sm rounded-[12px] bg-white p-6 shadow-lg">
        <h3 className="mb-3 text-[15px] font-semibold text-[#220814]">{title}</h3>
        <input
          value={v}
          onChange={(e) => setV(e.target.value)}
          className="mb-4 w-full rounded-[8px] border border-[#ebe7e9] px-3 py-2 text-[13px] text-[#220814]"
          placeholder="Name"
        />
        <div className="flex justify-end gap-2">
          <button type="button" onClick={onClose} disabled={busy} className="rounded-[8px] border border-[#ebe7e9] px-4 py-2 text-[13px]">
            Cancel
          </button>
          <button
            type="button"
            disabled={busy || !v.trim()}
            onClick={() => onSave(v.trim())}
            className="rounded-[8px] bg-[#ef62a4] px-4 py-2 text-[13px] font-medium text-white disabled:opacity-50"
          >
            Save
          </button>
        </div>
      </div>
    </div>
  )
}

function ThreeDotsMenu({
  onEdit,
  onDelete,
}: {
  onEdit: () => void
  onDelete: () => void
}) {
  const [open, setOpen] = useState(false)
  return (
    <div className="relative">
      <button
        type="button"
        onClick={(e) => {
          e.stopPropagation()
          setOpen((o) => !o)
        }}
        className="shrink-0 rounded p-1 text-[#8a7c82] hover:bg-[#f5f5f5] hover:text-[#220814]"
        aria-label="Menu"
      >
        <svg width="20" height="20" viewBox="0 0 20 20" fill="none">
          <circle cx="10" cy="4" r="1.5" fill="currentColor" />
          <circle cx="10" cy="10" r="1.5" fill="currentColor" />
          <circle cx="10" cy="16" r="1.5" fill="currentColor" />
        </svg>
      </button>
      {open && (
        <>
          <button type="button" className="fixed inset-0 z-40 cursor-default" aria-label="Close menu" onClick={() => setOpen(false)} />
          <div className="absolute right-0 z-50 mt-1 min-w-[120px] rounded-[8px] border border-[#ebe7e9] bg-white py-1 shadow-lg">
            <button
              type="button"
              className="block w-full px-3 py-2 text-left text-[12px] text-[#220814] hover:bg-[#fafafa]"
              onClick={() => {
                setOpen(false)
                onEdit()
              }}
            >
              Edit
            </button>
            <button
              type="button"
              className="block w-full px-3 py-2 text-left text-[12px] text-[#ef4444] hover:bg-[#fff5f5]"
              onClick={() => {
                setOpen(false)
                onDelete()
              }}
            >
              Delete
            </button>
          </div>
        </>
      )}
    </div>
  )
}

export default function QuestionBankPage() {
  const navigate = useNavigate()
  const {
    stats,
    isLoadingStats,
    statsError,
    refreshStats,
    modulesByCourse,
    loadModules,
    createCourse,
    updateCourse,
    deleteCourse,
    createModule,
    updateModule,
    deleteModule,
    deleteQuestion,
  } = useQuestionBank()

  const [viewMode, setViewMode] = useState<ViewMode>('dashboard')
  const [category, setCategory] = useState<CategoryKey>('All Questions')
  const [selectedCourse, setSelectedCourse] = useState<QBCourse | null>(null)
  const [selectedModule, setSelectedModule] = useState<QBModule | null>(null)
  const [expandedCourseId, setExpandedCourseId] = useState<string | null>(null)
  const [expandingBusy, setExpandingBusy] = useState(false)

  const [searchQuery, setSearchQuery] = useState('')
  const [debouncedSearch, setDebouncedSearch] = useState('')
  const [selectedQuestionType, setSelectedQuestionType] = useState<QuestionTypeFilterChip>('All question types')

  const [questions, setQuestions] = useState<QBQuestionListItem[]>([])
  const [listLoading, setListLoading] = useState(false)
  const [nextCursor, setNextCursor] = useState<string | null>(null)
  const [cursorStack, setCursorStack] = useState<string[]>([])
  const [pageIndex, setPageIndex] = useState(0)

  const [prompt, setPrompt] = useState<
    | null
    | { kind: 'course-mm' | 'course-cc' | 'module' | 'rename-course' | 'rename-module'; course?: QBCourse; module?: QBModule }
  >(null)
  const [confirmDel, setConfirmDel] = useState<
    | null
    | { kind: 'course' | 'module' | 'question'; title: string; id: string; extra?: { program?: string; courseId?: string } }
  >(null)
  const [busy, setBusy] = useState(false)

  useEffect(() => {
    const t = setTimeout(() => setDebouncedSearch(searchQuery.trim()), 350)
    return () => clearTimeout(t)
  }, [searchQuery])

  const programForList = useCallback((): QuestionProgram | null => {
    if (category === 'Module Mastery') return 'MODULE_MASTERY'
    if (category === 'Course Complete') return 'COURSE_COMPLETE'
    if (category === 'NCLEX Ready') return 'NCLEX_READY'
    return null
  }, [category])

  const fetchQuestions = useCallback(
    async (startCursor: string | null) => {
      setListLoading(true)
      try {
        if (category === 'All Questions') {
          const r = await api.listQuestionsGlobal(
            PAGE_SIZE,
            startCursor,
            debouncedSearch || undefined,
            selectedQuestionType,
          )
          setQuestions(r.questions)
          setNextCursor(r.nextCursor)
        } else {
          const p = programForList()
          if (!p) return
          if (p === 'NCLEX_READY') {
            const r = await api.listQuestions({
              program: 'NCLEX_READY',
              questionType: selectedQuestionType,
              limit: PAGE_SIZE,
              cursor: startCursor,
              search: debouncedSearch || undefined,
            })
            setQuestions(r.questions)
            setNextCursor(r.nextCursor)
          } else if (p === 'MODULE_MASTERY' && selectedCourse && selectedModule) {
            const r = await api.listQuestions({
              program: 'MODULE_MASTERY',
              courseId: selectedCourse.courseId,
              moduleId: selectedModule.moduleId,
              questionType: selectedQuestionType,
              limit: PAGE_SIZE,
              cursor: startCursor,
              search: debouncedSearch || undefined,
            })
            setQuestions(r.questions)
            setNextCursor(r.nextCursor)
          } else if (p === 'COURSE_COMPLETE' && selectedCourse) {
            const r = await api.listQuestions({
              program: 'COURSE_COMPLETE',
              courseId: selectedCourse.courseId,
              questionType: selectedQuestionType,
              limit: PAGE_SIZE,
              cursor: startCursor,
              search: debouncedSearch || undefined,
            })
            setQuestions(r.questions)
            setNextCursor(r.nextCursor)
          }
        }
      } catch {
        setQuestions([])
        setNextCursor(null)
      } finally {
        setListLoading(false)
      }
    },
    [category, programForList, selectedCourse, selectedModule, selectedQuestionType, debouncedSearch],
  )

  useEffect(() => {
    if (viewMode !== 'questions') return
    setPageIndex(0)
    setCursorStack([])
    void fetchQuestions(null)
  }, [viewMode, category, selectedCourse?.courseId, selectedModule?.moduleId, selectedQuestionType, debouncedSearch, fetchQuestions])

  useEffect(() => {
    if (viewMode === 'select-module' && selectedCourse && !modulesByCourse[selectedCourse.courseId]) {
      void loadModules(selectedCourse.courseId)
    }
  }, [viewMode, selectedCourse?.courseId, modulesByCourse, loadModules])

  const formatNumber = (n: number) => (Number.isFinite(n) ? n.toLocaleString() : '0')

  const handleCategoryClick = (cat: CategoryKey) => {
    setCategory(cat)
    setSelectedCourse(null)
    setSelectedModule(null)
    setExpandedCourseId(null)
    if (cat === 'All Questions') {
      setViewMode('questions')
    } else {
      setViewMode('select-course')
    }
  }

  const handleCourseClick = async (course: QBCourse, cat: CategoryKey) => {
    setSelectedCourse(course)
    setCategory(cat)
    if (cat === 'Module Mastery') {
      setViewMode('select-module')
      setSelectedModule(null)
    } else if (cat === 'Course Complete') {
      setViewMode('questions')
    }
  }

  const handleModuleClick = (course: QBCourse, mod: QBModule) => {
    setSelectedCourse(course)
    setSelectedModule(mod)
    setViewMode('questions')
  }

  const toggleCourseExpansion = async (course: QBCourse) => {
    if (expandedCourseId === course.courseId) {
      setExpandedCourseId(null)
      return
    }
    setExpandedCourseId(course.courseId)
    setExpandingBusy(true)
    try {
      await loadModules(course.courseId)
    } finally {
      setExpandingBusy(false)
    }
  }

  const openCreateQuestion = () => {
    if (category === 'All Questions') return
    const p = programForList()
    if (!p) return
    const q = new URLSearchParams()
    q.set('program', p)
    if (p === 'MODULE_MASTERY' && selectedCourse && selectedModule) {
      q.set('courseId', selectedCourse.courseId)
      q.set('moduleId', selectedModule.moduleId)
    } else if (p === 'COURSE_COMPLETE' && selectedCourse) {
      q.set('courseId', selectedCourse.courseId)
    }
    navigate(`/question-bank/q/new?${q.toString()}`)
  }

  const bulkUploadContext = (): {
    program: QuestionProgram
    courseId?: string
    moduleId?: string
    title: string
  } | null => {
    if (category === 'All Questions') return null
    if (category === 'NCLEX Ready') return { program: 'NCLEX_READY', title: 'NCLEX Ready' }
    if (category === 'Course Complete' && selectedCourse) {
      return {
        program: 'COURSE_COMPLETE',
        courseId: selectedCourse.courseId,
        title: selectedCourse.name,
      }
    }
    if (category === 'Module Mastery' && selectedCourse && selectedModule) {
      return {
        program: 'MODULE_MASTERY',
        courseId: selectedCourse.courseId,
        moduleId: selectedModule.moduleId,
        title: `${selectedCourse.name} · ${selectedModule.name}`,
      }
    }
    return null
  }

  const canOpenBulkUpload = bulkUploadContext() !== null

  const goNclexQuestions = () => {
    setCategory('NCLEX Ready')
    setSelectedCourse(null)
    setSelectedModule(null)
    setViewMode('questions')
  }

  const backDashboard = () => {
    setViewMode('dashboard')
    setCategory('All Questions')
    setSelectedCourse(null)
    setSelectedModule(null)
    setExpandedCourseId(null)
  }
  const backCourses = () => {
    setViewMode('select-course')
    setSelectedCourse(null)
    setSelectedModule(null)
  }
  const backModules = () => {
    setViewMode('select-module')
    setSelectedModule(null)
  }

  const coursesForSelect = (): QBCourse[] => {
    if (!stats) return []
    return category === 'Module Mastery' ? stats.moduleMastery.courses : stats.courseComplete.courses
  }

  const startIdx = pageIndex * PAGE_SIZE + 1
  const endIdx = pageIndex * PAGE_SIZE + questions.length

  const handleNextPage = () => {
    if (!nextCursor) return
    setCursorStack((s) => [...s, nextCursor])
    setPageIndex((p) => p + 1)
    void fetchQuestions(nextCursor)
  }

  const handlePrevPage = () => {
    if (pageIndex <= 0) return
    const ns = cursorStack.slice(0, -1)
    setCursorStack(ns)
    setPageIndex((p) => p - 1)
    const prevKey = ns.length ? ns[ns.length - 1]! : null
    void fetchQuestions(prevKey)
  }

  const currentListCursor = pageIndex === 0 ? null : cursorStack[pageIndex - 1] ?? null

  /* ── Dashboard ── */
  if (viewMode === 'dashboard') {
    return (
      <div className="space-y-4">
        <div className="flex flex-col md:flex-row md:items-center md:justify-between">
          <h1 className="text-[20px] font-bold text-[#220814]">Question Bank</h1>
          <div className="mt-2 flex items-center gap-3 md:mt-0">
            <button
              type="button"
              onClick={() => void refreshStats()}
              className="rounded-[8px] border border-[#ebe7e9] bg-white px-3 py-1.5 text-[13px] text-[#220814] hover:bg-[#fafafa]"
            >
              Refresh
            </button>
            <div className="relative">
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search (dashboard)"
                className="h-9 w-[220px] rounded-[8px] border border-[#ebe7e9] bg-white pl-3 pr-10 text-[13px] text-[#220814] placeholder:text-[#8a7c82] focus:border-[#ef62a4] focus:outline-none"
              />
              <svg width="16" height="16" viewBox="0 0 16 16" fill="none" className="absolute right-3 top-1/2 -translate-y-1/2 text-[#8a7c82]">
                <circle cx="7" cy="7" r="4" stroke="currentColor" strokeWidth="1.5" />
                <path d="M10 10L13 13" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
              </svg>
            </div>
          </div>
        </div>

        {statsError && <div className="rounded-[8px] border border-red-200 bg-red-50 px-3 py-2 text-[13px] text-red-800">{statsError}</div>}

        {isLoadingStats && !stats ? (
          <div className="flex h-48 items-center justify-center">
            <Spinner />
          </div>
        ) : stats ? (
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-4">
            <div className="space-y-0 overflow-hidden rounded-[12px] bg-white">
              <button
                type="button"
                onClick={() => handleCategoryClick('All Questions')}
                className="flex w-full cursor-pointer items-start justify-between rounded-[12px] border border-[#ebe7e9] p-4 text-left transition-colors hover:bg-[#fafafa]"
              >
                <div>
                  <p className="mb-1 text-[12px] text-[#8a7c82]">All Questions</p>
                  <h2 className="text-[20px] font-bold text-[#220814]">{formatNumber(stats.all.total)}</h2>
                </div>
                <span className="text-[11px] text-[#0e9348]">Browse →</span>
              </button>
            </div>

            {(['Module Mastery', 'Course Complete'] as const).map((catLabel) => {
              const block = catLabel === 'Module Mastery' ? stats.moduleMastery : stats.courseComplete
              const courses = block.courses || []
              const qlow = searchQuery.trim().toLowerCase()
              const filtered = qlow ? courses.filter((c) => c.name.toLowerCase().includes(qlow)) : courses
              return (
                <div key={catLabel} className="space-y-0 overflow-hidden rounded-[12px] bg-white">
                  <div className="flex items-start justify-between rounded-t-[12px] border border-b-0 border-[#ebe7e9] p-4">
                    <div>
                      <p className="mb-1 text-[12px] text-[#8a7c82]">{catLabel}</p>
                      <h2 className="text-[20px] font-bold text-[#220814]">{formatNumber(block.total)}</h2>
                    </div>
                    <button
                      type="button"
                      onClick={() => setPrompt({ kind: catLabel === 'Module Mastery' ? 'course-mm' : 'course-cc' })}
                      className="shrink-0 rounded-[6px] bg-[#fff8fc] px-2 py-1 text-[11px] font-medium text-[#ef62a4] hover:bg-[#ffe8f2]"
                    >
                      + Course
                    </button>
                  </div>
                  <div className="divide-y divide-[#ebe7e9] rounded-b-[12px] border border-[#ebe7e9]">
                    <button
                      type="button"
                      onClick={() => handleCategoryClick(catLabel)}
                      className="w-full px-3 py-2 text-left text-[11px] text-[#ef62a4] hover:bg-[#fafafa]"
                    >
                      Open {catLabel} →
                    </button>
                    {filtered.slice(0, 6).map((course) => (
                      <div key={course.courseId} className="bg-[#FAFAFA]">
                        <div className="flex items-center justify-between px-3 py-3">
                          <button
                            type="button"
                            className="min-w-0 flex-1 text-left"
                            onClick={() => {
                              if (catLabel === 'Module Mastery') void toggleCourseExpansion(course)
                              else void handleCourseClick(course, catLabel)
                            }}
                          >
                            <p className="truncate text-[12px] font-medium text-[#220814]">{course.name}</p>
                            <p className="text-[11px] text-[#8a7c82]">{formatNumber(course.questionCount)} questions</p>
                          </button>
                          <div className="flex shrink-0 items-center gap-1">
                            {catLabel === 'Module Mastery' && (
                              <svg
                                width="16"
                                height="16"
                                viewBox="0 0 16 16"
                                fill="none"
                                className={`text-[#8a7c82] transition-transform ${expandedCourseId === course.courseId ? 'rotate-180' : ''}`}
                              >
                                <path d="M4 6L8 10L12 6" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
                              </svg>
                            )}
                            <ThreeDotsMenu
                              onEdit={() =>
                                setPrompt({
                                  kind: 'rename-course',
                                  course: { ...course, program: catLabel === 'Module Mastery' ? 'MODULE_MASTERY' : 'COURSE_COMPLETE' },
                                })
                              }
                              onDelete={() =>
                                setConfirmDel({
                                  kind: 'course',
                                  title: course.name,
                                  id: course.courseId,
                                  extra: { program: catLabel === 'Module Mastery' ? 'MODULE_MASTERY' : 'COURSE_COMPLETE' },
                                })
                              }
                            />
                          </div>
                        </div>
                        {catLabel === 'Module Mastery' && expandedCourseId === course.courseId && (
                          <div className="border-t border-[#ebe7e9] bg-white px-2 py-1">
                            <div className="flex justify-end pb-1">
                              <button
                                type="button"
                                onClick={() => setPrompt({ kind: 'module', course })}
                                className="text-[11px] font-medium text-[#ef62a4]"
                              >
                                + Module
                              </button>
                            </div>
                            {expandingBusy ? (
                              <div className="flex justify-center py-4">
                                <Spinner />
                              </div>
                            ) : (
                              (modulesByCourse[course.courseId] || []).map((mod) => (
                                <div key={mod.moduleId} className="flex items-center justify-between border-t border-[#ebe7e9] py-2 pl-4 pr-2 first:border-t-0">
                                  <button
                                    type="button"
                                    className="flex-1 text-left text-[12px] text-[#220814]"
                                    onClick={() => handleModuleClick({ ...course, program: 'MODULE_MASTERY' }, mod)}
                                  >
                                    {mod.name}
                                    <span className="ml-2 text-[10px] text-[#8a7c82]">({formatNumber(mod.questionCount)})</span>
                                  </button>
                                  <ThreeDotsMenu
                                    onEdit={() => setPrompt({ kind: 'rename-module', course, module: mod })}
                                    onDelete={() =>
                                      setConfirmDel({
                                        kind: 'module',
                                        title: mod.name,
                                        id: mod.moduleId,
                                        extra: { courseId: course.courseId },
                                      })
                                    }
                                  />
                                </div>
                              ))
                            )}
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                </div>
              )
            })}

            <div className="space-y-0 overflow-hidden rounded-[12px] bg-white">
              <div className="flex items-start justify-between rounded-[12px] border border-[#ebe7e9] p-4">
                <button type="button" onClick={goNclexQuestions} className="flex-1 text-left">
                  <p className="mb-1 text-[12px] text-[#8a7c82]">NCLEX Ready</p>
                  <h2 className="text-[20px] font-bold text-[#220814]">{formatNumber(stats.nclexReady.total)}</h2>
                  <p className="mt-2 text-[11px] text-[#ef62a4]">View questions →</p>
                </button>
              </div>
              <div className="border-t border-[#ebe7e9] px-3 py-2 text-[10px] text-[#8a7c82]">
                {Object.entries(stats.nclexReady.byType || {})
                  .slice(0, 4)
                  .map(([k, v]) => (
                    <span key={k} className="mr-2">
                      {k}: {v}
                    </span>
                  ))}
              </div>
            </div>
          </div>
        ) : null}

        {prompt?.kind === 'course-mm' && (
          <SimplePromptModal
            title="New course (Module Mastery)"
            initial=""
            busy={busy}
            onClose={() => setPrompt(null)}
            onSave={async (name) => {
              setBusy(true)
              try {
                await createCourse('MODULE_MASTERY', name)
                setPrompt(null)
              } finally {
                setBusy(false)
              }
            }}
          />
        )}
        {prompt?.kind === 'course-cc' && (
          <SimplePromptModal
            title="New course (Course Complete)"
            initial=""
            busy={busy}
            onClose={() => setPrompt(null)}
            onSave={async (name) => {
              setBusy(true)
              try {
                await createCourse('COURSE_COMPLETE', name)
                setPrompt(null)
              } finally {
                setBusy(false)
              }
            }}
          />
        )}
        {prompt?.kind === 'module' && prompt.course && (
          <SimplePromptModal
            title="New module"
            initial=""
            busy={busy}
            onClose={() => setPrompt(null)}
            onSave={async (name) => {
              setBusy(true)
              try {
                await createModule(prompt.course!.courseId, name)
                setPrompt(null)
              } finally {
                setBusy(false)
              }
            }}
          />
        )}
        {prompt?.kind === 'rename-course' && prompt.course && (
          <SimplePromptModal
            title="Rename course"
            initial={prompt.course.name}
            busy={busy}
            onClose={() => setPrompt(null)}
            onSave={async (name) => {
              setBusy(true)
              try {
                await updateCourse(prompt.course!.program as 'MODULE_MASTERY' | 'COURSE_COMPLETE', prompt.course!.courseId, name)
                setPrompt(null)
              } finally {
                setBusy(false)
              }
            }}
          />
        )}
        {prompt?.kind === 'rename-module' && prompt.course && prompt.module && (
          <SimplePromptModal
            title="Rename module"
            initial={prompt.module.name}
            busy={busy}
            onClose={() => setPrompt(null)}
            onSave={async (name) => {
              setBusy(true)
              try {
                await updateModule(prompt.course!.courseId, prompt.module!.moduleId, name)
                setPrompt(null)
              } finally {
                setBusy(false)
              }
            }}
          />
        )}

        {confirmDel?.kind === 'course' && confirmDel.extra?.program && (
          <ConfirmModal
            title="Delete course and all questions?"
            body={confirmDel.title}
            busy={busy}
            onClose={() => setConfirmDel(null)}
            onConfirm={async () => {
              setBusy(true)
              try {
                await deleteCourse(confirmDel.extra!.program as 'MODULE_MASTERY' | 'COURSE_COMPLETE', confirmDel.id)
                setConfirmDel(null)
                setExpandedCourseId(null)
              } finally {
                setBusy(false)
              }
            }}
          />
        )}
        {confirmDel?.kind === 'module' && confirmDel.extra?.courseId && (
          <ConfirmModal
            title="Delete module and all its questions?"
            body={confirmDel.title}
            busy={busy}
            onClose={() => setConfirmDel(null)}
            onConfirm={async () => {
              setBusy(true)
              try {
                await deleteModule(confirmDel.extra!.courseId!, confirmDel.id)
                setConfirmDel(null)
              } finally {
                setBusy(false)
              }
            }}
          />
        )}
      </div>
    )
  }

  /* ── Select course ── */
  if (viewMode === 'select-course' && category !== 'All Questions' && category !== 'NCLEX Ready') {
    const list = coursesForSelect().filter((c) => !searchQuery.trim() || c.name.toLowerCase().includes(searchQuery.toLowerCase()))
    const prog = category === 'Module Mastery' ? 'MODULE_MASTERY' : 'COURSE_COMPLETE'
    return (
      <div className="space-y-4">
        <div className="flex items-center gap-2 text-[13px]">
          <button type="button" onClick={backDashboard} className="text-[#220814] hover:text-[#ef62a4]">
            ← Back
          </button>
          <span className="text-[#8a7c82]">›</span>
          <span className="text-[#220814]">{category}</span>
        </div>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-[16px] font-semibold text-[#220814]">Select a course</h2>
          <button
            type="button"
            onClick={() => setPrompt({ kind: category === 'Module Mastery' ? 'course-mm' : 'course-cc' })}
            className="rounded-[8px] bg-[#fff8fc] px-3 py-1.5 text-[12px] font-medium text-[#ef62a4]"
          >
            + Add course
          </button>
        </div>
        <div className="relative max-w-md">
          <input
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search courses"
            className="h-10 w-full rounded-[8px] border border-[#ebe7e9] bg-white pl-4 pr-10 text-[13px] text-[#220814]"
          />
        </div>
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-4">
          {list.map((course) => (
            <div key={course.courseId} className="rounded-[12px] border border-[#ebe7e9] bg-white p-4">
              <div className="mb-2 flex items-start justify-between gap-2">
                <button type="button" onClick={() => void handleCourseClick(course, category)} className="min-w-0 flex-1 text-left">
                  <h3 className="text-[14px] font-medium text-[#220814]">{course.name}</h3>
                  <p className="text-[11px] text-[#8a7c82]">{formatNumber(course.questionCount)} questions</p>
                </button>
                <ThreeDotsMenu
                  onEdit={() =>
                    setPrompt({
                      kind: 'rename-course',
                      course: { ...course, program: prog },
                    })
                  }
                  onDelete={() =>
                    setConfirmDel({
                      kind: 'course',
                      title: course.name,
                      id: course.courseId,
                      extra: { program: prog },
                    })
                  }
                />
              </div>
              <button
                type="button"
                onClick={() => void handleCourseClick(course, category)}
                className="text-[12px] font-medium text-[#ef62a4] hover:underline"
              >
                {category === 'Module Mastery' ? 'View modules' : 'View questions'}
              </button>
            </div>
          ))}
        </div>

        {prompt?.kind === 'course-mm' && (
          <SimplePromptModal
            title="New course (Module Mastery)"
            initial=""
            busy={busy}
            onClose={() => setPrompt(null)}
            onSave={async (name) => {
              setBusy(true)
              try {
                await createCourse('MODULE_MASTERY', name)
                setPrompt(null)
              } finally {
                setBusy(false)
              }
            }}
          />
        )}
        {prompt?.kind === 'course-cc' && (
          <SimplePromptModal
            title="New course (Course Complete)"
            initial=""
            busy={busy}
            onClose={() => setPrompt(null)}
            onSave={async (name) => {
              setBusy(true)
              try {
                await createCourse('COURSE_COMPLETE', name)
                setPrompt(null)
              } finally {
                setBusy(false)
              }
            }}
          />
        )}
        {prompt?.kind === 'rename-course' && prompt.course && (
          <SimplePromptModal
            title="Rename course"
            initial={prompt.course.name}
            busy={busy}
            onClose={() => setPrompt(null)}
            onSave={async (name) => {
              setBusy(true)
              try {
                await updateCourse(prompt.course!.program as 'MODULE_MASTERY' | 'COURSE_COMPLETE', prompt.course!.courseId, name)
                setPrompt(null)
              } finally {
                setBusy(false)
              }
            }}
          />
        )}
        {confirmDel?.kind === 'course' && confirmDel.extra?.program && (
          <ConfirmModal
            title="Delete course and all questions?"
            body={confirmDel.title}
            busy={busy}
            onClose={() => setConfirmDel(null)}
            onConfirm={async () => {
              setBusy(true)
              try {
                await deleteCourse(confirmDel.extra!.program as 'MODULE_MASTERY' | 'COURSE_COMPLETE', confirmDel.id)
                setConfirmDel(null)
              } finally {
                setBusy(false)
              }
            }}
          />
        )}
      </div>
    )
  }

  /* ── Select module ── */
  if (viewMode === 'select-module' && category === 'Module Mastery' && selectedCourse) {
    const mods = modulesByCourse[selectedCourse.courseId]
    return (
      <div className="space-y-4">
        <div className="flex items-center gap-2 text-[13px]">
          <button type="button" onClick={backDashboard} className="text-[#220814] hover:text-[#ef62a4]">
            ← Back
          </button>
          <span className="text-[#8a7c82]">›</span>
          <button type="button" onClick={backCourses} className="text-[#8a7c82] hover:text-[#220814]">
            {category}
          </button>
          <span className="text-[#8a7c82]">›</span>
          <span className="text-[#220814]">{selectedCourse.name}</span>
        </div>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-[16px] font-semibold text-[#220814]">Select module</h2>
          <button
            type="button"
            onClick={() => setPrompt({ kind: 'module', course: selectedCourse })}
            className="rounded-[8px] bg-[#fff8fc] px-3 py-1.5 text-[12px] font-medium text-[#ef62a4]"
          >
            + Add module
          </button>
        </div>
        <div className="relative max-w-md">
          <input
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search modules"
            className="h-10 w-full rounded-[8px] border border-[#ebe7e9] bg-white pl-4 pr-10 text-[13px]"
          />
        </div>
        {!mods ? (
          <div className="flex justify-center py-12">
            <Spinner />
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-4">
            {mods
              .filter((m) => !searchQuery.trim() || m.name.toLowerCase().includes(searchQuery.toLowerCase()))
              .map((mod) => (
                <div key={mod.moduleId} className="rounded-[12px] border border-[#ebe7e9] bg-white p-4">
                  <div className="mb-2 flex items-start justify-between gap-2">
                    <button type="button" onClick={() => handleModuleClick(selectedCourse, mod)} className="min-w-0 flex-1 text-left">
                      <h3 className="text-[14px] font-medium text-[#220814]">{mod.name}</h3>
                      <p className="text-[11px] text-[#8a7c82]">{formatNumber(mod.questionCount)} questions</p>
                    </button>
                    <ThreeDotsMenu
                      onEdit={() => setPrompt({ kind: 'rename-module', course: selectedCourse, module: mod })}
                      onDelete={() =>
                        setConfirmDel({ kind: 'module', title: mod.name, id: mod.moduleId, extra: { courseId: selectedCourse.courseId } })
                      }
                    />
                  </div>
                  <button
                    type="button"
                    onClick={() => handleModuleClick(selectedCourse, mod)}
                    className="text-[12px] font-medium text-[#ef62a4] hover:underline"
                  >
                    View questions
                  </button>
                </div>
              ))}
          </div>
        )}

        {prompt?.kind === 'module' && prompt.course && (
          <SimplePromptModal
            title="New module"
            initial=""
            busy={busy}
            onClose={() => setPrompt(null)}
            onSave={async (name) => {
              setBusy(true)
              try {
                await createModule(prompt.course!.courseId, name)
                setPrompt(null)
              } finally {
                setBusy(false)
              }
            }}
          />
        )}
        {prompt?.kind === 'rename-module' && prompt.course && prompt.module && (
          <SimplePromptModal
            title="Rename module"
            initial={prompt.module.name}
            busy={busy}
            onClose={() => setPrompt(null)}
            onSave={async (name) => {
              setBusy(true)
              try {
                await updateModule(prompt.course!.courseId, prompt.module!.moduleId, name)
                setPrompt(null)
              } finally {
                setBusy(false)
              }
            }}
          />
        )}
        {confirmDel?.kind === 'module' && confirmDel.extra?.courseId && (
          <ConfirmModal
            title="Delete module and all questions?"
            body={confirmDel.title}
            busy={busy}
            onClose={() => setConfirmDel(null)}
            onConfirm={async () => {
              setBusy(true)
              try {
                await deleteModule(confirmDel.extra!.courseId!, confirmDel.id)
                setConfirmDel(null)
              } finally {
                setBusy(false)
              }
            }}
          />
        )}
      </div>
    )
  }

  /* ── Bulk JSON upload ── */
  if (viewMode === 'bulk-upload') {
    const ctx = bulkUploadContext()
    if (!ctx) {
      return (
        <div className="space-y-4 p-2">
          <p className="text-[13px] text-[#8a7c82]">Choose a course (and module if needed) before bulk upload.</p>
          <button
            type="button"
            onClick={() => setViewMode('questions')}
            className="rounded-[8px] border border-[#ebe7e9] bg-white px-4 py-2 text-[13px] text-[#220814]"
          >
            Back to questions
          </button>
        </div>
      )
    }
    return (
      <QuestionBankBulkUpload
        program={ctx.program}
        courseId={ctx.courseId}
        moduleId={ctx.moduleId}
        contextTitle={ctx.title}
        onBack={() => setViewMode('questions')}
        onSuccess={async () => {
          await refreshStats()
          void fetchQuestions(null)
        }}
      />
    )
  }

  /* ── Questions view ── */
  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-2 text-[13px]">
        <button type="button" onClick={backDashboard} className="text-[#220814] hover:text-[#ef62a4]">
          ← Question Bank
        </button>
        {category !== 'All Questions' && (
          <>
            <span className="text-[#8a7c82]">›</span>
            <button type="button" onClick={backCourses} className="text-[#8a7c82] hover:text-[#220814]">
              {category}
            </button>
          </>
        )}
        {selectedCourse && category === 'Module Mastery' && (
          <>
            <span className="text-[#8a7c82]">›</span>
            <button type="button" onClick={backModules} className="text-[#8a7c82] hover:text-[#220814]">
              {selectedCourse.name}
            </button>
          </>
        )}
        {selectedCourse && category === 'Course Complete' && (
          <>
            <span className="text-[#8a7c82]">›</span>
            <span className="text-[#220814]">{selectedCourse.name}</span>
          </>
        )}
        {selectedModule && (
          <>
            <span className="text-[#8a7c82]">›</span>
            <span className="text-[#220814]">{selectedModule.name}</span>
          </>
        )}
        {category === 'NCLEX Ready' && (
          <>
            <span className="text-[#8a7c82]">›</span>
            <span className="text-[#220814]">Questions</span>
          </>
        )}
        {category === 'All Questions' && (
          <>
            <span className="text-[#8a7c82]">›</span>
            <span className="text-[#220814]">All</span>
          </>
        )}
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            className="flex items-center gap-2 rounded-[8px] border border-[#ebe7e9] bg-white px-3 py-2 text-[13px] text-[#220814]"
          >
            <img src={filterIcon} alt="" className="h-4 w-4" />
            Filter
          </button>
          <input
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search question text"
            className="h-9 w-[280px] rounded-[8px] border border-[#ebe7e9] bg-white px-3 text-[13px] text-[#220814]"
          />
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {category !== 'All Questions' && (
            <>
              <button
                type="button"
                onClick={openCreateQuestion}
                disabled={
                  category === 'Module Mastery'
                    ? !selectedCourse || !selectedModule
                    : category === 'Course Complete'
                      ? !selectedCourse
                      : category === 'NCLEX Ready'
                        ? false
                        : true
                }
                className="rounded-[8px] bg-linear-to-br from-[#ef62a4] to-[#fc298c] px-4 py-2 text-[12px] font-medium text-white disabled:opacity-40"
              >
                + Add question
              </button>
              <button
                type="button"
                onClick={() => setViewMode('bulk-upload')}
                disabled={!canOpenBulkUpload}
                className="rounded-[8px] border border-[#ebe7e9] bg-white px-4 py-2 text-[12px] font-medium text-[#220814] hover:bg-[#fafafa] disabled:opacity-40"
              >
                Bulk upload (JSON)
              </button>
            </>
          )}
          <span className="text-[13px] text-[#8a7c82]">
            {listLoading ? 'Loading…' : questions.length ? `${startIdx}–${endIdx}` : '0'}
            {nextCursor || pageIndex > 0 ? ' · more with pages' : ''}
          </span>
          <button
            type="button"
            disabled={pageIndex === 0 || listLoading}
            onClick={handlePrevPage}
            className="flex h-8 w-8 items-center justify-center rounded-[8px] border border-[#ebe7e9] bg-white disabled:opacity-40"
          >
            <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
              <path d="M10 12L6 8L10 4" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
            </svg>
          </button>
          <button
            type="button"
            disabled={!nextCursor || listLoading}
            onClick={handleNextPage}
            className="flex h-8 w-8 items-center justify-center rounded-[8px] border border-[#ebe7e9] bg-white disabled:opacity-40"
          >
            <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
              <path d="M6 4L10 8L6 12" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
            </svg>
          </button>
        </div>
      </div>

      <div className="flex flex-wrap gap-2">
        {QUESTION_TYPE_CHIPS.map((type) => (
          <button
            key={type}
            type="button"
            onClick={() => setSelectedQuestionType(type)}
            className={`rounded-full border px-4 py-1.5 text-[12px] transition-colors ${
              selectedQuestionType === type
                ? 'border-[#ef62a4] bg-[#fff8fc] text-[#ef62a4]'
                : 'border-[#ebe7e9] bg-white text-[#8a7c82] hover:bg-[#fafafa]'
            }`}
          >
            {type}
          </button>
        ))}
      </div>

      {listLoading && !questions.length ? (
        <div className="flex justify-center py-20">
          <Spinner />
        </div>
      ) : (
        <div className="space-y-4">
          {questions.map((q, i) => (
            <div key={q.questionId} className="rounded-[12px] border border-[#ebe7e9] bg-white p-6">
              <div className="mb-2 flex items-start justify-between gap-3">
                <div className="min-w-0 flex-1">
                  <div className="mb-1 flex flex-wrap items-center gap-2">
                    <span className="text-[12px] font-semibold text-[#220814]">{startIdx + i}.</span>
                    <span className="rounded-full bg-[#f5f5f5] px-2 py-0.5 text-[10px] text-[#8a7c82]">
                      {q.examQuestionType && EXAM_TYPE_LABELS[q.examQuestionType as ExamQuestionType]
                        ? EXAM_TYPE_LABELS[q.examQuestionType as ExamQuestionType]
                        : q.questionType}
                    </span>
                    {q.points != null && q.points > 1 && (
                      <span className="rounded-full bg-[#fff8fc] px-2 py-0.5 text-[10px] text-[#ef62a4]">{q.points} pts</span>
                    )}
                    {q.tags?.map((t) => (
                      <span key={t} className="rounded-full bg-[#fff8fc] px-2 py-0.5 text-[10px] text-[#ef62a4]">
                        {t}
                      </span>
                    ))}
                  </div>
                  <p className="text-[13px] leading-relaxed text-[#220814]">{q.stemPlain || '(No preview)'}</p>
                </div>
                <ThreeDotsMenu
                  onEdit={() => navigate(`/question-bank/q/${q.questionId}`)}
                  onDelete={() => setConfirmDel({ kind: 'question', title: q.stemPlain?.slice(0, 80) || 'Question', id: q.questionId })}
                />
              </div>
            </div>
          ))}
          {!questions.length && !listLoading && (
            <p className="py-12 text-center text-[13px] text-[#8a7c82]">No questions in this view yet.</p>
          )}
        </div>
      )}

      {confirmDel?.kind === 'question' && (
        <ConfirmModal
          title="Delete this question?"
          body={confirmDel.title}
          busy={busy}
          onClose={() => setConfirmDel(null)}
          onConfirm={async () => {
            setBusy(true)
            try {
              await deleteQuestion(confirmDel.id)
              setConfirmDel(null)
              void fetchQuestions(currentListCursor)
              void refreshStats()
            } finally {
              setBusy(false)
            }
          }}
        />
      )}
    </div>
  )
}
