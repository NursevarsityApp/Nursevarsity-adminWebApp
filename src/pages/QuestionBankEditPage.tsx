import { useCallback, useEffect, useRef, useState } from 'react'
import { useNavigate, useParams, useSearchParams } from 'react-router-dom'
import * as api from '../api/questionBankApi'
import type { QBMatrixPair, QBQuestionFull, QuestionProgram } from '../types/questionBank'
import {
  EXAM_QUESTION_TYPES,
  EXAM_TYPE_LABELS,
  type ExamQuestionType,
} from '../types/examQuestion'

interface ToolbarBtn { label: string; title: string; command: string; value?: string; btnClass?: string }
const TOOLBAR_BUTTONS: ToolbarBtn[] = [
  { label: 'B',       command: 'bold',                title: 'Bold',      btnClass: 'font-bold' },
  { label: 'I',       command: 'italic',              title: 'Italic',    btnClass: 'italic' },
  { label: 'U',       command: 'underline',           title: 'Underline', btnClass: 'underline' },
  { label: 'H1',      command: 'formatBlock',         title: 'Heading 1', value: 'h1', btnClass: 'font-bold' },
  { label: 'H2',      command: 'formatBlock',         title: 'Heading 2', value: 'h2', btnClass: 'font-semibold' },
  { label: 'H3',      command: 'formatBlock',         title: 'Heading 3', value: 'h3', btnClass: 'font-semibold' },
  { label: 'H4',      command: 'formatBlock',         title: 'Heading 4', value: 'h4' },
  { label: 'H5',      command: 'formatBlock',         title: 'Heading 5', value: 'h5' },
  { label: '—',       command: 'insertHorizontalRule',title: 'Divider' },
  { label: '• List',  command: 'insertUnorderedList', title: 'Bullet list' },
  { label: '1. List', command: 'insertOrderedList',   title: 'Numbered list' },
]

function optionsToStrings(opts: unknown): string[] {
  if (!Array.isArray(opts)) return []
  if (opts.length && typeof opts[0] === 'object' && opts[0] !== null && 'text' in (opts[0] as object)) {
    return (opts as { text: string }[]).map((o) => String(o.text ?? '').trim()).filter(Boolean)
  }
  return (opts as string[]).map((s) => String(s).trim()).filter(Boolean)
}

function letterForIndex(i: number) {
  return i < 26 ? String.fromCharCode(65 + i) : String(i + 1)
}

function defaultOptionRows(n: number) {
  return Array.from({ length: n }, () => '')
}

function Spinner({ sm }: { sm?: boolean }) {
  const s = sm ? 'h-4 w-4' : 'h-7 w-7'
  return (
    <svg className={`${s} animate-spin text-[#ef62a4]`} viewBox="0 0 24 24" fill="none">
      <circle cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="3" strokeDasharray="32" strokeDashoffset="12" />
    </svg>
  )
}

type Toast = { id: number; type: 'success' | 'error'; text: string }

function matrixToRows(pairs: QBMatrixPair[] | null | undefined): { prompt: string; match: string; matchMulti: string }[] {
  if (!pairs?.length) return [{ prompt: '', match: '', matchMulti: '' }]
  return pairs.map((p) => ({
    prompt: p.prompt,
    match: typeof p.match === 'string' ? p.match : '',
    matchMulti: Array.isArray(p.match) ? p.match.join(', ') : '',
  }))
}

function rowsToMatrix(rows: { prompt: string; match: string; matchMulti: string }[]): QBMatrixPair[] {
  return rows
    .filter((r) => r.prompt.trim())
    .map((r) => {
      const multi = r.matchMulti.trim()
      if (multi) {
        return { prompt: r.prompt.trim(), match: multi.split(',').map((s) => s.trim()).filter(Boolean) }
      }
      return { prompt: r.prompt.trim(), match: r.match.trim() }
    })
}

