/**
 * Canonical types — matches userfrontend/QuestionData.ts `QuestionType`
 * Scoring: default 1 mark; `multiple_answer` uses `points` = number of correct selections (or override).
 */
export const EXAM_QUESTION_TYPES = [
  'mcq',
  'true_false',
  'fill_in_blank',
  'multiple_answer',
  'ordered_response',
  'matrix_grid',
  'cloze_drop',
  'hotspot',
  'caseStudy',
] as const

export type ExamQuestionType = (typeof EXAM_QUESTION_TYPES)[number]

export const EXAM_TYPE_LABELS: Record<ExamQuestionType, string> = {
  mcq: 'Multiple choice (single answer)',
  true_false: 'True / False',
  fill_in_blank: 'Fill in the blank',
  multiple_answer: 'Select N that apply',
  ordered_response: 'Ordered response (drag order)',
  matrix_grid: 'Matrix / matching grid',
  cloze_drop: 'Cloze (dropdown blanks)',
  hotspot: 'Hotspot (image)',
  caseStudy: 'Case study (multi-part)',
}

/** DynamoDB sortKey prefix */
export const EXAM_TYPE_TO_CODE: Record<ExamQuestionType, string> = {
  mcq: 'MCQ',
  true_false: 'TRUE_FALSE',
  fill_in_blank: 'FILL_BLANK',
  multiple_answer: 'MULTIPLE_ANSWER',
  ordered_response: 'ORDERED_RESPONSE',
  matrix_grid: 'MATRIX_GRID',
  cloze_drop: 'CLOZE_DROP',
  hotspot: 'HOTSPOT',
  caseStudy: 'CASE_STUDY',
}

export type QuestionTypeFilterChip = 'All question types' | ExamQuestionType

export const QUESTION_TYPE_CHIPS: QuestionTypeFilterChip[] = [
  'All question types',
  ...EXAM_QUESTION_TYPES,
]

export interface MatrixPairRow {
  prompt: string
  match: string
  /** Comma-separated → stored as string[] on save */
  matchMulti?: string
}

export interface HotspotDef {
  id: string
  x: number
  y: number
}
