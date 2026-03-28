import { useCallback, useEffect, useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useStories } from '../context/StoriesContext'
import type { Story } from '../types/stories'

const AUTO_SLIDE_INTERVAL = 5_000

/* ── Toast ── */
type ToastType = 'success' | 'error' | 'info'
interface ToastMsg { id: number; type: ToastType; text: string }

function Toast({ toasts, onDismiss }: { toasts: ToastMsg[]; onDismiss: (id: number) => void }) {
  return (
    <div className="fixed bottom-6 right-6 z-200 flex flex-col gap-2">
      {toasts.map((t) => (
        <div key={t.id}
          className={`flex items-center gap-3 rounded-[10px] px-4 py-3 text-[13px] font-medium text-white shadow-lg
            ${t.type === 'success' ? 'bg-[#22c55e]' : t.type === 'error' ? 'bg-[#ef4444]' : 'bg-[#6366f1]'}`}>
          <span>{t.text}</span>
          <button type="button" onClick={() => onDismiss(t.id)} className="ml-2 opacity-70 hover:opacity-100">
            <svg width="12" height="12" viewBox="0 0 14 14" fill="none">
              <path d="M1 1L13 13M1 13L13 1" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
            </svg>
          </button>
        </div>
      ))}
    </div>
  )
}

/* ── Spinner ── */
function Spinner() {
  return (
    <div className="flex items-center justify-center py-16">
      <svg className="h-8 w-8 animate-spin text-[#ef62a4]" viewBox="0 0 24 24" fill="none">
        <circle cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="3" strokeDasharray="32" strokeDashoffset="12" />
      </svg>
    </div>
  )
}

/* ── Date filter helpers ── */
function getDateBoundary(filter: string): Date | null {
  const now = new Date()
  if (filter === 'Today') {
    const d = new Date(now); d.setHours(0, 0, 0, 0); return d
  }
  if (filter === 'This Week') {
    const d = new Date(now); d.setDate(d.getDate() - 7); return d
  }
  if (filter === 'This Month') {
    const d = new Date(now); d.setDate(d.getDate() - 30); return d
  }
  return null
}

