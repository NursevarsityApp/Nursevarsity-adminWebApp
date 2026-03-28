// Question Bank — admin UI + API alignment

import type { ExamQuestionType, QuestionTypeFilterChip } from './examQuestion'
import {
  EXAM_QUESTION_TYPES,
  EXAM_TYPE_LABELS,
  EXAM_TYPE_TO_CODE,
  QUESTION_TYPE_CHIPS,
} from './examQuestion'

export type { ExamQuestionType, QuestionTypeFilterChip }
export { EXAM_QUESTION_TYPES, EXAM_TYPE_LABELS, EXAM_TYPE_TO_CODE, QUESTION_TYPE_CHIPS }
export type { MatrixPairRow, HotspotDef } from './examQuestion'

export type QuestionProgram = 'MODULE_MASTERY' | 'COURSE_COMPLETE' | 'NCLEX_READY'

export type QuestionCategoryLabel = 'All Questions' | 'Module Mastery' | 'Course Complete' | 'NCLEX Ready'

export const PROGRAM: Record<QuestionCategoryLabel, QuestionProgram | 'ALL'> = {
  'All Questions': 'ALL',
  'Module Mastery': 'MODULE_MASTERY',
  'Course Complete': 'COURSE_COMPLETE',
  'NCLEX Ready': 'NCLEX_READY',
}

export interface QBCourse {
  program?: QuestionProgram
  courseId: string
  name: string
  questionCount: number
  createdAt: string
  updatedAt: string
}

export interface QBModule {
  courseId: string
  moduleId: string
  name: string
  questionCount: number
  createdAt: string
  updatedAt: string
}

export interface QBQuestionOption {
  id: string
  letter: string
  text: string
}

export interface QBMatrixPair {
  prompt: string
  match: string | string[]
}

export interface QBQuestionListItem {
  listKey: string
  sortKey: string
  questionId: string
  program: QuestionProgram
  courseId?: string | null
  moduleId?: string | null
  questionType: string
  examQuestionType?: ExamQuestionType
  typeCode: string
  stemPlain?: string
  tags?: string[]
  points?: number
  createdAt: string
  updatedAt: string
  rowNumber?: number
}

/** Full question for edit — options are string[] as stored for the mobile app */
export interface QBQuestionFull extends QBQuestionListItem {
  stemHtml: string
  stemUrl?: string | null
  questionText?: string
  options: string[] | QBQuestionOption[]
  correctAnswer: unknown
  rationaleHtml?: string
  rationaleUrl?: string | null
  matrixPairs?: QBMatrixPair[] | null
  hotspots?: { id: string; x: number; y: number }[] | null
  imageUrl?: string | null
  caseStudyQuestions?: unknown[] | null
  headerTitle?: string | null
}

export interface QBStats {
  all: { total: number; newlyAdded: number }
  moduleMastery: { total: number; newlyAdded: number; courses: QBCourse[] }
  courseComplete: { total: number; newlyAdded: number; courses: QBCourse[] }
  nclexReady: { total: number; newlyAdded: number; byType: Record<string, number> }
}
