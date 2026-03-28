import { useCallback, useEffect, useRef, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { useStudyMaterial } from '../context/StudyMaterialContext'

/* ── Toolbar button definitions (same pattern as CreateEditStoryPage) ── */
interface ToolbarBtn { label: string; title: string; command: string; value?: string; btnClass?: string }
const TOOLBAR_BUTTONS: ToolbarBtn[] = [
  { label: 'B',       command: 'bold',                title: 'Bold',      btnClass: 'font-bold' },
  { label: 'I',       command: 'italic',              title: 'Italic',    btnClass: 'italic' },
  { label: 'U',       command: 'underline',           title: 'Underline', btnClass: 'underline' },
  { label: 'H1',      command: 'formatBlock',         title: 'Heading 1', value: 'h1', btnClass: 'font-bold' },
  { label: 'H2',      command: 'formatBlock',         title: 'Heading 2', value: 'h2', btnClass: 'font-semibold' },
  { label: 'H3',      command: 'formatBlock',         title: 'Heading 3', value: 'h3', btnClass: 'font-semibold' },
  { label: 'H4',      command: 'formatBlock',         title: 'Heading 4', value: 'h4' },
  { label: '—',       command: 'insertHorizontalRule',title: 'Divider' },
  { label: '• List',  command: 'insertUnorderedList', title: 'Bullet list' },
  { label: '1. List', command: 'insertOrderedList',   title: 'Numbered list' },
]

/* ── Toast ── */
type ToastType = 'success' | 'error'
interface ToastMsg { id: number; type: ToastType; text: string }

function Spinner({ sm }: { sm?: boolean }) {
  const s = sm ? 'h-3.5 w-3.5' : 'h-7 w-7'
  return (
    <svg className={`${s} animate-spin text-[#ef62a4]`} viewBox="0 0 24 24" fill="none">
      <circle cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="3" strokeDasharray="32" strokeDashoffset="12" />
    </svg>
  )
}

export default function StudyMaterialEditPage() {
  const navigate = useNavigate()
  const { categoryId, topicId } = useParams<{ categoryId: string; topicId?: string }>()
  const { categories, getCategoryById, getTopicFull, createTopic, updateTopic } = useStudyMaterial()

  const isEditMode = !!topicId
  const category   = categoryId ? getCategoryById(categoryId) : undefined

  const [title,      setTitle]      = useState('')
  const [tags,       setTags]       = useState<string[]>([])
  const [tagInput,   setTagInput]   = useState('')
  const [content,    setContent]    = useState('')
  const [selCatId,   setSelCatId]   = useState(categoryId ?? '')

  const [isFetching, setIsFetching] = useState(isEditMode)
  const [isSaving,   setIsSaving]   = useState(false)
  const [toasts,     setToasts]     = useState<ToastMsg[]>([])

  const editorRef   = useRef<HTMLDivElement>(null)
  const pendingHtml = useRef('')

  const addToast = useCallback((type: ToastType, text: string) => {
    const id = Date.now()
    setToasts((p) => [...p, { id, type, text }])
    setTimeout(() => setToasts((p) => p.filter((t) => t.id !== id)), 5000)
  }, [])

  /* ── After fetching, inject HTML into editor once mounted ── */
  useEffect(() => {
    if (!isFetching && editorRef.current && pendingHtml.current) {
      editorRef.current.innerHTML = pendingHtml.current
      pendingHtml.current = ''
    }
  }, [isFetching])

  /* ── Load topic for edit ── */
  useEffect(() => {
    if (!topicId) return
    setIsFetching(true)
    getTopicFull(topicId)
      .then((t) => {
        setTitle(t.title)
        setTags(t.tags ?? [])
        pendingHtml.current = t.body ?? ''
        setContent(t.body ?? '')
        if (t.categoryId) setSelCatId(t.categoryId)
      })
      .catch(() => addToast('error', 'Failed to load topic'))
      .finally(() => setIsFetching(false))
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [topicId])

  /* ── Sync editor HTML → state ── */
  const handleEditorInput = useCallback(() => {
    setContent(editorRef.current?.innerHTML ?? '')
  }, [])

  /* ── Apply formatting ── */
  const applyFormat = useCallback((command: string, value?: string) => {
    editorRef.current?.focus()
    // eslint-disable-next-line @typescript-eslint/no-deprecated
    document.execCommand(command, false, value)
    setContent(editorRef.current?.innerHTML ?? '')
  }, [])

  /* ── Tags ── */
  const addTag = useCallback((raw: string) => {
    const tag = raw.trim().toLowerCase().replace(/,/g, '')
    if (tag && !tags.includes(tag)) setTags((p) => [...p, tag])
    setTagInput('')
  }, [tags])

  const handleTagKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter' || e.key === ',') { e.preventDefault(); addTag(tagInput) }
    if (e.key === 'Backspace' && !tagInput && tags.length > 0) {
      setTags((p) => p.slice(0, -1))
    }
  }

  const removeTag = useCallback((tag: string) => setTags((p) => p.filter((t) => t !== tag)), [])

  /* ── Save ── */
  const handleSave = async () => {
    const html        = editorRef.current?.innerHTML ?? content
    const textContent = (editorRef.current?.innerText ?? '').trim()
    const catId       = isEditMode ? selCatId : (categoryId ?? selCatId)

    if (!title.trim() || !textContent || !catId || isSaving) return
    setIsSaving(true)

    try {
      if (isEditMode && topicId) {
        await updateTopic(topicId, { title: title.trim(), body: html, tags })
        addToast('success', 'Topic updated!')
        setTimeout(() => navigate(`/study-material/${catId}/${topicId}`), 600)
      } else {
        const newTopic = await createTopic({ title: title.trim(), body: html, categoryId: catId, tags })
        addToast('success', 'Topic created!')
        setTimeout(() => navigate(`/study-material/${catId}/${newTopic.id}`), 600)
      }
    } catch (err) {
      addToast('error', (err as Error).message ?? 'Save failed')
      setIsSaving(false)
    }
  }

  const handleCancel = () => {
    if (isEditMode && topicId && categoryId) navigate(`/study-material/${categoryId}/${topicId}`)
    else navigate('/study-material')
  }

  const charCount = content.replace(/<[^>]*>/g, '').length

  if (isFetching) {
    return <div className="flex h-[400px] items-center justify-center"><Spinner /></div>
  }

  return (
    <div className="relative flex h-[calc(100vh-100px)] flex-col gap-4">
      {/* ── Toasts ── */}
      <div className="fixed bottom-6 right-6 z-200 flex flex-col gap-2">
        {toasts.map((t) => (
          <div key={t.id} className={`flex items-center gap-3 rounded-[10px] px-4 py-3 text-[13px] font-medium text-white shadow-lg ${t.type === 'success' ? 'bg-[#22c55e]' : 'bg-[#ef4444]'}`}>
            {t.text}
            <button onClick={() => setToasts((p) => p.filter((x) => x.id !== t.id))} className="ml-1 opacity-70 hover:opacity-100">
              <svg width="12" height="12" viewBox="0 0 14 14" fill="none"><path d="M1 1L13 13M1 13L13 1" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" /></svg>
            </button>
          </div>
        ))}
      </div>

      {/* ── Main card ── */}
      <div className="flex min-h-0 flex-1 flex-col overflow-y-auto rounded-[12px] border border-[#ebe7e9] bg-white">
        <div className="flex-1 p-6">
          {/* Breadcrumb */}
          <div className="mb-4 flex items-center gap-2 text-[13px]">
            <button type="button" onClick={() => navigate('/study-material')}
              className="text-[#8a7c82] hover:text-[#220814]">Study Material</button>
            {category && <><span className="text-[#8a7c82]">›</span><span className="text-[#8a7c82]">{category.name}</span></>}
            <span className="text-[#8a7c82]">›</span>
            <span className="text-[#220814]">{isEditMode ? (title || 'Edit Topic') : 'New Topic'}</span>
          </div>

          <h2 className="mb-6 text-[18px] font-semibold text-[#220814]">
            {isEditMode ? 'Edit Topic' : 'Create New Topic'}
          </h2>

          <div className="space-y-5">
            {/* Category selector (create mode only) */}
            {!isEditMode && (
              <div>
                <label className="mb-2 block text-[13px] font-semibold text-[#220814]">
                  Subject Folder <span className="text-red-500">*</span>
                </label>
                <select value={selCatId} onChange={(e) => setSelCatId(e.target.value)}
                  className="h-10 w-full rounded-[10px] border border-[#ebe7e9] bg-white px-3 text-[13px] text-[#220814] focus:border-[#ef62a4] focus:outline-none">
                  <option value="">— Select folder —</option>
                  {categories.map((c) => (
                    <option key={c.id} value={c.id}>{c.icon} {c.name}</option>
                  ))}
                </select>
              </div>
            )}

            {/* Title */}
            <div>
              <label className="mb-2 block text-[13px] font-semibold text-[#220814]">
                Title <span className="text-red-500">*</span>
              </label>
              <input type="text" value={title} onChange={(e) => setTitle(e.target.value)}
                placeholder="Enter topic title…"
                maxLength={200}
                className="h-10 w-full rounded-[10px] border border-[#ebe7e9] bg-white px-4 text-[13px] text-[#220814] placeholder:text-[#c5c0db] focus:border-[#ef62a4] focus:outline-none" />
            </div>

            {/* Tags */}
            <div>
              <label className="mb-2 block text-[13px] font-semibold text-[#220814]">Tags</label>
              <div className="flex min-h-[40px] flex-wrap items-center gap-1.5 rounded-[10px] border border-[#ebe7e9] bg-white px-3 py-1.5 focus-within:border-[#ef62a4]">
                {tags.map((tag) => (
                  <span key={tag} className="flex items-center gap-1 rounded-full bg-[#FFEFF7] px-2.5 py-0.5 text-[11px] text-[#ef62a4]">
                    {tag}
                    <button type="button" onClick={() => removeTag(tag)} className="hover:text-red-500">
                      <svg width="8" height="8" viewBox="0 0 8 8" fill="none"><path d="M1 1L7 7M1 7L7 1" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round" /></svg>
                    </button>
                  </span>
                ))}
                <input
                  type="text"
                  value={tagInput}
                  onChange={(e) => setTagInput(e.target.value)}
                  onKeyDown={handleTagKeyDown}
                  onBlur={() => tagInput.trim() && addTag(tagInput)}
                  placeholder={tags.length === 0 ? 'Add tags (press Enter or comma)…' : ''}
                  className="min-w-[160px] flex-1 bg-transparent text-[12px] text-[#220814] placeholder:text-[#c5c0db] focus:outline-none"
                />
              </div>
              <p className="mt-1 text-[10px] text-[#8a7c82]">Press Enter or comma to add · Backspace to remove last</p>
            </div>

            {/* Body – Rich Text Editor */}
            <div>
              <div className="mb-2 flex items-center justify-between">
                <label className="text-[13px] font-semibold text-[#220814]">
                  Body <span className="text-red-500">*</span>
                </label>
                <span className={`text-[11px] ${charCount > 290_000 ? 'text-red-500' : 'text-[#8a7c82]'}`}>
                  {charCount.toLocaleString()} chars
                  {charCount >= 300_000 ? ' · will be stored in S3' : ''}
                </span>
              </div>

              {/* Formatting toolbar */}
              <div className="flex flex-wrap items-center gap-0.5 rounded-t-[8px] border border-b-0 border-[#ebe7e9] bg-[#fafafa] px-2 py-2">
                {TOOLBAR_BUTTONS.map((btn, i) => (
                  <>
                    {(i === 3 || i === 7) && <div key={`sep${i}`} className="mx-1 h-5 w-px bg-[#e0dce0]" />}
                    <button key={btn.label} type="button" title={btn.title}
                      onMouseDown={(e) => { e.preventDefault(); applyFormat(btn.command, btn.value) }}
                      className={`min-w-[28px] rounded px-2 py-1 text-[11px] text-[#613d4e] transition-colors hover:bg-[#ffe4f0] hover:text-[#ef62a4] active:bg-[#ffd6ec] ${btn.btnClass ?? ''}`}>
                      {btn.label}
                    </button>
                  </>
                ))}
              </div>

              {/* contentEditable editor */}
              <div className="relative">
                <div
                  ref={editorRef}
                  contentEditable
                  suppressContentEditableWarning
                  onInput={handleEditorInput}
                  className={[
                    'min-h-[520px] w-full overflow-y-auto rounded-b-[8px] border border-[#ebe7e9] bg-white px-4 py-3',
                    'text-[13px] leading-relaxed text-[#220814] focus:border-[#ef62a4] focus:outline-none',
                    '[&_h1]:mb-2 [&_h1]:mt-4 [&_h1]:text-[22px] [&_h1]:font-bold',
                    '[&_h2]:mb-2 [&_h2]:mt-3 [&_h2]:text-[18px] [&_h2]:font-semibold',
                    '[&_h3]:mb-1.5 [&_h3]:mt-3 [&_h3]:text-[16px] [&_h3]:font-semibold',
                    '[&_h4]:mb-1 [&_h4]:mt-2 [&_h4]:text-[14px] [&_h4]:font-medium',
                    '[&_ul]:my-1 [&_ul]:list-disc [&_ul]:pl-6',
                    '[&_ol]:my-1 [&_ol]:list-decimal [&_ol]:pl-6',
                    '[&_li]:my-0.5',
                    '[&_strong]:font-bold [&_b]:font-bold',
                    '[&_em]:italic [&_i]:italic',
                    '[&_u]:underline',
                    '[&_hr]:my-3 [&_hr]:border-[#e8e4e6]',
                    '[&_p]:my-1',
                  ].join(' ')}
                />
                {!content && (
                  <div className="pointer-events-none absolute left-4 top-3 select-none text-[13px] text-[#c5c0db]">
                    Write study material content here…
                    <br /><br />
                    <span className="text-[11px]">Use the toolbar above for formatting. Content over 300 KB is automatically stored in cloud storage.</span>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>

        {/* Sticky footer */}
        <div className="sticky bottom-0 flex items-center justify-end gap-3 border-t border-[#ebe7e9] bg-white px-6 py-4">
          <button type="button" onClick={handleCancel} disabled={isSaving}
            className="rounded-[8px] border border-[#8A7C82] bg-white px-6 py-1.5 text-[13px] font-medium text-[#220814] disabled:opacity-50">
            Cancel
          </button>
          <button type="button" onClick={handleSave}
            disabled={!title.trim() || !content.replace(/<[^>]*>/g, '').trim() || (!isEditMode && !selCatId) || isSaving}
            className="flex items-center gap-2 rounded-[8px] bg-linear-to-br from-[#ef62a4] to-[#fc298c] px-6 py-1.5 text-[13px] font-medium text-white border border-[#8A7C82] disabled:opacity-60">
            {isSaving && <Spinner sm />}
            {isSaving ? (isEditMode ? 'Saving…' : 'Creating…') : (isEditMode ? 'Save Changes' : 'Create Topic')}
          </button>
        </div>
      </div>
    </div>
  )
}
