import { createAuthenticatedApiClient } from './adminApi'
import type {
  QBQuestionFull,
  QBQuestionListItem,
  QBStats,
  QuestionProgram,
  QuestionTypeFilterChip,
  QBMatrixPair,
} from '../types/questionBank'

type CourseProgram = Extract<QuestionProgram, 'MODULE_MASTERY' | 'COURSE_COMPLETE'>

const BASE = import.meta.env.VITE_API_BASE_URL ?? 'https://api.nursevarsity.com'

const client = createAuthenticatedApiClient(`${BASE}/questionBank`)

function errMsg(e: unknown): string {
  const x = e as { response?: { data?: { error?: string; message?: string } }; message?: string }
  return x.response?.data?.error ?? x.response?.data?.message ?? x.message ?? 'Request failed'
}

export async function fetchStats(): Promise<QBStats> {
  const { data } = await client.get<{ success: boolean; stats: QBStats }>('/admin/stats')
  return data.stats
}

export async function createCourse(program: CourseProgram, name: string) {
  const { data } = await client.post<{ success: boolean; course: unknown }>('/admin/courses', { program, name })
  return data.course
}

export async function updateCourse(program: CourseProgram, courseId: string, name: string) {
  const { data } = await client.put<{ success: boolean; course: unknown }>(`/admin/courses/${courseId}`, { program, name })
  return data.course
}

export async function deleteCourse(program: CourseProgram, courseId: string) {
  await client.delete(`/admin/courses/${courseId}`, { params: { program } })
}

export async function fetchModules(courseId: string) {
  const { data } = await client.get<{ success: boolean; modules: unknown[] }>('/admin/modules', { params: { courseId } })
  return data.modules
}

export async function createModule(courseId: string, name: string) {
  const { data } = await client.post<{ success: boolean; module: unknown }>('/admin/modules', { courseId, name })
  return data.module
}

export async function updateModule(courseId: string, moduleId: string, name: string) {
  const { data } = await client.put<{ success: boolean; module: unknown }>(`/admin/modules/${moduleId}`, {
    courseId,
    name,
  })
  return data.module
}

export async function deleteModule(courseId: string, moduleId: string) {
  await client.delete(`/admin/modules/${moduleId}`, { params: { courseId } })
}

export interface ListQuestionsParams {
  program: QuestionProgram
  courseId?: string
  moduleId?: string
  questionType: QuestionTypeFilterChip | 'all'
  limit?: number
  cursor?: string | null
  search?: string
}

export async function listQuestions(params: ListQuestionsParams) {
  const q: Record<string, string | number | undefined> = {
    program: params.program,
    courseId: params.courseId,
    moduleId: params.moduleId,
    questionType: params.questionType === 'All question types' ? 'all' : String(params.questionType),
    limit: params.limit ?? 40,
    cursor: params.cursor || undefined,
    search: params.search?.trim() || undefined,
  }
  const { data } = await client.get<{
    success: boolean
    questions: QBQuestionListItem[]
    nextCursor: string | null
    hasMore: boolean
  }>('/admin/questions', { params: q })
  return data
}

export async function listQuestionsGlobal(
  limit?: number,
  cursor?: string | null,
  search?: string,
  questionType?: QuestionTypeFilterChip | 'all',
) {
  const { data } = await client.get<{
    success: boolean
    questions: QBQuestionListItem[]
    nextCursor: string | null
    hasMore: boolean
  }>('/admin/questions/global', {
    params: {
      limit,
      cursor: cursor || undefined,
      search: search?.trim() || undefined,
      questionType: questionType === 'All question types' || !questionType ? 'all' : String(questionType),
    },
  })
  return data
}

export async function getQuestion(questionId: string): Promise<QBQuestionFull> {
  const { data } = await client.get<{ success: boolean; question: QBQuestionFull }>(`/admin/questions/${questionId}`)
  return data.question
}

export interface BulkCreateQuestionsResult {
  success: boolean
  createdCount: number
  failedCount: number
  created: { index: number; questionId: string }[]
  failed: { index: number; error: string }[]
  error?: string
}

/** Up to 500 questions per request; each object matches POST /admin/questions body fields (program/courseId/moduleId optional if provided at top level). */
export async function bulkCreateQuestions(payload: {
  program: QuestionProgram
  courseId?: string
  moduleId?: string
  questions: Record<string, unknown>[]
  defaultExamQuestionType?: string
}): Promise<BulkCreateQuestionsResult> {
  const { data } = await client.post<BulkCreateQuestionsResult>('/admin/questions/bulk', payload)
  return data
}

export async function createQuestion(payload: {
  program: QuestionProgram
  courseId?: string
  moduleId?: string
  examQuestionType: string
  stemHtml: string
  options?: string[]
  correctAnswer?: unknown
  tags: string[]
  rationaleHtml?: string
  matrixPairs?: QBMatrixPair[]
  hotspots?: { id: string; x: number; y: number }[]
  imageUrl?: string
  caseStudyQuestions?: unknown[] | string
  headerTitle?: string
  points?: number
}) {
  const { data } = await client.post<{ success: boolean; question: QBQuestionFull }>('/admin/questions', payload)
  return data.question
}

export async function updateQuestion(
  questionId: string,
  payload: Partial<{
    stemHtml: string
    options: string[]
    correctAnswer: unknown
    tags: string[]
    rationaleHtml: string
    matrixPairs: QBMatrixPair[]
    hotspots: { id: string; x: number; y: number }[]
    imageUrl: string
    caseStudyQuestions: unknown[] | string
    headerTitle: string
    points: number
  }>,
) {
  const { data } = await client.put<{ success: boolean; question: QBQuestionFull }>(
    `/admin/questions/${questionId}`,
    payload,
  )
  return data.question
}

export async function deleteQuestion(questionId: string) {
  await client.delete(`/admin/questions/${questionId}`)
}

export { errMsg as questionBankErrorMessage }
