import { useCallback, useEffect, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { useStories } from '../context/StoriesContext'
import * as storiesApi from '../api/storiesApi'
import { mapStory } from '../context/StoriesContext'
import type { Story } from '../types/stories'

/* ── Delete confirm modal ── */
function DeleteConfirm({
  isOpen,
  isDeleting,
  onClose,
  onConfirm,
}: {
  isOpen: boolean
  isDeleting: boolean
  onClose: () => void
  onConfirm: () => void
}) {
  if (!isOpen) return null
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#5c5c5c]/60 p-4">
      <div className="relative w-full max-w-sm rounded-[12px] bg-white p-6 shadow-[0px_8px_40px_rgba(0,0,0,0.18)]">
        <button type="button" onClick={onClose} disabled={isDeleting}
          className="absolute right-4 top-4 flex h-6 w-6 items-center justify-center text-[#8a7c82] hover:text-[#220814] disabled:opacity-40">
          <svg width="14" height="14" viewBox="0 0 14 14" fill="none">
            <path d="M1 1L13 13M1 13L13 1" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
          </svg>
        </button>
        <div className="mb-4 flex justify-center">
          <svg xmlns="http://www.w3.org/2000/svg" width="52" height="52" viewBox="0 0 52 52" fill="none">
            <path d="M11.531 20.98C16.7607 11.7263 19.3755 7.09944 22.9635 5.90841C24.9375 5.25318 27.0638 5.25318 29.0378 5.90841C32.6258 7.09944 35.2406 11.7263 40.4703 20.98C45.6999 30.2337 48.3147 34.8606 47.5303 38.6306C47.0988 40.7046 46.0356 42.5859 44.4932 44.0047C41.6895 46.5837 36.4599 46.5837 26.0007 46.5837C15.5414 46.5837 10.3118 46.5837 7.50807 44.0047C5.96566 42.5859 4.9025 40.7046 4.47097 38.6306C3.68657 34.8606 6.30139 30.2337 11.531 20.98Z" stroke="#EF62A4" strokeWidth="1.5"/>
            <path d="M25.982 34.667H26.0015" stroke="#EF62A4" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
            <path d="M26 28.167L26 19.5003" stroke="#EF62A4" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
          </svg>
        </div>
        <div className="mb-6 text-center">
          <p className="text-[14px] text-[#220814]">
            Are you sure you want to<br />
            <span className="text-[14px] font-semibold">Delete this Story?</span>
          </p>
        </div>
        <div className="flex gap-3 px-10">
          <button type="button" onClick={onConfirm} disabled={isDeleting}
            className="flex flex-1 items-center justify-center gap-2 rounded-[8px] bg-linear-to-br from-[#ef62a4] to-[#fc298c] py-1.5 text-[12px] font-medium text-white border border-[#8A7C82] disabled:opacity-60">
            {isDeleting && (
              <svg className="h-3.5 w-3.5 animate-spin" viewBox="0 0 24 24" fill="none">
                <circle cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="3" strokeDasharray="32" strokeDashoffset="12" />
              </svg>
            )}
            Yes, Delete
          </button>
          <button type="button" onClick={onClose} disabled={isDeleting}
            className="flex-1 rounded-[8px] bg-white py-1.5 text-[12px] font-medium text-[#220814] border border-[#8A7C82] disabled:opacity-50">
            Cancel
          </button>
        </div>
      </div>
    </div>
  )
}

/** Detect whether content is HTML (from the rich-text editor) or plain text. */
function isHtml(content: string | undefined | null): boolean {
  return /<[a-z][\s\S]*>/i.test(content ?? '')
}

