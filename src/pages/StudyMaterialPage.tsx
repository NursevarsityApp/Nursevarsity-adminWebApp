import { useCallback, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useStudyMaterial } from '../context/StudyMaterialContext'
import searchIcon from '../assets/icons/search.svg'
import alertIcon from '../assets/icons/alert.svg'
/* ── Toast ── */
type ToastType = 'success' | 'error'
interface ToastMsg { id: number; type: ToastType; text: string }

function useToasts() {
  const [toasts, setToasts] = useState<ToastMsg[]>([])
  const add = useCallback((type: ToastType, text: string) => {
    const id = Date.now()
    setToasts((p) => [...p, { id, type, text }])
    setTimeout(() => setToasts((p) => p.filter((t) => t.id !== id)), 4000)
  }, [])
  const remove = useCallback((id: number) => setToasts((p) => p.filter((t) => t.id !== id)), [])
  return { toasts, add, remove }
}

/* ── Spinner ── */
function Spinner() {
  return (
    <svg className="h-6 w-6 animate-spin text-[#ef62a4]" viewBox="0 0 24 24" fill="none">
      <circle cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="3" strokeDasharray="32" strokeDashoffset="12" />
    </svg>
  )
}

/* ── Confirm Modal ── */
function ConfirmModal({
  title, body, onConfirm, onClose, busy
}: { title: string; body: string; onConfirm: () => void; onClose: () => void; busy: boolean }) {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#5c5c5c]/60 p-4">
      <div className="relative w-full max-w-sm rounded-[12px] bg-white p-6 shadow-[0px_8px_40px_rgba(0,0,0,0.18)]">
        <button onClick={onClose} disabled={busy} className="absolute right-4 top-4 text-[#8a7c82] hover:text-[#220814]">
          <svg width="14" height="14" viewBox="0 0 14 14" fill="none"><path d="M1 1L13 13M1 13L13 1" stroke="currentColor" strokeWidth="2" strokeLinecap="round" /></svg>
        </button>
        <div className="mb-4 flex justify-center">
          <img src={alertIcon} alt="alert" className="mx-auto mb-5 h-12 w-12" />
        </div>
        <p className="mb-6 text-center text-[14px] text-[#220814]">
          {title}<br /><span className="font-semibold">{body}</span>
        </p>
        <div className="flex gap-3">
          <button onClick={onConfirm} disabled={busy}
            className="flex flex-1 items-center justify-center gap-2 rounded-[8px] bg-linear-to-br from-[#ef62a4] to-[#fc298c] py-2 text-[13px] font-medium text-white border border-[#8A7C82] disabled:opacity-60">
            {busy && <Spinner />} Yes, Delete
          </button>
          <button onClick={onClose} disabled={busy}
            className="flex-1 rounded-[8px] border border-[#ebe7e9] bg-white py-2 text-[13px] font-medium text-[#220814] disabled:opacity-50">
            Cancel
          </button>
        </div>
      </div>
    </div>
  )
}

