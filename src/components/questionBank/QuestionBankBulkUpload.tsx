import { useState } from 'react'
import * as api from '../../api/questionBankApi'
import type { QuestionProgram } from '../../types/questionBank'
import { EXAM_QUESTION_TYPES, EXAM_TYPE_LABELS } from '../../types/examQuestion'
import type { ExamQuestionType } from '../../types/examQuestion'

const SAMPLE_JSON = `[
  {
    "examQuestionType": "multiple_answer",
    "stemHtml": "<p>Your question text</p>",
    "options": ["First option", "Second option", "Third option", "Fourth option"],
    "correctAnswer": [0, 2],
    "rationaleHtml": "<p>Why these answers are correct.</p>"
  }
]`

const MAX_PER_REQUEST = 500

type Props = {
  program: QuestionProgram
  courseId?: string
  moduleId?: string
  contextTitle: string
  onBack: () => void
  onSuccess: () => void | Promise<void>
}

export default function QuestionBankBulkUpload({
  program,
  courseId,
  moduleId,
  contextTitle,
  onBack,
  onSuccess,
}: Props) {
  const [jsonText, setJsonText] = useState(SAMPLE_JSON)
  const [defaultType, setDefaultType] = useState<ExamQuestionType | ''>('')
  const [busy, setBusy] = useState(false)
  const [parseError, setParseError] = useState<string | null>(null)
  const [result, setResult] = useState<api.BulkCreateQuestionsResult | null>(null)

  const handleSubmit = async () => {
    setParseError(null)
    setResult(null)
    let rows: unknown
    try {
      rows = JSON.parse(jsonText)
    } catch {
      setParseError('Invalid JSON — check brackets, commas, and quotes.')
      return
    }
    if (!Array.isArray(rows)) {
      setParseError('Root value must be a JSON array of question objects.')
      return
    }
    if (rows.length === 0) {
      setParseError('Add at least one question.')
      return
    }
    if (rows.length > MAX_PER_REQUEST) {
      setParseError(`Maximum ${MAX_PER_REQUEST} questions per upload. Split your file into multiple batches.`)
      return
    }
    const questions = rows.map((r) => (r && typeof r === 'object' ? (r as Record<string, unknown>) : {}))

    setBusy(true)
    try {
      const data = await api.bulkCreateQuestions({
        program,
        courseId,
        moduleId,
        questions,
        defaultExamQuestionType: defaultType || undefined,
      })
      setResult(data)
      if (data.createdCount > 0) {
        await onSuccess()
      }
    } catch (e) {
      setParseError(api.questionBankErrorMessage(e))
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center gap-2 text-[13px]">
        <button type="button" onClick={onBack} className="text-[#220814] hover:text-[#ef62a4]">
          ← Back to questions
        </button>
        <span className="text-[#8a7c82]">›</span>
        <span className="font-medium text-[#220814]">Bulk upload</span>
        <span className="text-[#8a7c82]">·</span>
        <span className="text-[#613d4e]">{contextTitle}</span>
      </div>

      <div className="rounded-[12px] border border-[#ebe7e9] bg-white p-6">
        <h2 className="text-[16px] font-semibold text-[#220814]">Import many questions (JSON)</h2>
        <p className="mt-2 text-[13px] leading-relaxed text-[#613d4e]">
          Paste an array of objects. Each object uses the same fields as a single question:{' '}
          <code className="rounded bg-[#fafafa] px-1 text-[12px]">examQuestionType</code>,{' '}
          <code className="rounded bg-[#fafafa] px-1 text-[12px]">stemHtml</code> (or plain{' '}
          <code className="rounded bg-[#fafafa] px-1 text-[12px]">stem</code>),{' '}
          <code className="rounded bg-[#fafafa] px-1 text-[12px]">options</code>,{' '}
          <code className="rounded bg-[#fafafa] px-1 text-[12px]">correctAnswer</code> (0-based indices or A–F; for{' '}
          <code className="rounded bg-[#fafafa] px-1 text-[12px]">mcq</code> one value),{' '}
          <code className="rounded bg-[#fafafa] px-1 text-[12px]">rationaleHtml</code> or{' '}
          <code className="rounded bg-[#fafafa] px-1 text-[12px]">rationale</code>. Mix types in one array, or choose a default
          type below and omit <code className="rounded bg-[#fafafa] px-1 text-[12px]">examQuestionType</code> on each row. Up to{' '}
          {MAX_PER_REQUEST} rows per upload.
        </p>

        <div className="mt-4">
          <label className="mb-1.5 block text-[12px] font-medium text-[#220814]">
            Default question type (optional)
          </label>
          <select
            value={defaultType}
            onChange={(e) => setDefaultType((e.target.value || '') as ExamQuestionType | '')}
            className="h-10 w-full max-w-md rounded-[8px] border border-[#ebe7e9] bg-white px-3 text-[13px] text-[#220814] md:w-auto"
          >
            <option value="">Each row must include examQuestionType</option>
            {EXAM_QUESTION_TYPES.map((t) => (
              <option key={t} value={t}>
                {EXAM_TYPE_LABELS[t]} ({t})
              </option>
            ))}
          </select>
        </div>

        <div className="mt-4">
          <div className="mb-1.5 flex flex-wrap items-center justify-between gap-2">
            <label className="text-[12px] font-medium text-[#220814]">JSON array</label>
            <button
              type="button"
              onClick={() => setJsonText(SAMPLE_JSON)}
              className="text-[12px] text-[#ef62a4] hover:underline"
            >
              Reset to sample
            </button>
          </div>
          <textarea
            value={jsonText}
            onChange={(e) => setJsonText(e.target.value)}
            spellCheck={false}
            className="min-h-[280px] w-full rounded-[8px] border border-[#ebe7e9] bg-[#fafafa] p-4 font-mono text-[12px] leading-relaxed text-[#220814] focus:border-[#ef62a4] focus:outline-none"
            placeholder="[ { ... }, { ... } ]"
          />
        </div>

        {parseError && (
          <div className="mt-4 rounded-[8px] border border-red-200 bg-red-50 px-4 py-3 text-[13px] text-red-800">
            {parseError}
          </div>
        )}

        {result && (
          <div
            className={`mt-4 rounded-[8px] border px-4 py-3 text-[13px] ${
              result.failedCount > 0
                ? 'border-amber-200 bg-amber-50 text-amber-950'
                : 'border-green-200 bg-green-50 text-green-900'
            }`}
          >
            <p className="font-medium">
              Created {result.createdCount} · Failed {result.failedCount}
            </p>
            {result.failed.length > 0 && (
              <ul className="mt-2 max-h-40 list-inside list-disc overflow-y-auto text-[12px]">
                {result.failed.slice(0, 30).map((f) => (
                  <li key={f.index}>
                    Row {f.index + 1}: {f.error}
                  </li>
                ))}
                {result.failed.length > 30 && <li>…and {result.failed.length - 30} more</li>}
              </ul>
            )}
          </div>
        )}

        <div className="mt-6 flex flex-wrap gap-3">
          <button
            type="button"
            disabled={busy}
            onClick={() => void handleSubmit()}
            className="rounded-[8px] bg-linear-to-br from-[#ef62a4] to-[#fc298c] px-5 py-2.5 text-[13px] font-medium text-white disabled:opacity-50"
          >
            {busy ? 'Uploading…' : 'Upload to question bank'}
          </button>
          <button
            type="button"
            disabled={busy}
            onClick={onBack}
            className="rounded-[8px] border border-[#ebe7e9] bg-white px-5 py-2.5 text-[13px] text-[#220814]"
          >
            Cancel
          </button>
        </div>
      </div>
    </div>
  )
}
