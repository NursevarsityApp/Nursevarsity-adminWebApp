import { useCallback, useEffect, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { useStudyMaterial } from '../context/StudyMaterialContext'
import type { StudyTopic } from '../types/studyMaterial'

function isHtml(s: string | undefined | null) {
  return /<[a-z][\s\S]*>/i.test(s ?? '')
}

function Spinner() {
  return (
    <svg className="h-7 w-7 animate-spin text-[#ef62a4]" viewBox="0 0 24 24" fill="none">
      <circle cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="3" strokeDasharray="32" strokeDashoffset="12" />
    </svg>
  )
}

export default function StudyMaterialDetailPage() {
  const navigate = useNavigate()
  const { categoryId, topicId } = useParams<{ categoryId: string; topicId: string }>()
  const { getCategoryById, getTopicFull, deleteTopic } = useStudyMaterial()

  const category = categoryId ? getCategoryById(categoryId) : undefined

  const [topic,       setTopic]      = useState<StudyTopic | null>(null)
  const [isFetching,  setIsFetching] = useState(true)
  const [fetchError,  setFetchError] = useState<string | null>(null)
  const [showDelete,  setShowDelete] = useState(false)
  const [isDeleting,  setIsDeleting] = useState(false)
  const [menuOpen,    setMenuOpen]   = useState(false)

  const load = useCallback(async () => {
    if (!topicId) return
    setIsFetching(true)
    setFetchError(null)
    try {
      const t = await getTopicFull(topicId)
      setTopic(t)
    } catch (err) {
      setFetchError((err as Error).message)
    } finally {
      setIsFetching(false)
    }
  }, [topicId, getTopicFull])

  useEffect(() => { load() }, [load])

  const handleDelete = async () => {
    if (!topicId || isDeleting) return
    setIsDeleting(true)
    try {
      await deleteTopic(topicId)
      navigate('/study-material')
    } catch {
      setIsDeleting(false)
      setShowDelete(false)
    }
  }

  if (isFetching) {
    return <div className="flex h-[400px] items-center justify-center"><Spinner /></div>
  }
  if (fetchError || !topic) {
    return (
      <div className="flex h-[400px] flex-col items-center justify-center gap-3">
        <p className="text-[14px] text-[#8a7c82]">{fetchError ?? 'Topic not found'}</p>
        <button onClick={() => navigate('/study-material')} className="rounded-[8px] border border-[#ebe7e9] px-4 py-1.5 text-[12px] text-[#220814]">
          Back to Study Material
        </button>
      </div>
    )
  }

  return (
    <div className="mx-auto max-w-4xl space-y-4">
      {/* Breadcrumb */}
      <div className="flex items-center gap-2 text-[13px]">
        <button type="button" onClick={() => navigate('/study-material')}
          className="flex items-center gap-2 text-[#220814] hover:text-[#ef62a4]">
          <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none">
            <path d="M5 12L20 12" stroke="#141B34" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
            <path d="M9 7L4.7 11.29C4.37 11.63 4.2 11.79 4.2 12C4.2 12.21 4.37 12.37 4.7 12.7L9 17" stroke="#141B34" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        </button>
        <span className="text-[#8a7c82]">Study Material</span>
        {category && <><span className="text-[#8a7c82]">›</span><span className="text-[#8a7c82]">{category.name}</span></>}
        <span className="text-[#8a7c82]">›</span>
        <span className="line-clamp-1 text-[#220814]">{topic.title}</span>
      </div>

      {/* Header */}
      <div className="flex items-start justify-between gap-4">
        <div className="flex-1 min-w-0">
          <h1 className="text-[18px] font-bold text-[#220814]">{topic.title}</h1>
          {topic.tags.length > 0 && (
            <div className="mt-2 flex flex-wrap gap-1.5">
              {topic.tags.map((tag) => (
                <span key={tag} className="rounded-full bg-[#FFEFF7] px-2.5 py-0.5 text-[11px] text-[#ef62a4]">{tag}</span>
              ))}
            </div>
          )}
          <p className="mt-1 text-[11px] text-[#8a7c82]">
            Updated {new Date(topic.updatedAt).toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' })}
          </p>
        </div>

        <div className="relative shrink-0">
          <button type="button" onClick={() => setMenuOpen(!menuOpen)}
            className="flex h-8 w-8 items-center justify-center rounded-[8px] border border-[#ebe7e9] text-[#8a7c82] hover:border-[#ef62a4]">
            <svg width="4" height="14" viewBox="0 0 4 16" fill="none">
              <circle cx="2" cy="2"  r="1.5" fill="currentColor" />
              <circle cx="2" cy="8"  r="1.5" fill="currentColor" />
              <circle cx="2" cy="14" r="1.5" fill="currentColor" />
            </svg>
          </button>
          {menuOpen && (
            <>
              <div className="fixed inset-0 z-10" onClick={() => setMenuOpen(false)} />
              <div className="absolute right-0 top-9 z-20 w-[150px] rounded-[8px] border border-[#ebe7e9] bg-white py-1 shadow-lg">
                <button type="button"
                  onClick={() => { navigate(`/study-material/${categoryId}/${topicId}/edit`); setMenuOpen(false) }}
                  className="flex w-full items-center gap-2 px-3 py-2 text-left text-[12px] text-[#220814] hover:bg-[#fafafa]">
                  <svg width="13" height="13" viewBox="0 0 12 12" fill="none"><path d="M9 1.5L10.5 3L4.5 9H3V7.5L9 1.5z" stroke="#613d4e" strokeWidth="1.2" strokeLinejoin="round" /></svg>
                  Edit Topic
                </button>
                <button type="button"
                  onClick={() => { setShowDelete(true); setMenuOpen(false) }}
                  className="flex w-full items-center gap-2 px-3 py-2 text-left text-[12px] text-red-400 hover:bg-[#fff8fc]">
                  <svg width="12" height="13" viewBox="0 0 12 13" fill="none"><path d="M3.5 2h4M1 4h10M9 4l-.6 7H3.6L3 4" stroke="#e14942" strokeWidth="1.2" strokeLinecap="round" strokeLinejoin="round" /></svg>
                  Delete Topic
                </button>
              </div>
            </>
          )}
        </div>
      </div>

      {/* Content */}
      <div className="rounded-[12px] border border-[#ebe7e9] bg-white p-6 md:p-8">
        {isHtml(topic.body) ? (
          <div className="story-content text-[14px] leading-[1.8] text-[#220814]"
            dangerouslySetInnerHTML={{ __html: topic.body }} />
        ) : (
          <p className="whitespace-pre-wrap text-[14px] leading-[1.8] text-[#220814]">{topic.body}</p>
        )}
      </div>

      {/* Delete confirm modal */}
      {showDelete && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#5c5c5c]/60 p-4">
          <div className="relative w-full max-w-sm rounded-[12px] bg-white p-6 shadow-[0px_8px_40px_rgba(0,0,0,0.18)]">
            <button onClick={() => setShowDelete(false)} disabled={isDeleting}
              className="absolute right-4 top-4 text-[#8a7c82] hover:text-[#220814] disabled:opacity-40">
              <svg width="14" height="14" viewBox="0 0 14 14" fill="none"><path d="M1 1L13 13M1 13L13 1" stroke="currentColor" strokeWidth="2" strokeLinecap="round" /></svg>
            </button>
            <div className="mb-4 flex justify-center">
              <svg xmlns="http://www.w3.org/2000/svg" width="52" height="52" viewBox="0 0 52 52" fill="none">
                <path d="M11.531 20.98C16.7607 11.7263 19.3755 7.09944 22.9635 5.90841C24.9375 5.25318 27.0638 5.25318 29.0378 5.90841C32.6258 7.09944 35.2406 11.7263 40.4703 20.98C45.6999 30.2337 48.3147 34.8606 47.5303 38.6306C47.0988 40.7046 46.0356 42.5859 44.4932 44.0047C41.6895 46.5837 36.4599 46.5837 26.0007 46.5837C15.5414 46.5837 10.3118 46.5837 7.50807 44.0047C5.96566 42.5859 4.9025 40.7046 4.47097 38.6306C3.68657 34.8606 6.30139 30.2337 11.531 20.98Z" stroke="#EF62A4" strokeWidth="1.5"/>
                <path d="M25.982 34.667H26.0015" stroke="#EF62A4" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
                <path d="M26 28.167L26 19.5003" stroke="#EF62A4" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
              </svg>
            </div>
            <p className="mb-6 text-center text-[14px] text-[#220814]">
              Are you sure you want to delete<br /><span className="font-semibold">"{topic.title}"</span>?
            </p>
            <div className="flex gap-3">
              <button onClick={handleDelete} disabled={isDeleting}
                className="flex flex-1 items-center justify-center gap-2 rounded-[8px] bg-linear-to-br from-[#ef62a4] to-[#fc298c] py-2 text-[13px] font-medium text-white border border-[#8A7C82] disabled:opacity-60">
                {isDeleting && <Spinner />} Yes, Delete
              </button>
              <button onClick={() => setShowDelete(false)} disabled={isDeleting}
                className="flex-1 rounded-[8px] border border-[#ebe7e9] bg-white py-2 text-[13px] font-medium text-[#220814] disabled:opacity-50">
                Cancel
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