export default function StudyMaterialPage() {
  const navigate = useNavigate()
  const { categories, isLoading, error, refresh, createCategory, updateCategory, deleteCategory, deleteTopic } = useStudyMaterial()
  const { toasts, add: addToast, remove: removeToast } = useToasts()

  const [searchQuery,           setSearchQuery]           = useState('')
  const [showCreateMenu,        setShowCreateMenu]        = useState(false)
  const [showCreateFolderModal, setShowCreateFolderModal] = useState(false)
  const [showFolderSelectModal, setShowFolderSelectModal] = useState(false)
  const [showDeleteTopicModal,  setShowDeleteTopicModal]  = useState(false)
  const [showDeleteCatModal,    setShowDeleteCatModal]    = useState(false)
  const [editingCategoryId,     setEditingCategoryId]     = useState<string | null>(null)
  const [editingCategoryName,   setEditingCategoryName]   = useState('')
  const [deletingTopicId,       setDeletingTopicId]       = useState<string | null>(null)
  const [deletingTopicTitle,    setDeletingTopicTitle]    = useState('')
  const [deletingCatId,         setDeletingCatId]         = useState<string | null>(null)
  const [deletingCatName,       setDeletingCatName]       = useState('')
  const [newFolderName,         setNewFolderName]         = useState('')
  const [topicMenuOpen,         setTopicMenuOpen]         = useState<string | null>(null)
  const [isBusy,                setIsBusy]                = useState(false)

  /* ── Search filter ── */
  const filtered = categories
    .map((cat) => ({
      ...cat,
      topics: cat.topics.filter((t) =>
        !searchQuery.trim() ||
        t.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
        t.tags.some((tag) => tag.toLowerCase().includes(searchQuery.toLowerCase()))
      ),
    }))
    .filter((cat) => !searchQuery.trim() || cat.topics.length > 0 || cat.name.toLowerCase().includes(searchQuery.toLowerCase()))

  /* ── Category handlers ── */
  const handleCreateFolder = async () => {
    if (!newFolderName.trim()) return
    setIsBusy(true)
    try {
      await createCategory(newFolderName.trim())
      addToast('success', `Folder "${newFolderName}" created`)
      setNewFolderName('')
      setShowCreateFolderModal(false)
    } catch (err) {
      addToast('error', (err as Error).message)
    } finally { setIsBusy(false) }
  }

  const handleSaveCategory = async () => {
    if (!editingCategoryId || !editingCategoryName.trim()) return
    setIsBusy(true)
    try {
      await updateCategory(editingCategoryId, editingCategoryName.trim())
      addToast('success', 'Folder renamed')
    } catch (err) {
      addToast('error', (err as Error).message)
    } finally {
      setIsBusy(false)
      setEditingCategoryId(null)
      setEditingCategoryName('')
    }
  }

  const handleDeleteCategory = async () => {
    if (!deletingCatId) return
    setIsBusy(true)
    try {
      await deleteCategory(deletingCatId)
      addToast('success', `Folder "${deletingCatName}" deleted`)
      setShowDeleteCatModal(false)
    } catch (err) {
      addToast('error', (err as Error).message)
    } finally { setIsBusy(false) }
  }

  /* ── Topic handlers ── */
  const handleDeleteTopic = useCallback(async () => {
    if (!deletingTopicId) return
    setIsBusy(true)
    try {
      await deleteTopic(deletingTopicId)
      addToast('success', 'Topic deleted')
      setShowDeleteTopicModal(false)
    } catch (err) {
      addToast('error', (err as Error).message)
    } finally { setIsBusy(false) }
  }, [deletingTopicId, deleteTopic, addToast])

  /* ── Loading / error ── */
  if (isLoading) {
    return (
      <div className="flex h-[400px] items-center justify-center">
        <Spinner />
      </div>
    )
  }

  if (error) {
    return (
      <div className="flex h-[400px] flex-col items-center justify-center gap-3">
        <p className="text-[13px] text-red-500">{error}</p>
        <button onClick={refresh} className="rounded-[8px] border border-[#ebe7e9] px-4 py-1.5 text-[12px] text-[#220814]">Retry</button>
      </div>
    )
  }

  return (
    <div className="space-y-6">
      {/* ── Toasts ── */}
      <div className="fixed bottom-6 right-6 z-200 flex flex-col gap-2">
        {toasts.map((t) => (
          <div key={t.id} className={`flex items-center gap-3 rounded-[10px] px-4 py-3 text-[13px] font-medium text-white shadow-lg ${t.type === 'success' ? 'bg-[#22c55e]' : 'bg-[#ef4444]'}`}>
            {t.text}
            <button onClick={() => removeToast(t.id)} className="ml-1 opacity-70 hover:opacity-100">
              <svg width="12" height="12" viewBox="0 0 14 14" fill="none"><path d="M1 1L13 13M1 13L13 1" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" /></svg>
            </button>
          </div>
        ))}
      </div>

      {/* ── Header ── */}
      <div className="flex items-center justify-between">
        <h1 className="text-[18px] font-bold text-[#220814]">Study Material</h1>
        <div className="relative">
          <button
            type="button"
            onClick={() => setShowCreateMenu(!showCreateMenu)}
            className="flex items-center gap-2 rounded-[8px] bg-linear-to-br from-[#ef62a4] to-[#fc298c] px-4 py-1.5 text-[12px] font-semibold text-white shadow-[0px_1px_4px_0px_rgba(0,0,0,0.1)] border border-[#8A7C82]"
          >
            <span>Create new</span>
            <span className="text-[16px] leading-none mb-0.5">+</span>
          </button>
          {showCreateMenu && (
            <>
              <div className="fixed inset-0 z-10" onClick={() => setShowCreateMenu(false)} />
              <div className="absolute right-0 top-10 z-20 w-[210px] rounded-[8px] border border-[#ebe7e9] bg-white py-1.5 shadow-lg">
                <button type="button" onClick={() => { setShowCreateFolderModal(true); setShowCreateMenu(false) }}
                  className="flex w-full items-center gap-2 px-4 py-2 text-left text-[12px] text-[#220814] hover:bg-[#fafafa]">
                  <svg width="16" height="16" viewBox="0 0 16 16" fill="none"><path d="M1 3.5h4.5l1.5 2H15v8H1V3.5z" stroke="#613d4e" strokeWidth="1.2" strokeLinejoin="round" /></svg>
                  Create Subject Folder
                </button>
                <button type="button" onClick={() => { setShowFolderSelectModal(true); setShowCreateMenu(false) }}
                  className="flex w-full items-center gap-2 px-4 py-2 text-left text-[12px] text-[#220814] hover:bg-[#fafafa]">
                  <svg width="16" height="16" viewBox="0 0 16 16" fill="none"><path d="M8 3v10M3 8h10" stroke="#613d4e" strokeWidth="1.5" strokeLinecap="round" /></svg>
                  Upload Topic File
                </button>
              </div>
            </>
          )}
        </div>
      </div>

      {/* ── Search ── */}
      <div className="relative w-full max-w-[340px]">
        <input type="text" placeholder="Search topics or tags…" value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          className="h-9 w-full rounded-[10px] border border-[#F0F0F0] bg-[#FAFAFA] pl-3 pr-9 text-[12px] text-[#220814] placeholder:text-[#ac9ba3] focus:outline-none focus:border-[#ef62a4]" />
        <img src={searchIcon} alt="" className="absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 pointer-events-none" />
      </div>

      {/* ── Empty state ── */}
      {filtered.length === 0 && (
        <div className="flex flex-col items-center justify-center gap-3 py-16">
          <p className="text-[14px] text-[#8a7c82]">No study material found.</p>
          <button onClick={() => setShowCreateFolderModal(true)}
            className="rounded-[8px] bg-linear-to-br from-[#ef62a4] to-[#fc298c] px-5 py-2 text-[12px] font-medium text-white">
            Create First Folder
          </button>
        </div>
      )}

      {/* ── Categories ── */}
      {filtered.map((category) => (
        <div key={category.id} className="space-y-3">
          {/* Category header */}
          <div className="flex items-center gap-2">
            {editingCategoryId === category.id ? (
              <>
                <input autoFocus value={editingCategoryName} onChange={(e) => setEditingCategoryName(e.target.value)}
                  onKeyDown={(e) => e.key === 'Enter' && handleSaveCategory()}
                  className="h-8 flex-1 max-w-[280px] rounded-[6px] border border-[#ef62a4] bg-white px-2 text-[14px] font-semibold text-[#220814] focus:outline-none" />
                <button onClick={handleSaveCategory} disabled={isBusy} className="text-green-600 hover:text-green-700">
                  <svg width="16" height="16" viewBox="0 0 16 16" fill="none"><path d="M3 8L6 11L13 4" stroke="currentColor" strokeWidth="2" strokeLinecap="round" /></svg>
                </button>
                <button onClick={() => { setEditingCategoryId(null); setEditingCategoryName('') }} className="text-red-400 hover:text-red-600">
                  <svg width="14" height="14" viewBox="0 0 14 14" fill="none"><path d="M1 1L13 13M1 13L13 1" stroke="currentColor" strokeWidth="2" strokeLinecap="round" /></svg>
                </button>
              </>
            ) : (
              <>
                <span className="text-[18px]">{category.icon}</span>
                <h2 className="text-[13px] font-semibold text-[#220814]">{category.name}</h2>
                <span className="text-[11px] text-[#8a7c82]">({category.topics.length})</span>
                {/* Rename */}
                <button onClick={() => { setEditingCategoryId(category.id); setEditingCategoryName(category.name) }}
                  title="Rename folder" className="ml-1 text-[#8a7c82] hover:text-[#220814]">
                  <svg xmlns="http://www.w3.org/2000/svg" width="11" height="11" viewBox="0 0 10 10" fill="none">
                    <path d="M8.67982 1.08203L8.91797 1.32018C9.10299 1.50519 9.10299 1.80436 8.91797 1.9874L8.34522 2.56212L7.43788 1.65478L8.01063 1.08203C8.19564 0.897013 8.49481 0.897013 8.67785 1.08203H8.67982ZM4.12931 4.96531L6.77065 2.322L7.678 3.22935L5.03469 5.87069C4.97761 5.92777 4.90676 5.9691 4.83 5.99075L3.67859 6.31944L4.00728 5.16804C4.02893 5.09128 4.07027 5.02042 4.12734 4.96334L4.12931 4.96531ZM7.3434 0.414801L3.46012 4.29612C3.28888 4.46735 3.16489 4.67795 3.09994 4.90823L2.53703 6.87645C2.48979 7.04178 2.53506 7.21891 2.65709 7.34094C2.77912 7.46297 2.95626 7.50824 3.12159 7.461L5.0898 6.8981C5.32205 6.83118 5.53265 6.70718 5.70191 6.53791L9.5852 2.6566C10.1383 2.10353 10.1383 1.20602 9.5852 0.652955L9.34704 0.414801C8.79398 -0.138267 7.89647 -0.138267 7.3434 0.414801ZM1.73203 1.1824C0.775476 1.1824 0 1.95788 0 2.91443V8.26797C0 9.22452 0.775476 10 1.73203 10H7.08557C8.04212 10 8.8176 9.22452 8.8176 8.26797V6.06357C8.8176 5.8018 8.607 5.5912 8.34522 5.5912C8.08345 5.5912 7.87285 5.8018 7.87285 6.06357V8.26797C7.87285 8.70295 7.52054 9.05526 7.08557 9.05526H1.73203C1.29705 9.05526 0.944742 8.70295 0.944742 8.26797V2.91443C0.944742 2.47946 1.29705 2.12715 1.73203 2.12715H3.93643C4.1982 2.12715 4.4088 1.91655 4.4088 1.65478C4.4088 1.393 4.1982 1.1824 3.93643 1.1824H1.73203Z" fill="#613D4E"/>
                  </svg>
                </button>
                {/* Add topic */}
                <button onClick={() => navigate(`/study-material/${category.id}/create`)} title="Add topic"
                  className="flex h-6 w-6 ml-6 items-center justify-center rounded-[6px] bg-[#FFEFF7] border border-[#8A7C82] text-[#ef62a4] hover:bg-[#ffdcf0]">
                  <svg width="12" height="12" viewBox="0 0 12 12" fill="none"><path d="M6 2V10M2 6H10" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" /></svg>
                </button>
                {/* Delete folder */}
                <button onClick={() => { setDeletingCatId(category.id); setDeletingCatName(category.name); setShowDeleteCatModal(true) }}
                  title="Delete folder" className="ml-1 text-[#d0cdd0] hover:text-red-400">
                  <svg width="13" height="13" viewBox="0 0 24 24" fill="none"><path d="M9 3H15M3 6H21M19 6L18.3 16.5C18.19 18.1 18.14 18.89 17.8 19.49C17.5 20.01 17.05 20.44 16.5 20.7C15.88 21 15.09 21 13.51 21H10.49C8.91 21 8.12 21 7.5 20.7C6.95 20.44 6.5 20.01 6.2 19.49C5.86 18.89 5.81 18.1 5.7 16.5L5 6" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" /></svg>
                </button>
              </>
            )}
          </div>

          {/* Topics grid */}
          {category.topics.length === 0 ? (
            <button onClick={() => navigate(`/study-material/${category.id}/create`)}
              className="flex h-20 w-full items-center justify-center rounded-[10px] border-2 border-dashed border-[#ebe7e9] text-[12px] text-[#8a7c82] hover:border-[#ef62a4] hover:text-[#ef62a4] transition-colors">
              + Add first topic
            </button>
          ) : (
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
              {category.topics.map((topic) => (
                <div key={topic.id}
                  className="group relative cursor-pointer rounded-[10px] border border-[#ebe7e9] bg-white p-4 transition-all hover:border-[#ef62a4] hover:shadow-md"
                  onClick={() => navigate(`/study-material/${category.id}/${topic.id}`)}>

                  {/* Three-dots menu */}
                  <div className="absolute right-2 top-2" onClick={(e) => e.stopPropagation()}>
                    <button type="button"
                      onClick={() => setTopicMenuOpen(topicMenuOpen === topic.id ? null : topic.id)}
                      className="flex h-6 w-6 items-center justify-center text-[#c5c0c8] hover:text-[#8a7c82]">
                      <svg width="4" height="12" viewBox="0 0 4 16" fill="none">
                        <circle cx="2" cy="2"  r="1.5" fill="currentColor" />
                        <circle cx="2" cy="8"  r="1.5" fill="currentColor" />
                        <circle cx="2" cy="14" r="1.5" fill="currentColor" />
                      </svg>
                    </button>
                    {topicMenuOpen === topic.id && (
                      <>
                        <div className="fixed inset-0 z-10" onClick={() => setTopicMenuOpen(null)} />
                        <div className="absolute right-0 top-7 z-20 w-[150px] rounded-[8px] border border-[#ebe7e9] bg-white py-1 shadow-lg">
                          <button type="button"
                            onClick={() => { navigate(`/study-material/${category.id}/${topic.id}/edit`); setTopicMenuOpen(null) }}
                            className="flex w-full items-center gap-2 px-3 py-2 text-left text-[11px] text-[#220814] hover:bg-[#fafafa]">
                            <svg width="12" height="12" viewBox="0 0 12 12" fill="none"><path d="M9 1.5L10.5 3L4.5 9H3V7.5L9 1.5z" stroke="#613d4e" strokeWidth="1.2" strokeLinejoin="round" /></svg>
                            Edit Topic
                          </button>
                          <button type="button"
                            onClick={() => { setDeletingTopicId(topic.id); setDeletingTopicTitle(topic.title); setShowDeleteTopicModal(true); setTopicMenuOpen(null) }}
                            className="flex w-full items-center gap-2 px-3 py-2 text-left text-[11px] text-red-400 hover:bg-[#fff8fc]">
                            <svg width="11" height="12" viewBox="0 0 11 12" fill="none"><path d="M3.5 1h3M1 3h9M8.5 3l-.5 7h-5L2.5 3" stroke="#e14942" strokeWidth="1.2" strokeLinecap="round" strokeLinejoin="round" /></svg>
                            Delete Topic
                          </button>
                        </div>
                      </>
                    )}
                  </div>

                  {/* Topic card content */}
                  <h3 className="mb-2 mr-5 line-clamp-2 text-[12px] font-medium text-[#220814]">{topic.title}</h3>
                  {topic.tags.length > 0 && (
                    <div className="flex flex-wrap gap-1">
                      {topic.tags.slice(0, 3).map((tag) => (
                        <span key={tag} className="rounded-full bg-[#FFEFF7] px-2 py-0.5 text-[10px] text-[#ef62a4]">{tag}</span>
                      ))}
                      {topic.tags.length > 3 && (
                        <span className="text-[10px] text-[#8a7c82]">+{topic.tags.length - 3}</span>
                      )}
                    </div>
                  )}
                  <div className="mt-3 flex items-center justify-between">
                    <span className="text-[10px] text-[#c5c0c8]">
                      {new Date(topic.updatedAt).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}
                    </span>
                    <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
                      <path d="M6 12L10 8L6 4" stroke="#EF62A4" strokeWidth="1.2" strokeLinecap="round" strokeLinejoin="round" />
                    </svg>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      ))}

      {/* ── Create Folder Modal ── */}
      {showCreateFolderModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#5c5c5c]/60 p-4">
          <div className="relative w-full max-w-md rounded-[12px] bg-white p-6 shadow-[0px_8px_40px_rgba(0,0,0,0.18)]">
            <button onClick={() => setShowCreateFolderModal(false)} className="absolute right-4 top-4 text-[#8a7c82]">
              <svg width="14" height="14" viewBox="0 0 14 14" fill="none"><path d="M1 1L13 13M1 13L13 1" stroke="currentColor" strokeWidth="2" strokeLinecap="round" /></svg>
            </button>
            <h3 className="mb-4 text-[16px] font-semibold text-[#220814]">Create Subject Folder</h3>
            <label className="mb-2 block text-[13px] font-medium text-[#220814]">Folder Name</label>
            <input autoFocus type="text" value={newFolderName} onChange={(e) => setNewFolderName(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && handleCreateFolder()}
              placeholder="e.g. Medical Calculations"
              className="mb-5 h-10 w-full rounded-[8px] border border-[#ebe7e9] bg-white px-3 text-[13px] text-[#220814] placeholder:text-[#8a7c82] focus:border-[#ef62a4] focus:outline-none" />
            <div className="flex gap-3">
              <button onClick={() => setShowCreateFolderModal(false)}
                className="flex-1 rounded-[8px] border border-[#ebe7e9] py-2 text-[13px] text-[#220814]">Cancel</button>
              <button onClick={handleCreateFolder} disabled={!newFolderName.trim() || isBusy}
                className="flex flex-1 items-center justify-center gap-2 rounded-[8px] bg-linear-to-br from-[#ef62a4] to-[#fc298c] py-2 text-[13px] font-medium text-white disabled:opacity-60">
                {isBusy && <Spinner />} Create Folder
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ── Select Folder Modal (then navigate to create page) ── */}
      {showFolderSelectModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#5c5c5c]/60 p-4">
          <div className="relative w-full max-w-md rounded-[12px] bg-white p-6 shadow-[0px_8px_40px_rgba(0,0,0,0.18)]">
            <button onClick={() => setShowFolderSelectModal(false)} className="absolute right-4 top-4 text-[#8a7c82]">
              <svg width="14" height="14" viewBox="0 0 14 14" fill="none"><path d="M1 1L13 13M1 13L13 1" stroke="currentColor" strokeWidth="2" strokeLinecap="round" /></svg>
            </button>
            <h3 className="mb-4 text-[15px] font-semibold text-[#220814]">Select a folder for the new topic</h3>
            {categories.length === 0 ? (
              <div className="py-4 text-center text-[13px] text-[#8a7c82]">
                No folders yet.{' '}
                <button onClick={() => { setShowFolderSelectModal(false); setShowCreateFolderModal(true) }} className="text-[#ef62a4]">Create one first.</button>
              </div>
            ) : (
              <div className="space-y-2 max-h-72 overflow-y-auto">
                {categories.map((cat) => (
                  <button key={cat.id} type="button"
                    onClick={() => { setShowFolderSelectModal(false); navigate(`/study-material/${cat.id}/create`) }}
                    className="flex w-full items-center gap-3 rounded-[8px] border border-[#ebe7e9] bg-white p-3 text-left text-[13px] text-[#220814] hover:bg-[#fafafa]">
                    <span className="text-[20px]">{cat.icon}</span>
                    <div>
                      <p className="font-medium">{cat.name}</p>
                      <p className="text-[11px] text-[#8a7c82]">{cat.topics.length} topics</p>
                    </div>
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* ── Delete Topic Confirm ── */}
      {showDeleteTopicModal && (
        <ConfirmModal
          title="Are you sure you want to delete"
          body={`"${deletingTopicTitle}"`}
          onConfirm={handleDeleteTopic}
          onClose={() => setShowDeleteTopicModal(false)}
          busy={isBusy}
        />
      )}

      {/* ── Delete Category Confirm ── */}
      {showDeleteCatModal && (
        <ConfirmModal
          title="Delete folder and ALL its topics?"
          body={`"${deletingCatName}"`}
          onConfirm={handleDeleteCategory}
          onClose={() => setShowDeleteCatModal(false)}
          busy={isBusy}
        />
      )}
    </div>
  )
}