export default function QuestionBankEditPage() {
  const navigate = useNavigate()
  const { questionId } = useParams<{ questionId: string }>()
  const [searchParams] = useSearchParams()

  const isNew = questionId === 'new'
  const program = (searchParams.get('program') || '') as QuestionProgram
  const courseId = searchParams.get('courseId') || ''
  const moduleId = searchParams.get('moduleId') || ''

  const [examType, setExamType] = useState<ExamQuestionType>('mcq')
  const [optionRows, setOptionRows] = useState<string[]>(() => defaultOptionRows(4))
  const [correctMcq, setCorrectMcq] = useState('A')
  const [correctTf, setCorrectTf] = useState<'true' | 'false'>('true')
  const [fillCorrect, setFillCorrect] = useState('')
  const [multiCorrect, setMultiCorrect] = useState<Set<string>>(() => new Set(['A']))
  const [orderedLetters, setOrderedLetters] = useState('')
  const [matrixRows, setMatrixRows] = useState(() => [{ prompt: '', match: '', matchMulti: '' }])
  const [clozeCorrect, setClozeCorrect] = useState('')
  const [imageUrl, setImageUrl] = useState('')
  const [hotspotJson, setHotspotJson] = useState('[\n  { "id": "hs1", "x": 0.5, "y": 0.5 }\n]')
  const [hotspotCorrectJson, setHotspotCorrectJson] = useState('[{ "x": 0.3, "y": 0.7 }]')
  const [caseHeader, setCaseHeader] = useState('')
  const [caseJson, setCaseJson] = useState('[\n  {\n    "id": "sub-1",\n    "questionType": "mcq",\n    "questionText": "…",\n    "options": ["A","B","C","D"],\n    "correctAnswer": "A"\n  }\n]')
  const [pointsOverride, setPointsOverride] = useState('')
  const [tags, setTags] = useState<string[]>([])
  const [tagInput, setTagInput] = useState('')
  const [stemContent, setStemContent] = useState('')
  const [rationaleContent, setRationaleContent] = useState('')

  const [isFetching, setIsFetching] = useState(!isNew)
  const [isSaving, setIsSaving] = useState(false)
  const [toasts, setToasts] = useState<Toast[]>([])

  const stemRef = useRef<HTMLDivElement>(null)
  const ratRef = useRef<HTMLDivElement>(null)
  const pendingStem = useRef('')
  const pendingRat = useRef('')

  const addToast = useCallback((type: Toast['type'], text: string) => {
    const id = Date.now()
    setToasts((p) => [...p, { id, type, text }])
    setTimeout(() => setToasts((p) => p.filter((t) => t.id !== id)), 5000)
  }, [])

  const syncTypeDefaults = useCallback((t: ExamQuestionType) => {
    if (t === 'mcq' && optionRows.length < 2) setOptionRows(defaultOptionRows(4))
    if (t === 'true_false') {
      /* stem only */
    }
    if (t === 'ordered_response' && optionRows.length < 2) setOptionRows(defaultOptionRows(5))
    if (t === 'cloze_drop' && optionRows.length < 2) setOptionRows(defaultOptionRows(6))
  }, [optionRows.length])

  useEffect(() => {
    if (!isNew && questionId) {
      setIsFetching(true)
      api
        .getQuestion(questionId)
        .then((q: QBQuestionFull) => {
          const et = (q.examQuestionType || q.questionType) as ExamQuestionType
          const safe = EXAM_QUESTION_TYPES.includes(et) ? et : 'mcq'
          setExamType(safe)
          const strs = optionsToStrings(q.options)
          if (strs.length) setOptionRows(strs)
          else if (safe === 'true_false') setOptionRows([])
          else setOptionRows(defaultOptionRows(4))

          if (safe === 'true_false') {
            const ca = String(q.correctAnswer ?? '').toLowerCase()
            setCorrectTf(ca === 'false' ? 'false' : 'true')
          } else if (safe === 'mcq') {
            setCorrectMcq(String(q.correctAnswer ?? 'A').toUpperCase().slice(0, 1))
          } else if (safe === 'fill_in_blank') {
            setFillCorrect(
              Array.isArray(q.correctAnswer) ? (q.correctAnswer as string[]).join(', ') : String(q.correctAnswer ?? ''),
            )
          } else if (safe === 'cloze_drop') {
            setClozeCorrect(
              Array.isArray(q.correctAnswer) ? (q.correctAnswer as string[]).join(', ') : String(q.correctAnswer ?? ''),
            )
          } else if (safe === 'multiple_answer') {
            const arr = Array.isArray(q.correctAnswer) ? (q.correctAnswer as string[]) : []
            setMultiCorrect(new Set(arr.map((x) => String(x).toUpperCase())))
          } else if (safe === 'ordered_response') {
            const arr = Array.isArray(q.correctAnswer) ? (q.correctAnswer as string[]) : []
            setOrderedLetters(arr.join(','))
          } else if (safe === 'matrix_grid') {
            setMatrixRows(matrixToRows(q.matrixPairs || []))
          } else if (safe === 'hotspot') {
            setImageUrl(q.imageUrl || '')
            setHotspotJson(JSON.stringify(q.hotspots || [], null, 2))
            setHotspotCorrectJson(JSON.stringify(q.correctAnswer ?? [], null, 2))
          } else if (safe === 'caseStudy') {
            setCaseHeader(q.headerTitle || '')
            setCaseJson(JSON.stringify(q.caseStudyQuestions || [], null, 2))
          }
          if (q.points != null) setPointsOverride(String(q.points))
          else setPointsOverride('')
          setTags(q.tags || [])
          pendingStem.current = q.stemHtml || ''
          pendingRat.current = q.rationaleHtml || ''
          setStemContent(q.stemHtml || '')
          setRationaleContent(q.rationaleHtml || '')
        })
        .catch(() => addToast('error', 'Failed to load question'))
        .finally(() => setIsFetching(false))
    } else {
      if (!program || (program === 'MODULE_MASTERY' && (!courseId || !moduleId)) || (program === 'COURSE_COMPLETE' && !courseId)) {
        addToast('error', 'Missing program / course / module. Open from Question Bank.')
      }
    }
  }, [isNew, questionId, program, courseId, moduleId, addToast])

  useEffect(() => {
    if (!isFetching && stemRef.current && pendingStem.current) {
      stemRef.current.innerHTML = pendingStem.current
      pendingStem.current = ''
    }
    if (!isFetching && ratRef.current && pendingRat.current) {
      ratRef.current.innerHTML = pendingRat.current
      pendingRat.current = ''
    }
  }, [isFetching])

  const applyStem = useCallback((command: string, value?: string) => {
    stemRef.current?.focus()
    // eslint-disable-next-line @typescript-eslint/no-deprecated
    document.execCommand(command, false, value)
    setStemContent(stemRef.current?.innerHTML ?? '')
  }, [])

  const applyRat = useCallback((command: string, value?: string) => {
    ratRef.current?.focus()
    // eslint-disable-next-line @typescript-eslint/no-deprecated
    document.execCommand(command, false, value)
    setRationaleContent(ratRef.current?.innerHTML ?? '')
  }, [])

  const addTag = useCallback(() => {
    const t = tagInput.trim().toLowerCase().replace(/,/g, '')
    if (t && !tags.includes(t)) setTags((p) => [...p, t])
    setTagInput('')
  }, [tagInput, tags])

  const derivedMultiPoints = multiCorrect.size > 0 ? multiCorrect.size : 1
  let caseSubCount = 0
  try {
    const parsed = JSON.parse(caseJson)
    if (Array.isArray(parsed)) caseSubCount = parsed.length
  } catch { /* ignore */ }
  const suggestedPoints =
    examType === 'multiple_answer'
      ? derivedMultiPoints
      : examType === 'caseStudy'
        ? Math.max(1, caseSubCount)
        : 1

  const buildCorrectAnswer = (): unknown => {
    switch (examType) {
      case 'mcq':
        return correctMcq.toUpperCase().slice(0, 1)
      case 'true_false':
        return correctTf
      case 'fill_in_blank':
        return fillCorrect.trim()
      case 'cloze_drop':
        return clozeCorrect.trim()
      case 'multiple_answer':
        return [...multiCorrect].sort()
      case 'ordered_response':
        return orderedLetters
          .split(/[,|\s]+/)
          .map((s) => s.trim().toUpperCase())
          .filter(Boolean)
      case 'matrix_grid':
        return []
      case 'hotspot':
        try {
          return JSON.parse(hotspotCorrectJson)
        } catch {
          return []
        }
      case 'caseStudy':
        return ''
      default:
        return null
    }
  }

  const buildPayload = () => {
    const stemHtml = stemRef.current?.innerHTML ?? stemContent
    const rationaleHtml = ratRef.current?.innerHTML ?? rationaleContent
    const opts = optionRows.map((s) => s.trim()).filter(Boolean)
    const points = pointsOverride.trim() ? parseInt(pointsOverride, 10) : undefined

    let hotspots: { id: string; x: number; y: number }[] | undefined
    if (examType === 'hotspot') {
      try {
        hotspots = JSON.parse(hotspotJson)
        if (!Array.isArray(hotspots)) hotspots = []
      } catch {
        throw new Error('Invalid hotspots JSON')
      }
    }

    let caseStudyQuestions: unknown[] | undefined
    if (examType === 'caseStudy') {
      try {
        caseStudyQuestions = JSON.parse(caseJson)
        if (!Array.isArray(caseStudyQuestions)) throw new Error('Case study must be a JSON array')
      } catch {
        throw new Error('Invalid case study JSON')
      }
    }

    return {
      examQuestionType: examType,
      stemHtml,
      options: ['true_false', 'caseStudy'].includes(examType) ? [] : opts,
      correctAnswer: buildCorrectAnswer(),
      tags,
      rationaleHtml: rationaleHtml.trim() ? rationaleHtml : undefined,
      matrixPairs: examType === 'matrix_grid' ? rowsToMatrix(matrixRows) : undefined,
      hotspots,
      imageUrl: examType === 'hotspot' ? imageUrl.trim() : undefined,
      caseStudyQuestions,
      headerTitle: examType === 'caseStudy' ? caseHeader.trim() : undefined,
      points: Number.isFinite(points) ? points : undefined,
    }
  }

  const handleSave = async () => {
    const plain = (stemRef.current?.innerText ?? '').trim()
    if (!plain || isSaving) return
    setIsSaving(true)
    try {
      const body = buildPayload()
      if (isNew) {
        await api.createQuestion({
          program,
          courseId: program === 'NCLEX_READY' ? undefined : courseId,
          moduleId: program === 'MODULE_MASTERY' ? moduleId : undefined,
          ...body,
        })
        addToast('success', 'Question created')
        setTimeout(() => navigate('/question-bank'), 500)
      } else if (questionId) {
        await api.updateQuestion(questionId, body)
        addToast('success', 'Question updated')
        setTimeout(() => navigate('/question-bank'), 500)
      }
    } catch (e) {
      addToast('error', e instanceof Error ? e.message : api.questionBankErrorMessage(e))
      setIsSaving(false)
    }
  }

  if (isFetching) {
    return (
      <div className="flex h-[400px] items-center justify-center">
        <Spinner />
      </div>
    )
  }

  return (
    <div className="relative flex min-h-0 flex-1 flex-col gap-4 pb-10">
      <div className="fixed bottom-6 right-6 z-200 flex flex-col gap-2">
        {toasts.map((t) => (
          <div
            key={t.id}
            className={`flex items-center gap-3 rounded-[10px] px-4 py-3 text-[13px] font-medium text-white shadow-lg ${
              t.type === 'success' ? 'bg-[#22c55e]' : 'bg-[#ef4444]'
            }`}
          >
            {t.text}
            <button type="button" onClick={() => setToasts((p) => p.filter((x) => x.id !== t.id))} className="ml-1 opacity-70 hover:opacity-100">
              <svg width="12" height="12" viewBox="0 0 14 14" fill="none">
                <path d="M1 1L13 13M1 13L13 1" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
              </svg>
            </button>
          </div>
        ))}
      </div>

      <div className="rounded-[12px] border border-[#ebe7e9] bg-white p-6">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <div>
            <button type="button" onClick={() => navigate('/question-bank')} className="text-[13px] text-[#8a7c82] hover:text-[#220814]">
              ← Question Bank
            </button>
            <h1 className="mt-2 text-[18px] font-semibold text-[#220814]">{isNew ? 'New question' : 'Edit question'}</h1>
            <p className="text-[11px] text-[#8a7c82]">
              Matches mobile `QuestionData` types · Default marks: 1 · Select-N marks = N (or override below)
            </p>
          </div>
          <div className="flex gap-2">
            <button
              type="button"
              onClick={() => navigate('/question-bank')}
              className="rounded-[8px] border border-[#ebe7e9] px-4 py-2 text-[13px] text-[#220814] hover:bg-[#fafafa]"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={() => void handleSave()}
              disabled={isSaving}
              className="flex items-center gap-2 rounded-[8px] bg-linear-to-br from-[#ef62a4] to-[#fc298c] px-4 py-2 text-[13px] font-medium text-white disabled:opacity-50"
            >
              {isSaving && <Spinner sm />}
              Save
            </button>
          </div>
        </div>

        <div className="space-y-6">
          <div className="grid gap-4 md:grid-cols-2">
            <div>
              <label className="mb-1 block text-[12px] font-medium text-[#220814]">Question type (exam)</label>
              <select
                value={examType}
                disabled={!isNew}
                onChange={(e) => {
                  const t = e.target.value as ExamQuestionType
                  setExamType(t)
                  syncTypeDefaults(t)
                }}
                className="w-full rounded-[8px] border border-[#ebe7e9] px-3 py-2 text-[13px] text-[#220814] disabled:bg-[#fafafa]"
              >
                {EXAM_QUESTION_TYPES.map((t) => (
                  <option key={t} value={t}>
                    {EXAM_TYPE_LABELS[t]}
                  </option>
                ))}
              </select>
              {!isNew && <p className="mt-1 text-[11px] text-[#8a7c82]">Type cannot be changed after creation.</p>}
            </div>
            <div>
              <label className="mb-1 block text-[12px] font-medium text-[#220814]">Points (marks)</label>
              <input
                value={pointsOverride}
                onChange={(e) => setPointsOverride(e.target.value.replace(/\D/g, ''))}
                placeholder={`Suggested: ${suggestedPoints}`}
                className="w-full rounded-[8px] border border-[#ebe7e9] px-3 py-2 text-[13px] text-[#220814]"
              />
              <p className="mt-1 text-[11px] text-[#8a7c82]">
                Leave empty to use suggested ({suggestedPoints}). Multiple-select uses # of correct letters. Case study defaults to # of sub-questions.
              </p>
            </div>
          </div>

          {/* Stem */}
          <div>
            <p className="mb-2 text-[12px] font-medium text-[#220814]">Question text (HTML)</p>
            <p className="mb-2 text-[11px] text-[#8a7c82]">
              Use <code className="rounded bg-[#f5f5f5] px-1">_____</code> or long underscores for blanks (fill_in_blank / cloze_drop).
            </p>
            <div className="mb-2 flex flex-wrap gap-1 rounded-t-[8px] border border-b-0 border-[#ebe7e9] bg-[#fafafa] p-2">
              {TOOLBAR_BUTTONS.map((b) => (
                <button
                  key={b.label + b.command + (b.value ?? '')}
                  type="button"
                  title={b.title}
                  onMouseDown={(e) => e.preventDefault()}
                  onClick={() => applyStem(b.command, b.value)}
                  className={`min-w-8 rounded border border-[#ebe7e9] bg-white px-2 py-1 text-[11px] text-[#220814] hover:bg-[#fff8fc] ${b.btnClass ?? ''}`}
                >
                  {b.label}
                </button>
              ))}
            </div>
            <div
              ref={stemRef}
              contentEditable
              suppressContentEditableWarning
              onInput={() => setStemContent(stemRef.current?.innerHTML ?? '')}
              className="min-h-[140px] rounded-b-[8px] border border-[#ebe7e9] bg-white px-3 py-2 text-[13px] text-[#220814] outline-none focus:border-[#ef62a4] [&_h1]:text-xl [&_h1]:font-bold [&_h2]:text-lg [&_h2]:font-semibold [&_h3]:text-base [&_h3]:font-semibold [&_h4]:text-[15px] [&_h5]:text-[14px] [&_ol]:list-decimal [&_ol]:pl-6 [&_ul]:list-disc [&_ul]:pl-6"
            />
          </div>

          {/* Type-specific */}
          {examType === 'mcq' && (
            <div className="space-y-3 rounded-[8px] border border-[#ebe7e9] bg-[#fafafa] p-4">
              <p className="text-[13px] font-medium text-[#220814]">Options (plain text — app shows A, B, C…)</p>
              {optionRows.map((row, i) => (
                <div key={i} className="flex gap-2">
                  <span className="w-7 pt-2 text-[12px] font-semibold text-[#8a7c82]">{letterForIndex(i)}.</span>
                  <input
                    value={row}
                    onChange={(e) => setOptionRows((r) => r.map((x, j) => (j === i ? e.target.value : x)))}
                    className="flex-1 rounded-[8px] border border-[#ebe7e9] bg-white px-3 py-2 text-[13px]"
                    placeholder={`Option ${letterForIndex(i)}`}
                  />
                </div>
              ))}
              <button
                type="button"
                onClick={() => setOptionRows((r) => [...r, ''])}
                className="text-[12px] font-medium text-[#ef62a4]"
              >
                + Add option
              </button>
              <div>
                <label className="text-[12px] text-[#8a7c82]">Correct letter</label>
                <input
                  value={correctMcq}
                  onChange={(e) => setCorrectMcq(e.target.value.toUpperCase())}
                  maxLength={2}
                  className="ml-2 w-14 rounded border border-[#ebe7e9] px-2 py-1 text-center text-[13px] uppercase"
                />
              </div>
            </div>
          )}

          {examType === 'true_false' && (
            <div className="rounded-[8px] border border-[#ebe7e9] bg-[#fafafa] p-4">
              <p className="mb-2 text-[13px] font-medium text-[#220814]">Correct answer</p>
              <div className="flex gap-4">
                {(['true', 'false'] as const).map((v) => (
                  <label key={v} className="flex cursor-pointer items-center gap-2 text-[13px]">
                    <input type="radio" name="tf" checked={correctTf === v} onChange={() => setCorrectTf(v)} />
                    {v}
                  </label>
                ))}
              </div>
            </div>
          )}

          {examType === 'fill_in_blank' && (
            <div className="rounded-[8px] border border-[#ebe7e9] bg-[#fafafa] p-4">
              <p className="mb-2 text-[13px] font-medium text-[#220814]">Correct answer(s)</p>
              <p className="mb-2 text-[11px] text-[#8a7c82]">Comma-separated, one segment per blank (same order as in the stem).</p>
              <textarea
                value={fillCorrect}
                onChange={(e) => setFillCorrect(e.target.value)}
                rows={3}
                className="w-full rounded-[8px] border border-[#ebe7e9] bg-white px-3 py-2 text-[13px]"
                placeholder="e.g. Unconscious, Implicit"
              />
            </div>
          )}

          {examType === 'multiple_answer' && (
            <div className="space-y-3 rounded-[8px] border border-[#ebe7e9] bg-[#fafafa] p-4">
              <p className="text-[13px] font-medium text-[#220814]">Options — tick all correct letters (marks = count)</p>
              {optionRows.map((row, i) => {
                const L = letterForIndex(i)
                return (
                  <div key={i} className="flex items-start gap-2">
                    <input
                      type="checkbox"
                      className="mt-2"
                      checked={multiCorrect.has(L)}
                      onChange={() => {
                        setMultiCorrect((prev) => {
                          const n = new Set(prev)
                          if (n.has(L)) n.delete(L)
                          else n.add(L)
                          return n
                        })
                      }}
                    />
                    <input
                      value={row}
                      onChange={(e) => setOptionRows((r) => r.map((x, j) => (j === i ? e.target.value : x)))}
                      className="flex-1 rounded-[8px] border border-[#ebe7e9] bg-white px-3 py-2 text-[13px]"
                    />
                  </div>
                )
              })}
              <button type="button" onClick={() => setOptionRows((r) => [...r, ''])} className="text-[12px] font-medium text-[#ef62a4]">
                + Add option
              </button>
            </div>
          )}

          {examType === 'ordered_response' && (
            <div className="space-y-3 rounded-[8px] border border-[#ebe7e9] bg-[#fafafa] p-4">
              <p className="text-[13px] font-medium text-[#220814]">Draggable list items (options)</p>
              {optionRows.map((row, i) => (
                <div key={i} className="flex gap-2">
                  <span className="w-7 pt-2 text-[12px] font-semibold">{letterForIndex(i)}.</span>
                  <input
                    value={row}
                    onChange={(e) => setOptionRows((r) => r.map((x, j) => (j === i ? e.target.value : x)))}
                    className="flex-1 rounded-[8px] border border-[#ebe7e9] bg-white px-3 py-2 text-[13px]"
                  />
                </div>
              ))}
              <button type="button" onClick={() => setOptionRows((r) => [...r, ''])} className="text-[12px] font-medium text-[#ef62a4]">
                + Add row
              </button>
              <div>
                <label className="text-[12px] text-[#8a7c82]">Correct order (letters, comma-separated)</label>
                <input
                  value={orderedLetters}
                  onChange={(e) => setOrderedLetters(e.target.value.toUpperCase())}
                  className="mt-1 w-full rounded-[8px] border border-[#ebe7e9] bg-white px-3 py-2 font-mono text-[13px]"
                  placeholder="B,C,D,A,E"
                />
              </div>
            </div>
          )}

          {examType === 'matrix_grid' && (
            <div className="space-y-3 rounded-[8px] border border-[#ebe7e9] bg-[#fafafa] p-4">
              <p className="text-[13px] font-medium text-[#220814]">Matrix pairs (prompt → match)</p>
              <p className="text-[11px] text-[#8a7c82]">If one prompt maps to multiple matches, use “Multi match” comma-separated.</p>
              {matrixRows.map((row, i) => (
                <div key={i} className="grid gap-2 md:grid-cols-3">
                  <input
                    placeholder="Prompt / row label"
                    value={row.prompt}
                    onChange={(e) => setMatrixRows((r) => r.map((x, j) => (j === i ? { ...x, prompt: e.target.value } : x)))}
                    className="rounded-[8px] border border-[#ebe7e9] bg-white px-3 py-2 text-[13px]"
                  />
                  <input
                    placeholder="Match (single)"
                    value={row.match}
                    onChange={(e) => setMatrixRows((r) => r.map((x, j) => (j === i ? { ...x, match: e.target.value } : x)))}
                    className="rounded-[8px] border border-[#ebe7e9] bg-white px-3 py-2 text-[13px]"
                  />
                  <input
                    placeholder="Multi match (comma-separated)"
                    value={row.matchMulti}
                    onChange={(e) => setMatrixRows((r) => r.map((x, j) => (j === i ? { ...x, matchMulti: e.target.value } : x)))}
                    className="rounded-[8px] border border-[#ebe7e9] bg-white px-3 py-2 text-[13px]"
                  />
                </div>
              ))}
              <button
                type="button"
                onClick={() => setMatrixRows((r) => [...r, { prompt: '', match: '', matchMulti: '' }])}
                className="text-[12px] font-medium text-[#ef62a4]"
              >
                + Add pair
              </button>
            </div>
          )}

          {examType === 'cloze_drop' && (
            <div className="space-y-3 rounded-[8px] border border-[#ebe7e9] bg-[#fafafa] p-4">
              <p className="text-[13px] font-medium text-[#220814]">Dropdown pool (options)</p>
              {optionRows.map((row, i) => (
                <div key={i} className="flex gap-2">
                  <input
                    value={row}
                    onChange={(e) => setOptionRows((r) => r.map((x, j) => (j === i ? e.target.value : x)))}
                    className="flex-1 rounded-[8px] border border-[#ebe7e9] bg-white px-3 py-2 text-[13px]"
                  />
                </div>
              ))}
              <button type="button" onClick={() => setOptionRows((r) => [...r, ''])} className="text-[12px] font-medium text-[#ef62a4]">
                + Add option
              </button>
              <div>
                <p className="mb-1 text-[12px] font-medium text-[#220814]">Correct per blank</p>
                <p className="mb-1 text-[11px] text-[#8a7c82]">Comma-separated values matching option text, in blank order (see `QuestionData` cloze_drop).</p>
                <textarea
                  value={clozeCorrect}
                  onChange={(e) => setClozeCorrect(e.target.value)}
                  rows={2}
                  className="w-full rounded-[8px] border border-[#ebe7e9] bg-white px-3 py-2 text-[13px]"
                  placeholder="Optimism bias, Missed early diagnoses"
                />
              </div>
            </div>
          )}

          {examType === 'hotspot' && (
            <div className="space-y-3 rounded-[8px] border border-[#ebe7e9] bg-[#fafafa] p-4">
              <p className="text-[13px] font-medium text-[#220814]">Hotspot</p>
              <input
                value={imageUrl}
                onChange={(e) => setImageUrl(e.target.value)}
                placeholder="Image URL"
                className="w-full rounded-[8px] border border-[#ebe7e9] bg-white px-3 py-2 text-[13px]"
              />
              <div>
                <p className="mb-1 text-[11px] text-[#8a7c82]">Hotspots (JSON) — normalized x,y like mobile app</p>
                <textarea
                  value={hotspotJson}
                  onChange={(e) => setHotspotJson(e.target.value)}
                  rows={6}
                  className="w-full rounded-[8px] border border-[#ebe7e9] bg-white px-3 py-2 font-mono text-[12px]"
                />
              </div>
              <div>
                <p className="mb-1 text-[11px] text-[#8a7c82]">
                  Correct answer(s): JSON array of objects with numeric x and y (0–1), matching HotspotQuestion coordinate checks.
                </p>
                <textarea
                  value={hotspotCorrectJson}
                  onChange={(e) => setHotspotCorrectJson(e.target.value)}
                  rows={4}
                  className="w-full rounded-[8px] border border-[#ebe7e9] bg-white px-3 py-2 font-mono text-[12px]"
                />
              </div>
            </div>
          )}

          {examType === 'caseStudy' && (
            <div className="space-y-3 rounded-[8px] border border-[#ebe7e9] bg-[#fafafa] p-4">
              <p className="text-[13px] font-medium text-[#220814]">Case study</p>
              <input
                value={caseHeader}
                onChange={(e) => setCaseHeader(e.target.value)}
                placeholder="Optional header / vignette title"
                className="w-full rounded-[8px] border border-[#ebe7e9] bg-white px-3 py-2 text-[13px]"
              />
              <p className="text-[11px] text-[#8a7c82]">
                Sub-questions JSON array — each item uses the same `questionType` values as standalone questions (`mcq`, `multiple_answer`, …). See `userfrontend/QuestionData.ts` caseStudy example.
              </p>
              <textarea
                value={caseJson}
                onChange={(e) => setCaseJson(e.target.value)}
                rows={14}
                className="w-full rounded-[8px] border border-[#ebe7e9] bg-white px-3 py-2 font-mono text-[11px]"
              />
            </div>
          )}

          {/* Tags + rationale */}
          <div>
            <p className="mb-2 text-[12px] font-medium text-[#220814]">Tags</p>
            <div className="mb-2 flex flex-wrap gap-1.5">
              {tags.map((t) => (
                <span key={t} className="inline-flex items-center gap-1 rounded-full bg-[#fff8fc] px-2.5 py-0.5 text-[11px] text-[#ef62a4]">
                  {t}
                  <button type="button" onClick={() => setTags((p) => p.filter((x) => x !== t))} className="text-[#8a7c82] hover:text-[#220814]">
                    ×
                  </button>
                </span>
              ))}
            </div>
            <input
              value={tagInput}
              onChange={(e) => setTagInput(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ',') {
                  e.preventDefault()
                  addTag()
                }
              }}
              placeholder="Add tag, Enter"
              className="w-full max-w-md rounded-[8px] border border-[#ebe7e9] px-3 py-2 text-[13px]"
            />
          </div>

          <div>
            <p className="mb-2 text-[12px] font-medium text-[#220814]">Rationale (optional)</p>
            <div className="mb-2 flex flex-wrap gap-1 rounded-t-[8px] border border-b-0 border-[#ebe7e9] bg-[#fafafa] p-2">
              {TOOLBAR_BUTTONS.map((b) => (
                <button
                  key={`r-${b.label}`}
                  type="button"
                  title={b.title}
                  onMouseDown={(e) => e.preventDefault()}
                  onClick={() => applyRat(b.command, b.value)}
                  className={`min-w-8 rounded border border-[#ebe7e9] bg-white px-2 py-1 text-[11px] ${b.btnClass ?? ''}`}
                >
                  {b.label}
                </button>
              ))}
            </div>
            <div
              ref={ratRef}
              contentEditable
              suppressContentEditableWarning
              onInput={() => setRationaleContent(ratRef.current?.innerHTML ?? '')}
              className="min-h-[80px] rounded-b-[8px] border border-[#ebe7e9] bg-white px-3 py-2 text-[13px] outline-none focus:border-[#ef62a4] [&_ol]:list-decimal [&_ol]:pl-6 [&_ul]:list-disc [&_ul]:pl-6"
            />
          </div>
        </div>
      </div>
    </div>
  )
}