export default function StoriesPage() {
  const navigate = useNavigate()
  const { stories, isLoading, error, refresh, deleteStory, archiveStory } = useStories()

  const [selectedPeriod, setSelectedPeriod] = useState('All Time')
  const [currentIndex, setCurrentIndex] = useState(0)
  const [toasts, setToasts] = useState<ToastMsg[]>([])
  const [deleteConfirmId, setDeleteConfirmId] = useState<string | null>(null)
  const [isDeleting, setIsDeleting] = useState(false)

  const addToast = useCallback((type: ToastType, text: string) => {
    const id = Date.now()
    setToasts((prev) => [...prev, { id, type, text }])
    setTimeout(() => setToasts((prev) => prev.filter((t) => t.id !== id)), 4000)
  }, [])
  const dismissToast = useCallback((id: number) => setToasts((prev) => prev.filter((t) => t.id !== id)), [])

  /* ── filtered stories ── */
  const filteredStories = useMemo(() => {
    const boundary = getDateBoundary(selectedPeriod)
    if (!boundary) return stories
    return stories.filter((s) => new Date(s.createdAt) >= boundary)
  }, [stories, selectedPeriod])

  const featuredStories = useMemo(() => filteredStories.filter((s) => s.featured), [filteredStories])
  const regularStories = useMemo(() => filteredStories, [filteredStories])

  /* carousel uses featured first, then all stories as fallback */
  const carouselStories: Story[] = featuredStories.length > 0 ? featuredStories : filteredStories.slice(0, 5)
  const total = carouselStories.length

  /* ── auto-slide ── */
  useEffect(() => {
    if (!total) return
    const id = setInterval(() => setCurrentIndex((prev) => (prev + 1) % total), AUTO_SLIDE_INTERVAL)
    return () => clearInterval(id)
  }, [total])

  useEffect(() => { setCurrentIndex(0) }, [filteredStories])

  const goNext = () => setCurrentIndex((p) => (p + 1) % total)
  const goPrev = () => setCurrentIndex((p) => (p - 1 + total) % total)

  /* ── available dates for secondary filter ── */
  // const availableDates = useMemo(() => {
  //   const seen = new Set<string>()
  //   return stories
  //     .map((s) => s.date)
  //     .filter((d) => { if (seen.has(d)) return false; seen.add(d); return true })
  // }, [stories])

  /* ── archive ── */
  const handleArchive = useCallback(async (story: Story) => {
    const newPublished = !story.published
    try {
      await archiveStory(story.id, newPublished)
      addToast('success', newPublished ? 'Story restored' : 'Story archived')
    } catch {
      addToast('error', 'Failed to update story')
    }
  }, [archiveStory, addToast])

  /* ── delete ── */
  const handleDeleteConfirm = useCallback(async () => {
    if (!deleteConfirmId) return
    setIsDeleting(true)
    try {
      await deleteStory(deleteConfirmId)
      addToast('success', 'Story deleted')
      setDeleteConfirmId(null)
    } catch {
      addToast('error', 'Failed to delete story')
    } finally {
      setIsDeleting(false)
    }
  }, [deleteConfirmId, deleteStory, addToast])

  const featuredStory = carouselStories[currentIndex]

  return (
    <div className="space-y-4">
      <Toast toasts={toasts} onDismiss={dismissToast} />

      {/* Header */}
      <div className="flex items-center justify-between">
        <h1 className="text-[20px] font-bold text-[#220814]">Stories & Updates</h1>
        <button
          type="button"
          onClick={() => navigate('/stories/create')}
          className="flex items-center gap-2 rounded-[8px] bg-linear-to-br from-[#ef62a4] to-[#fc298c] px-4 py-1.5 text-[12px] font-semibold text-white shadow-[0px_1px_4px_0px_rgba(0,0,0,0.1)] border border-[#8A7C82]"
        >
          <span>Create a post</span>
          <span className="mb-0.5 text-base leading-none">+</span>
        </button>
      </div>

      {/* Filters */}
      <div className="flex flex-wrap items-center gap-2">
        <select
          value={selectedPeriod}
          onChange={(e) => setSelectedPeriod(e.target.value)}
          className="h-9 rounded-[8px] border border-[#ebe7e9] bg-white px-3 text-[12px] text-[#220814] focus:border-[#ef62a4] focus:outline-none"
        >
          <option>All Time</option>
          <option>Today</option>
          <option>This Week</option>
          <option>This Month</option>
        </select>
        {/* {availableDates.length > 0 && (
          <select className="h-9 rounded-[8px] border border-[#ebe7e9] bg-white px-3 text-[12px] text-[#220814] focus:border-[#ef62a4] focus:outline-none">
            {availableDates.map((d) => <option key={d}>{d}</option>)}
          </select>
        )} */}
        <button type="button" onClick={refresh}
          className="ml-auto flex items-center gap-1.5 text-[11px] text-[#8a7c82] hover:text-[#ef62a4] transition-colors">
          <svg width="13" height="13" viewBox="0 0 24 24" fill="none">
            <path d="M1 4v6h6M23 20v-6h-6" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
            <path d="M20.49 9A9 9 0 0 0 5.64 5.64L1 10m22 4-4.64 4.36A9 9 0 0 1 3.51 15" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
          </svg>
          Refresh
        </button>
      </div>

      {/* Loading / Error */}
      {isLoading ? (
        <Spinner />
      ) : error ? (
        <div className="flex flex-col items-center gap-3 rounded-[16px] bg-white py-12 text-center">
          <p className="text-[13px] text-red-500">{error}</p>
          <button type="button" onClick={refresh}
            className="rounded-[8px] border border-[#8A7C82] px-4 py-1.5 text-[12px] text-[#220814]">
            Try again
          </button>
        </div>
      ) : filteredStories.length === 0 ? (
        <div className="flex min-h-[200px] flex-col items-center justify-center rounded-[16px] bg-white py-8">
          <p className="mb-2 text-[14px] font-semibold text-[#220814]">No stories yet</p>
          <p className="mb-4 text-[12px] text-[#8a7c82]">Create your first story to get started</p>
          <button type="button" onClick={() => navigate('/stories/create')}
            className="flex items-center gap-2 rounded-[8px] border border-[#8A7C82] bg-linear-to-br from-[#ef62a4] to-[#fc298c] px-4 py-2 text-[12px] font-semibold text-white">
            Create Your First Post
          </button>
        </div>
      ) : (
        <>
          {/* Featured Carousel */}
          {total > 0 && featuredStory && (
            <div className="flex gap-4">
              {/* Left – Carousel */}
              <div className="relative flex-2 overflow-hidden rounded-[8px] h-[200px] md:h-[300px] cursor-pointer"
                onClick={() => navigate(`/stories/${featuredStory.id}`)}>
                <img
                  src={featuredStory.coverImage ?? 'https://images.unsplash.com/photo-1576091160399-112ba8d25d1d?w=800'}
                  alt={featuredStory.title}
                  className="h-full w-full object-cover transition-all duration-700"
                />
                <div className="absolute inset-0 bg-linear-to-t from-black/70 via-black/30 to-transparent" />

                {/* Arrows */}
                {total > 1 && (
                  <>
                    <button type="button" onClick={(e) => { e.stopPropagation(); goPrev() }}
                      className="absolute left-4 top-1/2 flex h-8 w-8 md:h-10 md:w-10 -translate-y-1/2 items-center justify-center rounded-full bg-white/90 shadow-lg text-lg hover:bg-white">
                      ‹
                    </button>
                    <button type="button" onClick={(e) => { e.stopPropagation(); goNext() }}
                      className="absolute right-4 top-1/2 flex h-8 w-8 md:h-10 md:w-10 -translate-y-1/2 items-center justify-center rounded-full bg-white/90 shadow-lg text-lg hover:bg-white">
                      ›
                    </button>
                  </>
                )}

                <div className="absolute bottom-0 left-0 right-0 p-6">
                  <h2 className="mb-2 text-[11px] font-medium text-white md:text-[16px]">
                    {featuredStory.title}
                  </h2>
                  {total > 1 && (
                    <div className="flex items-center gap-1">
                      {carouselStories.map((_, idx) => (
                        <div key={idx} onClick={(e) => { e.stopPropagation(); setCurrentIndex(idx) }}
                          className={`h-2 rounded-full transition-all duration-300 cursor-pointer ${idx === currentIndex ? 'w-8 bg-[#EF62A4]' : 'w-2 bg-white'}`} />
                      ))}
                    </div>
                  )}
                </div>

                {/* Featured badge */}
                {featuredStory.featured && (
                  <span className="absolute left-3 top-3 rounded-full bg-[#EF62A4] px-2 py-0.5 text-[10px] font-semibold text-white">
                    Featured
                  </span>
                )}
              </div>

              {/* Right – First regular story */}
              {regularStories.slice(0, 1).map((story) => (
                <div key={story.id}
                  className="group hidden flex-1 cursor-pointer overflow-hidden rounded-[8px] border border-[#ebe7e9] bg-white transition-all hover:shadow-lg md:block"
                  onClick={() => navigate(`/stories/${story.id}`)}>
                  <div className="relative h-[180px] overflow-hidden">
                    <img src={story.coverImage ?? 'https://images.unsplash.com/photo-1576091160399-112ba8d25d1d?w=800'}
                      alt={story.title}
                      className="h-full w-full object-cover transition-transform group-hover:scale-105" />
                  </div>
                  <div className="p-4">
                    <h3 className="mb-2 line-clamp-2 text-[15px] font-semibold text-[#220814]">{story.title}</h3>
                    <p className="line-clamp-2 text-[12px] text-[#613d4e]">{story.excerpt}</p>
                  </div>
                </div>
              ))}
            </div>
          )}

          {/* Stories Grid */}
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
            {regularStories.map((story) => (
              <StoryCard
                key={story.id}
                story={story}
                onClick={() => navigate(`/stories/${story.id}`)}
                onArchive={() => handleArchive(story)}
                onDelete={() => setDeleteConfirmId(story.id)}
              />
            ))}
          </div>
        </>
      )}

      {/* Delete confirmation modal */}
      {deleteConfirmId && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-[2px]">
          <div className="w-[360px] rounded-[16px] bg-white p-6 shadow-2xl">
            <h3 className="mb-2 text-[16px] font-bold text-[#220814]">Delete Story?</h3>
            <p className="mb-6 text-[13px] text-[#613d4e]">
              This will permanently delete the story and its cover image from storage. This action cannot be undone.
            </p>
            <div className="flex gap-3">
              <button type="button"
                onClick={() => setDeleteConfirmId(null)}
                disabled={isDeleting}
                className="flex-1 rounded-[10px] border border-[#ebe7e9] py-2.5 text-[13px] font-medium text-[#220814] hover:bg-[#fff8fc] disabled:opacity-50">
                Cancel
              </button>
              <button type="button"
                onClick={handleDeleteConfirm}
                disabled={isDeleting}
                className="flex flex-1 items-center justify-center gap-2 rounded-[10px] bg-[#ef4444] py-2.5 text-[13px] font-semibold text-white hover:bg-[#dc2626] disabled:opacity-50">
                {isDeleting && (
                  <svg className="h-4 w-4 animate-spin" viewBox="0 0 24 24" fill="none">
                    <circle cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="3" strokeDasharray="32" strokeDashoffset="12" />
                  </svg>
                )}
                {isDeleting ? 'Deleting…' : 'Delete'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

/* ── Story Card ── */
function StoryCard({
  story,
  onClick,
  onArchive,
  onDelete,
}: {
  story: Story
  onClick: () => void
  onArchive: () => void
  onDelete: () => void
}) {
  const [menuOpen, setMenuOpen] = useState(false)

  return (
    <div
      className={`group relative cursor-pointer overflow-hidden rounded-[8px] border bg-white transition-all hover:shadow-lg
        ${story.published === false ? 'border-[#f3a0a0] opacity-70' : 'border-[#ebe7e9]'}`}
      onClick={onClick}
    >
      {/* Image */}
      <div className="relative h-[160px] overflow-hidden">
        <img
          src={story.coverImage ?? 'https://images.unsplash.com/photo-1576091160399-112ba8d25d1d?w=800'}
          alt={story.title}
          className="h-full w-full object-cover transition-transform group-hover:scale-105"
        />
        {/* Badges */}
        <div className="absolute left-2 top-2 flex flex-col gap-1">
          {story.featured && (
            <span className="rounded-full bg-[#EF62A4] px-2 py-0.5 text-[10px] font-semibold text-white">
              Featured
            </span>
          )}
          {story.published === false && (
            <span className="rounded-full bg-[#6b7280] px-2 py-0.5 text-[10px] font-semibold text-white">
              Archived
            </span>
          )}
        </div>
        {/* Three-dots menu */}
        <div className="absolute right-2 top-2">
          <button type="button"
            onClick={(e) => { e.stopPropagation(); setMenuOpen((v) => !v) }}
            className="flex h-8 w-8 items-center justify-center rounded-full bg-black/40 backdrop-blur-sm hover:bg-black/60">
            <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
              <circle cx="8" cy="3" r="1.5" fill="white" />
              <circle cx="8" cy="8" r="1.5" fill="white" />
              <circle cx="8" cy="13" r="1.5" fill="white" />
            </svg>
          </button>
          {menuOpen && (
            <>
              {/* backdrop to close */}
              <div className="fixed inset-0 z-10" onClick={(e) => { e.stopPropagation(); setMenuOpen(false) }} />
              <div className="absolute right-0 top-10 z-20 w-48 overflow-hidden rounded-[10px] border border-[#ebe7e9] bg-white shadow-xl">
                <button type="button"
                  onClick={(e) => { e.stopPropagation(); setMenuOpen(false); onArchive() }}
                  className="flex w-full items-center gap-2.5 px-4 py-2.5 text-[12px] text-[#220814] hover:bg-[#fff8fc]">
                  {story.published === false ? (
                    <>
                      <svg width="14" height="14" viewBox="0 0 24 24" fill="none">
                        <path d="M3 9l9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
                        <polyline points="9 22 9 12 15 12 15 22" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
                      </svg>
                      Restore Post
                    </>
                  ) : (
                    <>
                      <svg width="14" height="14" viewBox="0 0 24 24" fill="none">
                        <polyline points="21 8 21 21 3 21 3 8" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
                        <rect x="1" y="3" width="22" height="5" rx="1" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
                        <line x1="10" y1="12" x2="14" y2="12" stroke="currentColor" strokeWidth="2" strokeLinecap="round"/>
                      </svg>
                      Archive Post
                    </>
                  )}
                </button>
                <div className="mx-3 border-t border-[#ebe7e9]" />
                <button type="button"
                  onClick={(e) => { e.stopPropagation(); setMenuOpen(false); onDelete() }}
                  className="flex w-full items-center gap-2.5 px-4 py-2.5 text-[12px] font-medium text-[#ef4444] hover:bg-[#fff5f5]">
                  <svg width="14" height="14" viewBox="0 0 24 24" fill="none">
                    <polyline points="3 6 5 6 21 6" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
                    <path d="M19 6l-1 14H6L5 6" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
                    <path d="M10 11v6M14 11v6" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
                    <path d="M9 6V4h6v2" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
                  </svg>
                  Delete Post
                </button>
              </div>
            </>
          )}
        </div>
      </div>

      {/* Content */}
      <div className="p-4">
        <h3 className="mb-2 line-clamp-2 text-[15px] font-semibold leading-snug text-[#220814]">{story.title}</h3>
        <p className="mb-3 line-clamp-2 text-[12px] leading-relaxed text-[#613d4e]">{story.excerpt}</p>
        <div className="flex items-center justify-between border-t border-[#ebe7e9] pt-2">
          <p className="text-[11px] text-[#8a7c82]">{story.date}</p>
          <p className="text-[11px] text-[#8a7c82]">{story.author.timeAgo}</p>
        </div>
      </div>
    </div>
  )
}