export default function StoryDetailPage() {
  const navigate = useNavigate()
  const { id } = useParams<{ id: string }>()
  const { getStoryById, deleteStory } = useStories()

  const [story, setStory] = useState<Story | null>(null)
  const [isFetching, setIsFetching] = useState(false)
  const [fetchError, setFetchError] = useState<string | null>(null)
  const [showDeleteModal, setShowDeleteModal] = useState(false)
  const [isDeleting, setIsDeleting] = useState(false)

  /* Load story – use context cache first, fetch from API if missing */
  useEffect(() => {
    if (!id) return
    const cached = getStoryById(id)
    if (cached) {
      // If cached story might not have full content (list view omits it), fetch fresh
      if (!cached.content) {
        fetchStory(id)
      } else {
        setStory(cached)
      }
    } else {
      fetchStory(id)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id])

  const fetchStory = useCallback(async (storyId: string) => {
    setIsFetching(true)
    setFetchError(null)
    try {
      const res = await storiesApi.getStory(storyId)
      setStory(mapStory(res.story))
    } catch (err) {
      setFetchError((err as Error).message)
    } finally {
      setIsFetching(false)
    }
  }, [])

  const handleDelete = async () => {
    if (!story || isDeleting) return
    setIsDeleting(true)
    try {
      await deleteStory(story.id)
      navigate('/stories')
    } catch {
      setIsDeleting(false)
      setShowDeleteModal(false)
    }
  }

  if (isFetching) {
    return (
      <div className="flex h-[400px] items-center justify-center">
        <svg className="h-8 w-8 animate-spin text-[#ef62a4]" viewBox="0 0 24 24" fill="none">
          <circle cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="3" strokeDasharray="32" strokeDashoffset="12" />
        </svg>
      </div>
    )
  }

  if (fetchError || !story) {
    return (
      <div className="flex h-[400px] flex-col items-center justify-center gap-3">
        <p className="text-[14px] text-[#8a7c82]">{fetchError ?? 'Story not found'}</p>
        <button type="button" onClick={() => navigate('/stories')}
          className="rounded-[8px] border border-[#8A7C82] px-4 py-1.5 text-[12px] text-[#220814]">
          Back to Stories
        </button>
      </div>
    )
  }

  const fallbackImg = 'https://images.unsplash.com/photo-1576091160399-112ba8d25d1d?w=800'
  const avatarFallback = `https://ui-avatars.com/api/?name=${encodeURIComponent(story.author.name)}&background=ef62a4&color=fff&size=80`

  return (
    <div className="space-y-4">
      {/* Breadcrumb */}
      <div className="flex items-center gap-2 text-[13px]">
        <button type="button" onClick={() => navigate('/stories')}
          className="flex items-center gap-2 text-[#220814] hover:text-[#ef62a4]">
          <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none">
            <path d="M5 12L20 11.9998" stroke="#141B34" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
            <path d="M9 7L4.70711 11.2929C4.37377 11.6262 4.20711 11.7929 4.20711 12C4.20711 12.2071 4.37377 12.3738 4.70711 12.7071L9 17" stroke="#141B34" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
          </svg>
        </button>
        <span className="text-[#8a7c82]">Stories & Updates</span>
        <span className="text-[#8a7c82]">›</span>
        <span className="line-clamp-1 text-[#220814]">{story.title}</span>
      </div>

      {/* Title row */}
      <div className="flex flex-col items-start justify-between gap-4 md:flex-row">
        <div>
          <h1 className="mb-1 text-[16px] font-bold text-[#220814]">{story.title}</h1>
          <p className="text-[12px] text-[#8a7c82]">{story.date}</p>
        </div>
        <div className="flex items-center gap-2">
          {story.featured && (
            <span className="rounded-full bg-[#FDE4F0] px-3 py-1 text-[11px] font-semibold text-[#EF62A4]">Featured</span>
          )}
          <button type="button"
            onClick={() => navigate(`/stories/edit/${story.id}`)}
            className="flex items-center gap-2 rounded-[8px] bg-linear-to-br from-[#ef62a4] to-[#fc298c] px-4 py-1.5 text-[12px] font-semibold text-white shadow-[0px_1px_4px_0px_rgba(0,0,0,0.1)] border border-[#8A7C82]">
            Edit Post
          </button>
          <button type="button"
            onClick={() => setShowDeleteModal(true)}
            className="flex h-8 w-8 items-center justify-center rounded-[8px] border border-[#ebe7e9] hover:border-red-400 hover:bg-red-50">
            <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none">
              <path d="M9 3H15M3 6H21M19 6L18.2987 16.5193C18.1935 18.0975 18.1409 18.8867 17.8 19.485C17.4999 20.0118 17.0472 20.4353 16.5017 20.6997C15.882 21 15.0911 21 13.5093 21H10.4907C8.90891 21 8.11803 21 7.49834 20.6997C6.95276 20.4353 6.50009 20.0118 6.19998 19.485C5.85911 18.8867 5.8065 18.0975 5.70129 16.5193L5 6" stroke="#999999" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
            </svg>
          </button>
        </div>
      </div>

      {/* Cover image + author badge */}
      <div className="relative">
        <div className="overflow-hidden rounded-[16px]">
          <img
            src={story.coverImage ?? fallbackImg}
            alt={story.title}
            className="h-[200px] w-full object-cover md:h-[400px]"
            onError={(e) => { (e.currentTarget as HTMLImageElement).src = fallbackImg }}
          />
        </div>

        {/* Author badge */}
        <div className="absolute left-4 top-[130px] flex items-center gap-3 rounded-full bg-white px-4 py-2.5 shadow-lg md:left-[180px] md:top-[270px]">
          <img
            src={story.author.avatar ?? avatarFallback}
            alt={story.author.name}
            className="h-8 w-8 rounded-full object-cover"
            onError={(e) => { (e.currentTarget as HTMLImageElement).src = avatarFallback }}
          />
          <div className="flex items-center gap-4">
            <p className="text-[13px] font-medium text-[#220814]">{story.author.name}</p>
            <p className="text-[11px] text-[#8a7c82]">{story.author.timeAgo}</p>
          </div>
        </div>

        {/* Content box */}
        <div className="relative mx-auto mt-1 rounded-[16px] md:-mt-16 md:max-w-[820px] md:border md:border-[#ebe7e9] md:bg-white md:p-8 md:shadow-[0px_4px_24px_rgba(0,0,0,0.08)]">
          {isHtml(story.content) ? (
            <div
              className="story-content text-[14px] leading-[1.8] text-[#220814]"
              dangerouslySetInnerHTML={{ __html: story.content ?? '' }}
            />
          ) : (
            <p className="whitespace-pre-wrap text-[14px] leading-[1.8] text-[#220814]">{story.content}</p>
          )}
        </div>
      </div>

      {/* Stats row */}
      <div className="flex items-center gap-6 py-2 text-[12px] text-[#8a7c82]">
        <span>{story.views.toLocaleString()} views</span>
        <span>{story.stats.likes.toLocaleString()} likes</span>
      </div>

      <DeleteConfirm
        isOpen={showDeleteModal}
        isDeleting={isDeleting}
        onClose={() => setShowDeleteModal(false)}
        onConfirm={handleDelete}
      />
    </div>
  )
}
