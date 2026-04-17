import { useCallback, useEffect, useRef, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { useStories } from '../context/StoriesContext'
import * as storiesApi from '../api/storiesApi'
import { mapStory } from '../context/StoriesContext'
import type { QuestionBuilderItem } from '../types/stories'

/* ─────────────────────────────────────────
   Question builder templates
───────────────────────────────────────── */
const QUESTION_TEMPLATES: Record<string, string> = {
  text: `\n\n📝 [Question Text]\n[Write your question here]\n\nAnswer: [Write the answer here]\n`,
  'multiple-choice': `\n\n❓ Multiple Choice Question:\n[Write your question here]\n\nA) [Option A]\nB) [Option B]\nC) [Option C]\nD) [Option D]\n\nCorrect Answer: [A / B / C / D]\nExplanation: [Optional explanation]\n`,
  'drag-drop': `\n\n🔄 Drag and Drop:\n[Write the instruction here]\n\nItems to arrange:\n- [Item 1]\n- [Item 2]\n- [Item 3]\n- [Item 4]\n\nCorrect Order:\n1. [First]\n2. [Second]\n3. [Third]\n4. [Fourth]\n`,
  pictorial: `\n\n🖼️ Pictorial Question:\n[Write your question here]\n\nImage: [Insert image URL here]\n\nA) [Option A]\nB) [Option B]\nC) [Option C]\nD) [Option D]\n\nCorrect Answer: [A / B / C / D]\n`,
  'matrix-grid': `\n\n📊 Matrix Grid Question:\n[Write your question here]\n\n| Statement | True | False | Not Given |\n|-----------|------|-------|----------|\n| [Row 1]   |  ☐   |   ☐   |     ☐    |\n| [Row 2]   |  ☐   |   ☐   |     ☐    |\n| [Row 3]   |  ☐   |   ☐   |     ☐    |\n`,
  'enhanced-hotspot': `\n\n🎯 Enhanced Hotspot:\n[Write your question here]\n\nImage: [Insert image URL here]\n\nHotspot Areas:\n- Area 1: [X:__, Y:__] → [Description of correct area]\n- Area 2: [X:__, Y:__] → [Description]\n\nInstruction: Click on the correct area in the image.\n`,
  'close-dropdown': `\n\n📋 Fill in the Blank (Dropdown):\n[Beginning of sentence] ________ [rest of sentence].\n\nDropdown options: [Option 1] | [Option 2] | [Option 3]\nCorrect option: [Correct]\n`,
  'ordered-response': `\n\n📑 Ordered Response:\n[Write the ordering question here]\n\nArrange in correct order:\n- [Step A]\n- [Step B]\n- [Step C]\n- [Step D]\n\nCorrect sequence: A → C → B → D\n`,
}

const questionTypes: QuestionBuilderItem[] = [
  { id: 'text', label: 'Text (Question)', description: 'Simple Q&A block', icon: 'T' },
  { id: 'multiple-choice', label: 'Multiple choice', description: 'A / B / C / D answer', icon: '☰' },
  { id: 'drag-drop', label: 'Drag and Drop', description: 'Ordering items', icon: '⊞' },
  { id: 'pictorial', label: 'Pictorial', description: 'Image-based question', icon: '🖼️' },
  { id: 'matrix-grid', label: 'Matrix Grid', description: 'True / False table', icon: '⊞' },
  { id: 'enhanced-hotspot', label: 'Enhanced Hotspot', description: 'Click on image', icon: '⊕' },
  { id: 'close-dropdown', label: 'Close Dropdown', description: 'Fill in the blank', icon: '⊙' },
  { id: 'ordered-response', label: 'Ordered Response', description: 'Sequence ordering', icon: '☰' },
]

/* ── Toolbar button definitions ── */
interface ToolbarBtn {
  label: string
  title: string
  command: string
  value?: string
  btnClass?: string
}
const TOOLBAR_BUTTONS: ToolbarBtn[] = [
  { label: 'B',      command: 'bold',                title: 'Bold',           btnClass: 'font-bold' },
  { label: 'I',      command: 'italic',              title: 'Italic',         btnClass: 'italic' },
  { label: 'U',      command: 'underline',           title: 'Underline',      btnClass: 'underline' },
  { label: 'H1',     command: 'formatBlock',         title: 'Heading 1',      value: 'h1', btnClass: 'font-bold' },
  { label: 'H2',     command: 'formatBlock',         title: 'Heading 2',      value: 'h2', btnClass: 'font-semibold' },
  { label: 'H3',     command: 'formatBlock',         title: 'Heading 3',      value: 'h3', btnClass: 'font-semibold' },
  { label: 'H4',     command: 'formatBlock',         title: 'Heading 4',      value: 'h4', btnClass: 'font-medium' },
  { label: 'H5',     command: 'formatBlock',         title: 'Heading 5',      value: 'h5', btnClass: 'font-medium' },
  { label: '—',      command: 'insertHorizontalRule',title: 'Divider' },
  { label: '• List', command: 'insertUnorderedList', title: 'Bullet list' },
  { label: '1. List',command: 'insertOrderedList',   title: 'Numbered list' },
]

/* ── Toast ── */
type ToastType = 'success' | 'error'
interface ToastMsg { id: number; type: ToastType; text: string }

/* ── Escape plain text for safe HTML insertion ── */
function escapeHtml(s: string) {
  return s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
}

export default function CreateEditStoryPage() {
  const navigate  = useNavigate()
  const { id }    = useParams<{ id: string }>()
  const { getStoryById, createStory, updateStory } = useStories()

  const [title,            setTitle]           = useState('')
  const [content,          setContent]         = useState('')   // stores HTML
  const [coverImage,       setCoverImage]      = useState<string>('')
  const [imageFile,        setImageFile]       = useState<File | null>(null)
  const [featured,         setFeatured]        = useState(false)
  const [isSaving,         setIsSaving]        = useState(false)
  const [isUploadingImage, setIsUploadingImage]= useState(false)
  const [isFetching,       setIsFetching]      = useState(false)
  const [toasts,           setToasts]          = useState<ToastMsg[]>([])

  const editorRef    = useRef<HTMLDivElement>(null)
  const imageInputRef= useRef<HTMLInputElement>(null)
  // Holds HTML to inject into the editor once isFetching becomes false
  const pendingHtml  = useRef<string>('')

  const isEditMode = !!id

  /* ── Toasts ── */
  const addToast = useCallback((type: ToastType, text: string) => {
    const toastId = Date.now()
    setToasts((prev) => [...prev, { id: toastId, type, text }])
    setTimeout(() => setToasts((prev) => prev.filter((t) => t.id !== toastId)), 5000)
  }, [])

  /* ── Inject HTML into editor after fetch completes (editor re-mounts) ── */
  useEffect(() => {
    if (!isFetching && editorRef.current && pendingHtml.current) {
      editorRef.current.innerHTML = pendingHtml.current
      pendingHtml.current = ''
    }
  }, [isFetching])

  /* ── Load story for edit ──
     Always fetch from API: the stories-list endpoint omits `content`. */
  useEffect(() => {
    if (!id) return

    const cached = getStoryById(id)
    if (cached && cached.content) {
      setTitle(cached.title)
      setCoverImage(cached.coverImage ?? '')
      setFeatured(cached.featured)
      setContent(cached.content)
      // Editor is already mounted; set innerHTML directly
      if (editorRef.current) editorRef.current.innerHTML = cached.content
      return
    }

    setIsFetching(true)
    storiesApi.getStory(id)
      .then((res) => {
        const s = mapStory(res.story)
        setTitle(s.title)
        setCoverImage(s.coverImage ?? '')
        setFeatured(s.featured)
        const html = s.content ?? ''
        pendingHtml.current = html   // will be injected after re-render
        setContent(html)
      })
      .catch(() => addToast('error', 'Failed to load story'))
      .finally(() => setIsFetching(false))
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id])

  /* ── Sync editor innerHTML → content state ── */
  const handleEditorInput = useCallback(() => {
    setContent(editorRef.current?.innerHTML ?? '')
  }, [])

  /* ── Apply formatting via execCommand ── */
  const applyFormat = useCallback((command: string, value?: string) => {
    editorRef.current?.focus()
    // eslint-disable-next-line @typescript-eslint/no-deprecated
    document.execCommand(command, false, value)
    setContent(editorRef.current?.innerHTML ?? '')
  }, [])

  /* ── Insert question template as HTML at cursor ── */
  const insertTemplate = useCallback((type: string) => {
    const template = QUESTION_TEMPLATES[type]
    if (!template || !editorRef.current) return

    editorRef.current.focus()
    const html = template
      .split('\n')
      .map((line) => (line ? `<div>${escapeHtml(line)}</div>` : '<div><br></div>'))
      .join('')
    // eslint-disable-next-line @typescript-eslint/no-deprecated
    document.execCommand('insertHTML', false, html)
    setContent(editorRef.current.innerHTML)
  }, [])

  /* ── Image selection ── */
  const handleImageSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return
    setImageFile(file)
    const reader = new FileReader()
    reader.onloadend = () => setCoverImage(reader.result as string)
    reader.readAsDataURL(file)
  }

  /* ── Submit ── */
  const handleSubmit = async () => {
    const html        = editorRef.current?.innerHTML ?? content
    const textContent = editorRef.current?.innerText?.trim() ?? ''
    if (!title.trim() || !textContent || isSaving) return
    setIsSaving(true)

    try {
      let finalCoverImage = coverImage

      if (imageFile) {
        setIsUploadingImage(true)
        try {
          finalCoverImage = await storiesApi.uploadImage(imageFile)
        } catch (err) {
          addToast('error', 'Image upload failed: ' + (err as Error).message)
          setIsSaving(false)
          setIsUploadingImage(false)
          return
        } finally {
          setIsUploadingImage(false)
        }
      }

      const data = {
        title:      title.trim(),
        content:    html,
        coverImage: finalCoverImage || null,
        featured,
      }

      if (isEditMode && id) {
        await updateStory(id, data)
        addToast('success', 'Story updated!')
        setTimeout(() => navigate(`/stories/${id}`), 800)
      } else {
        const newStory = await createStory(data, null)
        addToast('success', 'Story published!')
        setTimeout(() => navigate(`/stories/${newStory.id}`), 800)
      }
    } catch (err) {
      addToast('error', (err as Error).message ?? 'Save failed')
      setIsSaving(false)
    }
  }

  const handleCancel = () => {
    if (isEditMode && id) navigate(`/stories/${id}`)
    else navigate('/stories')
  }

  // Character count from plain text (strip HTML tags)
  const charCount = content.replace(/<[^>]*>/g, '').length

  /* ── Loading state ── */
  if (isFetching) {
    return (
      <div className="flex h-[400px] items-center justify-center">
        <svg className="h-8 w-8 animate-spin text-[#ef62a4]" viewBox="0 0 24 24" fill="none">
          <circle cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="3" strokeDasharray="32" strokeDashoffset="12" />
        </svg>
      </div>
    )
  }

  return (
    <div className="relative flex h-[calc(100vh-100px)] gap-4">
      {/* ── Toasts ── */}
      <div className="fixed bottom-6 right-6 z-200 flex flex-col gap-2">
        {toasts.map((t) => (
          <div key={t.id}
            className={`flex items-center gap-3 rounded-[10px] px-4 py-3 text-[13px] font-medium text-white shadow-lg
              ${t.type === 'success' ? 'bg-[#22c55e]' : 'bg-[#ef4444]'}`}>
            {t.text}
            <button type="button" onClick={() => setToasts((prev) => prev.filter((x) => x.id !== t.id))} className="ml-1 opacity-70 hover:opacity-100">
              <svg width="12" height="12" viewBox="0 0 14 14" fill="none">
                <path d="M1 1L13 13M1 13L13 1" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
              </svg>
            </button>
          </div>
        ))}
      </div>

      {/* ── Left Sidebar – Question Builder ── */}
      {/* <div className="hidden w-[210px] shrink-0 space-y-4 md:flex md:flex-col">
        <div>
          <h3 className="text-[14px] font-semibold text-[#220814]">Question Builder</h3>
          <p className="text-[11px] text-[#8a7c82]">Click to insert a question block</p>
        </div>

        <div className="flex-1 space-y-1.5 overflow-y-auto">
          {questionTypes.map((type) => (
            <button
              key={type.id}
              type="button"
              title={`Insert ${type.label} block`}
              onClick={() => insertTemplate(type.id)}
              className="flex w-full cursor-pointer items-center gap-3 rounded-[8px] border border-[#ebe7e9] bg-white p-2.5 text-left transition-colors hover:border-[#ef62a4] hover:bg-[#fff8fc] active:scale-[0.98]"
            >
              <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-[6px] border border-[#ebe7e9] text-[14px]">
                {type.icon}
              </div>
              <div className="min-w-0 flex-1">
                <p className="truncate text-[11px] font-medium text-[#220814]">{type.label}</p>
                <p className="truncate text-[9px] text-[#8a7c82]">{type.description}</p>
              </div>
              <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 16 16" fill="none" className="shrink-0 text-[#999]">
                <path d="M6 3.5h4M6 8h4M6 12.5h4M4 3.5h.01M4 8h.01M4 12.5h.01" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round"/>
              </svg>
            </button>
          ))}
        </div>

        <p className="text-[10px] text-[#C7C7CC] leading-relaxed">
          Click any block above to insert a template at your cursor position.
        </p>
      </div> */}

      {/* ── Main content area ── */}
      <div className="flex min-h-0 flex-1 flex-col overflow-y-auto rounded-[12px] border border-[#ebe7e9] bg-white">
        <div className="flex-1 p-6">
          {/* Breadcrumb */}
          <div className="mb-4 flex items-center gap-2 text-[13px]">
            <button type="button" onClick={() => navigate('/stories')}
              className="text-[#8a7c82] hover:text-[#220814]">
              Stories & Updates
            </button>
            <span className="text-[#8a7c82]">›</span>
            <span className="text-[#220814]">{isEditMode ? (title || 'Edit Post') : 'New Post'}</span>
          </div>

          <h2 className="mb-6 text-[18px] font-semibold text-[#220814]">
            {isEditMode ? 'Edit Post' : 'Create New Post'}
          </h2>

          <div className="space-y-6">
            {/* Cover Image */}
            <div>
              {!coverImage ? (
                <label htmlFor="cover-image"
                  className="flex h-[260px] cursor-pointer flex-col items-center justify-center rounded-[12px] border border-dashed border-[#ebe7e9] bg-[#fafafa] transition-colors hover:border-[#ef62a4] hover:bg-[#fff8fc]">
                  <div className="flex flex-col items-center gap-3 px-6 text-center">
                    <svg xmlns="http://www.w3.org/2000/svg" width="36" height="36" viewBox="0 0 32 32" fill="none">
                      <path d="M29.3327 8.99984C29.885 8.99984 30.3327 8.55212 30.3327 7.99984C30.3327 7.44755 29.885 6.99984 29.3327 6.99984V7.99984V8.99984ZM18.666 6.99984C18.1137 6.99984 17.666 7.44755 17.666 7.99984C17.666 8.55212 18.1137 8.99984 18.666 8.99984V7.99984V6.99984ZM24.9993 2.6665C24.9993 2.11422 24.5516 1.6665 23.9993 1.6665C23.4471 1.6665 22.9993 2.11422 22.9993 2.6665H23.9993H24.9993ZM22.9993 13.3332C22.9993 13.8855 23.4471 14.3332 23.9993 14.3332C24.5516 14.3332 24.9993 13.8855 24.9993 13.3332H23.9993H22.9993ZM29.3327 7.99984V6.99984H23.9993V7.99984V8.99984H29.3327V7.99984ZM23.9993 7.99984V6.99984H18.666V7.99984V8.99984H23.9993V7.99984ZM23.9993 2.6665H22.9993V7.99984H23.9993H24.9993V2.6665H23.9993ZM23.9993 7.99984H22.9993V13.3332H23.9993H24.9993V7.99984H23.9993Z" fill="#8A7C82"/>
                      <path d="M15.3327 4C9.36156 4 6.376 4 4.52101 5.85499C2.66602 7.70998 2.66602 10.6955 2.66602 16.6667C2.66602 22.6378 2.66602 25.6234 4.52101 27.4783C6.376 29.3333 9.36156 29.3333 15.3327 29.3333C21.3038 29.3333 24.2894 29.3333 26.1444 27.4783C27.9993 25.6234 27.9993 22.6378 27.9993 16.6667V16" stroke="#8A7C82" strokeWidth="2" strokeLinecap="round"/>
                      <path d="M6.66602 28.0002C12.2793 21.665 18.5876 13.2635 27.9993 19.5648" stroke="#8A7C82" strokeWidth="2"/>
                    </svg>
                    <div>
                      <p className="text-[14px] text-[#220814]">
                        Drag & drop or{' '}
                        <span className="font-medium text-[#ef62a4]">Choose image</span> to upload
                      </p>
                      <p className="mt-1 text-[11px] text-[#8a7c82]">Recommended: 1920 × 1080 px · JPG, PNG, GIF, WEBP</p>
                    </div>
                  </div>
                  <input id="cover-image" type="file" accept="image/*" ref={imageInputRef}
                    onChange={handleImageSelect} className="hidden" />
                </label>
              ) : (
                <div className="relative overflow-hidden rounded-[12px]">
                  <img src={coverImage} alt="Cover preview" className="h-[260px] w-full object-cover" />
                  {isUploadingImage && (
                    <div className="absolute inset-0 flex items-center justify-center bg-black/40">
                      <svg className="h-8 w-8 animate-spin text-white" viewBox="0 0 24 24" fill="none">
                        <circle cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="3" strokeDasharray="32" strokeDashoffset="12" />
                      </svg>
                    </div>
                  )}
                  <button type="button"
                    onClick={() => { setCoverImage(''); setImageFile(null) }}
                    className="absolute right-2 top-2 rounded-full bg-white/90 p-2 shadow-lg hover:bg-white">
                    <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
                      <path d="M2 2L14 14M2 14L14 2" stroke="#220814" strokeWidth="2" strokeLinecap="round" />
                    </svg>
                  </button>
                  <button type="button"
                    onClick={() => imageInputRef.current?.click()}
                    className="absolute bottom-2 right-2 rounded-[8px] bg-white/90 px-3 py-1.5 text-[11px] font-medium text-[#220814] shadow hover:bg-white">
                    Change image
                  </button>
                  <input id="cover-image-change" type="file" accept="image/*" ref={imageInputRef}
                    onChange={handleImageSelect} className="hidden" />
                </div>
              )}
            </div>

            {/* Title */}
            <div>
              <label htmlFor="title" className="mb-2 block text-[13px] font-semibold text-[#220814]">
                Title <span className="text-red-500">*</span>
              </label>
              <input type="text" id="title" value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="Enter post title…"
                maxLength={200}
                className="h-10 w-full rounded-[10px] border border-[#ebe7e9] bg-white px-4 text-[12px] text-[#220814] placeholder:text-[#c5c0db] focus:border-[#ef62a4] focus:outline-none" />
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

              {/* Formatting Toolbar */}
              <div className="flex flex-wrap items-center gap-0.5 rounded-t-[8px] border border-b-0 border-[#ebe7e9] bg-[#fafafa] px-2 py-2">
                {TOOLBAR_BUTTONS.map((btn, i) => (
                  <>
                    {/* Visual separators between button groups */}
                    {(i === 3 || i === 7) && (
                      <div key={`sep${i}`} className="mx-1 h-5 w-px bg-[#e0dce0]" />
                    )}
                    <button
                      key={btn.label}
                      type="button"
                      title={btn.title}
                      onMouseDown={(e) => {
                        // Prevent blur so selection stays active
                        e.preventDefault()
                        applyFormat(btn.command, btn.value)
                      }}
                      className={`min-w-[28px] rounded px-2 py-1 text-[11px] text-[#613d4e] transition-colors hover:bg-[#ffe4f0] hover:text-[#ef62a4] active:bg-[#ffd6ec] ${btn.btnClass ?? ''}`}
                    >
                      {btn.label}
                    </button>
                  </>
                ))}
              </div>

              {/* contentEditable rich text area */}
              <div className="relative">
                <div
                  ref={editorRef}
                  contentEditable
                  suppressContentEditableWarning
                  onInput={handleEditorInput}
                  className={[
                    'min-h-[480px] w-full overflow-y-auto rounded-b-[8px] border border-[#ebe7e9] bg-white',
                    'px-4 py-3 text-[13px] leading-relaxed text-[#220814]',
                    'focus:border-[#ef62a4] focus:outline-none',
                    // Headings
                    '[&_h1]:mb-2 [&_h1]:mt-4 [&_h1]:text-[22px] [&_h1]:font-bold [&_h1]:text-[#220814]',
                    '[&_h2]:mb-2 [&_h2]:mt-3 [&_h2]:text-[18px] [&_h2]:font-semibold [&_h2]:text-[#220814]',
                    '[&_h3]:mb-1.5 [&_h3]:mt-3 [&_h3]:text-[16px] [&_h3]:font-semibold [&_h3]:text-[#220814]',
                    '[&_h4]:mb-1 [&_h4]:mt-2 [&_h4]:text-[14px] [&_h4]:font-medium [&_h4]:text-[#220814]',
                    '[&_h5]:mb-1 [&_h5]:mt-2 [&_h5]:text-[13px] [&_h5]:font-medium [&_h5]:text-[#8a7c82]',
                    // Lists
                    '[&_ul]:my-1 [&_ul]:list-disc [&_ul]:pl-6',
                    '[&_ol]:my-1 [&_ol]:list-decimal [&_ol]:pl-6',
                    '[&_li]:my-0.5',
                    // Inline formatting
                    '[&_strong]:font-bold [&_b]:font-bold',
                    '[&_em]:italic [&_i]:italic',
                    '[&_u]:underline',
                    // Divider
                    '[&_hr]:my-3 [&_hr]:border-[#e8e4e6]',
                    // Paragraphs & divs
                    '[&_p]:my-1',
                  ].join(' ')}
                />
                {/* Placeholder (shown when editor is empty) */}
                {!content && (
                  <div className="pointer-events-none absolute left-4 top-3 select-none text-[13px] text-[#c5c0db]">
                    Write your post content here…
                    <br /><br />
                    <span className="text-[11px]">Use the Question Builder on the left to insert question blocks, or the toolbar above for formatting.</span>
                  </div>
                )}
              </div>
            </div>

            {/* Featured toggle */}
            <label className="flex cursor-pointer items-center gap-3">
              <div className="relative">
                <input type="checkbox" checked={featured} onChange={(e) => setFeatured(e.target.checked)} className="sr-only" />
                <div className={`h-5 w-10 rounded-full transition-colors ${featured ? 'bg-[#ef62a4]' : 'bg-[#d1d5db]'}`} />
                <div className={`absolute top-0.5 h-4 w-4 rounded-full bg-white shadow transition-transform ${featured ? 'translate-x-5' : 'translate-x-0.5'}`} />
              </div>
              <span className="text-[13px] font-medium text-[#220814]">Mark as featured story</span>
            </label>
          </div>
        </div>

        {/* Sticky footer */}
        <div className="sticky bottom-0 flex items-center justify-end gap-3 border-t border-[#ebe7e9] bg-white px-6 py-4">
          <button type="button" onClick={handleCancel} disabled={isSaving}
            className="rounded-[8px] border border-[#8A7C82] bg-white px-6 py-1.5 text-[13px] font-medium text-[#220814] disabled:opacity-50">
            Cancel
          </button>
          <button type="button" onClick={handleSubmit}
            disabled={!title.trim() || !content.replace(/<[^>]*>/g, '').trim() || isSaving}
            className="flex items-center gap-2 rounded-[8px] bg-linear-to-br from-[#ef62a4] to-[#fc298c] px-6 py-1.5 text-[13px] font-medium text-white border border-[#8A7C82] disabled:opacity-60">
            {isSaving && (
              <svg className="h-3.5 w-3.5 animate-spin" viewBox="0 0 24 24" fill="none">
                <circle cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="3" strokeDasharray="32" strokeDashoffset="12" />
              </svg>
            )}
            {isSaving
              ? isUploadingImage ? 'Uploading image…' : isEditMode ? 'Saving…' : 'Publishing…'
              : isEditMode ? 'Save Changes' : 'Publish Post'}
          </button>
        </div>
      </div>
    </div>
  )
}
