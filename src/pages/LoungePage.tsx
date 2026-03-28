import { useState, useCallback } from 'react'
import { useLounge } from '../context/LoungeContext'
import CreatePostModal from '../components/lounge/CreatePostModal'
import CreatePollModal from '../components/lounge/CreatePollModal'
import EditPostModal from '../components/lounge/EditPostModal'
import EditPollModal from '../components/lounge/EditPollModal'
import type { LoungePost, LoungePoll } from '../types/lounge'
import noPosts from '../assets/icons/noPosts.svg'
import noPolls from '../assets/icons/noPolls.svg'

/* ── Toast ── */
type ToastType = 'success' | 'error' | 'info'
interface ToastMsg { id: number; type: ToastType; text: string }

function Toast({ toasts, onDismiss }: { toasts: ToastMsg[]; onDismiss: (id: number) => void }) {
  return (
    <div className="fixed bottom-6 right-6 z-200 flex flex-col gap-2">
      {toasts.map((t) => (
        <div
          key={t.id}
          className={`flex items-center gap-3 rounded-[10px] px-4 py-3 text-[13px] font-medium text-white shadow-lg
            ${t.type === 'success' ? 'bg-[#22c55e]' : t.type === 'error' ? 'bg-[#ef4444]' : 'bg-[#6366f1]'}`}
        >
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

/* ── Delete-confirm modal ── */
interface DeleteConfirmProps {
  isOpen: boolean
  type: 'post' | 'poll'
  isDeleting: boolean
  onClose: () => void
  onConfirm: () => void
}
function DeleteConfirm({ isOpen, type, isDeleting, onClose, onConfirm }: DeleteConfirmProps) {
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
            <span className="text-[14px] font-semibold">Delete this {type === 'post' ? 'Post' : 'Poll'}?</span>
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
            Yes
          </button>
          <button type="button" onClick={onClose} disabled={isDeleting}
            className="flex-1 rounded-[8px] bg-white py-1.5 text-[12px] font-medium text-[#220814] border border-[#8A7C82] disabled:opacity-50">
            No
          </button>
        </div>
      </div>
    </div>
  )
}

/* ── Spinner ── */
function Spinner() {
  return (
    <div className="flex items-center justify-center py-12">
      <svg className="h-8 w-8 animate-spin text-[#ef62a4]" viewBox="0 0 24 24" fill="none">
        <circle cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="3" strokeDasharray="32" strokeDashoffset="12" />
      </svg>
    </div>
  )
}

/* ── Reactions display helper ── */
const EMOJI_LABEL: Record<string, string> = {
  '❤️': '❤️', '👍': '👍', '😀': '😀', '😢': '😢', '🔥': '🔥',
  heart: '❤️', thumbsUp: '👍', fire: '🔥', clap: '👏', celebrate: '🎉',
}

function formatCount(n: number): string {
  if (n >= 1_000_000) return `${(n / 1_000_000).toFixed(1)}M`
  if (n >= 1_000) return `${(n / 1_000).toFixed(1)}k`
  return String(n)
}

/* ─────────────────────── Main Page ─────────────────────── */
export default function LoungePage() {
  const {
    posts, polls,
    isLoadingPosts, isLoadingPolls,
    postsError, pollsError,
    hasMorePosts, loadMorePosts,
    refreshPosts, refreshPolls,
    deletePost, deletePoll,
  } = useLounge()

  const [activeTab, setActiveTab] = useState<'posts' | 'polls'>('posts')
  const [showCreatePostModal, setShowCreatePostModal] = useState(false)
  const [showCreatePollModal, setShowCreatePollModal] = useState(false)
  const [editingPost, setEditingPost] = useState<LoungePost | null>(null)
  const [editingPoll, setEditingPoll] = useState<LoungePoll | null>(null)
  const [deletingItem, setDeletingItem] = useState<{ id: string; type: 'post' | 'poll' } | null>(null)
  const [isDeleting, setIsDeleting] = useState(false)
  const [isLoadingMore, setIsLoadingMore] = useState(false)

  /* ── toasts ── */
  const [toasts, setToasts] = useState<ToastMsg[]>([])
  const addToast = useCallback((type: ToastType, text: string) => {
    const id = Date.now()
    setToasts((prev) => [...prev, { id, type, text }])
    setTimeout(() => setToasts((prev) => prev.filter((t) => t.id !== id)), 4000)
  }, [])
  const dismissToast = useCallback((id: number) => setToasts((prev) => prev.filter((t) => t.id !== id)), [])

  /* ── delete confirm ── */
  const handleDeleteConfirm = async () => {
    if (!deletingItem || isDeleting) return
    setIsDeleting(true)
    try {
      if (deletingItem.type === 'post') {
        await deletePost(deletingItem.id)
        addToast('success', 'Post deleted successfully')
      } else {
        await deletePoll(deletingItem.id)
        addToast('success', 'Poll deleted successfully')
      }
      setDeletingItem(null)
    } catch (err) {
      addToast('error', (err as Error).message ?? 'Failed to delete')
    } finally {
      setIsDeleting(false)
    }
  }

  /* ── load more ── */
  const handleLoadMore = async () => {
    setIsLoadingMore(true)
    try {
      await loadMorePosts()
    } catch (err) {
      addToast('error', (err as Error).message ?? 'Failed to load more')
    } finally {
      setIsLoadingMore(false)
    }
  }

  return (
    <div className="space-y-4">
      <Toast toasts={toasts} onDismiss={dismissToast} />

      {/* Header */}
      <div className="flex items-center justify-between">
        <h1 className="text-[20px] font-bold text-[#220814]">Lounge</h1>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setShowCreatePostModal(true)}
            className="flex items-center gap-2 rounded-[8px] bg-linear-to-br from-[#ef62a4] to-[#fc298c] border border-[#8A7C82] px-4 py-1.5 text-[12px] font-semibold text-white shadow-[0px_1px_4px_0px_rgba(0,0,0,0.1)]"
          >
            <span>Create Post</span>
            <span className="mb-0.5 text-base leading-none">+</span>
          </button>
          <button
            type="button"
            onClick={() => setShowCreatePollModal(true)}
            className="flex items-center gap-2 rounded-[8px] border border-[#8A7C82] bg-white px-4 py-1.5 text-[12px] font-semibold text-[#220814]"
          >
            <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 16 16" fill="none">
              <path d="M9.99935 1.33301H3.99935C3.64573 1.33301 3.30659 1.47348 3.05654 1.72353C2.80649 1.97358 2.66602 2.31272 2.66602 2.66634V13.333C2.66602 13.6866 2.80649 14.0258 3.05654 14.2758C3.30659 14.5259 3.64573 14.6663 3.99935 14.6663H11.9993C12.353 14.6663 12.6921 14.5259 12.9422 14.2758C13.1922 14.0258 13.3327 13.6866 13.3327 13.333V4.66634L9.99935 1.33301Z" stroke="#0A0A0A" strokeWidth="1.33333" strokeLinecap="round" strokeLinejoin="round"/>
              <path d="M9.33398 1.33301V3.99967C9.33398 4.3533 9.47446 4.69244 9.72451 4.94248C9.97456 5.19253 10.3137 5.33301 10.6673 5.33301H13.334" stroke="#0A0A0A" strokeWidth="1.33333" strokeLinecap="round" strokeLinejoin="round"/>
              <path d="M6.66732 6H5.33398" stroke="#0A0A0A" strokeWidth="1.33333" strokeLinecap="round" strokeLinejoin="round"/>
              <path d="M10.6673 8.66699H5.33398" stroke="#0A0A0A" strokeWidth="1.33333" strokeLinecap="round" strokeLinejoin="round"/>
              <path d="M10.6673 11.333H5.33398" stroke="#0A0A0A" strokeWidth="1.33333" strokeLinecap="round" strokeLinejoin="round"/>
            </svg>
            Create Poll
          </button>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex items-center gap-4 border-b border-[#ebe7e9]">
        {(['posts', 'polls'] as const).map((tab) => (
          <button
            key={tab}
            type="button"
            onClick={() => setActiveTab(tab)}
            className={`relative pb-3 text-[12px] font-medium transition-colors ${
              activeTab === tab
                ? 'text-[#613D4E] after:absolute after:bottom-0 after:left-0 after:right-0 after:h-[2px] after:bg-[#ef62a4]'
                : 'text-[#A9A9A9]'
            }`}
          >
            {tab === 'posts' ? 'Post Reactions' : 'Active Polls'}
          </button>
        ))}
      </div>

      {/* Content */}
      <div>
        <div className="mb-4 flex items-center justify-between">
          <h2 className="text-[18px] font-semibold text-[#4E313E]">
            {activeTab === 'posts' ? 'All Posts' : 'Active Polls'}
          </h2>
          <button
            type="button"
            onClick={() => activeTab === 'posts' ? refreshPosts() : refreshPolls()}
            className="flex items-center gap-1.5 text-[11px] text-[#8a7c82] hover:text-[#ef62a4] transition-colors"
          >
            <svg width="13" height="13" viewBox="0 0 24 24" fill="none">
              <path d="M1 4v6h6M23 20v-6h-6" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
              <path d="M20.49 9A9 9 0 0 0 5.64 5.64L1 10m22 4-4.64 4.36A9 9 0 0 1 3.51 15" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
            </svg>
            Refresh
          </button>
        </div>

        {/* ── Posts tab ── */}
        {activeTab === 'posts' && (
          <>
            {isLoadingPosts ? (
              <Spinner />
            ) : postsError ? (
              <div className="flex flex-col items-center gap-3 rounded-[16px] bg-white py-10 text-center">
                <p className="text-[13px] text-red-500">{postsError}</p>
                <button type="button" onClick={refreshPosts}
                  className="rounded-[8px] border border-[#8A7C82] px-4 py-1.5 text-[12px] text-[#220814]">
                  Try again
                </button>
              </div>
            ) : posts.length === 0 ? (
              <div className="flex min-h-[200px] flex-col items-center justify-center rounded-[16px] bg-white py-5">
                <div className="mb-4 flex h-20 w-20 items-center justify-center rounded-full bg-[#fff8fc]">
                  <img src={noPosts} alt="No posts" className="h-full w-full object-contain" />
                </div>
                <h3 className="mb-2 text-[14px] font-semibold text-[#220814]">No posts yet</h3>
                <p className="mb-4 max-w-[300px] text-center text-[12px] text-[#8a7c82]">
                  Get started by creating your first lounge post to engage with your members
                </p>
                <button type="button" onClick={() => setShowCreatePostModal(true)}
                  className="flex items-center gap-2 rounded-[8px] border border-[#8A7C82] bg-linear-to-br from-[#ef62a4] to-[#fc298c] px-4 py-2 text-[12px] font-semibold text-white">
                  <span>Create Your First Post</span>
                  <span className="mb-0.5 text-sm leading-none">+</span>
                </button>
              </div>
            ) : (
              <div className="space-y-4">
                {posts.map((post) => (
                  <PostCard
                    key={post.id}
                    post={post}
                    onEdit={() => setEditingPost(post)}
                    onDelete={() => setDeletingItem({ id: post.id, type: 'post' })}
                  />
                ))}

                {hasMorePosts && (
                  <div className="flex justify-center py-2">
                    <button
                      type="button"
                      onClick={handleLoadMore}
                      disabled={isLoadingMore}
                      className="flex items-center gap-2 rounded-[8px] border border-[#ebe7e9] bg-white px-6 py-2 text-[12px] font-medium text-[#613d4e] hover:bg-[#fff8fc] disabled:opacity-60"
                    >
                      {isLoadingMore && (
                        <svg className="h-3.5 w-3.5 animate-spin" viewBox="0 0 24 24" fill="none">
                          <circle cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="3" strokeDasharray="32" strokeDashoffset="12" />
                        </svg>
                      )}
                      {isLoadingMore ? 'Loading…' : 'Load More'}
                    </button>
                  </div>
                )}
              </div>
            )}
          </>
        )}

        {/* ── Polls tab ── */}
        {activeTab === 'polls' && (
          <>
            {isLoadingPolls ? (
              <Spinner />
            ) : pollsError ? (
              <div className="flex flex-col items-center gap-3 rounded-[16px] bg-white py-10 text-center">
                <p className="text-[13px] text-red-500">{pollsError}</p>
                <button type="button" onClick={refreshPolls}
                  className="rounded-[8px] border border-[#8A7C82] px-4 py-1.5 text-[12px] text-[#220814]">
                  Try again
                </button>
              </div>
            ) : polls.length === 0 ? (
              <div className="flex min-h-[200px] flex-col items-center justify-center rounded-[16px] bg-white py-5">
                <div className="mb-4 flex h-20 w-20 items-center justify-center rounded-full bg-[#fff8fc]">
                  <img src={noPolls} alt="No polls" className="h-full w-full object-contain" />
                </div>
                <h3 className="mb-2 text-[14px] font-semibold text-[#4E313E]">No active polls</h3>
                <p className="mb-4 max-w-[310px] text-center text-[12px] text-[#818181]">
                  Create your first poll to gather feedback and insights from your lounge members
                </p>
                <button type="button" onClick={() => setShowCreatePollModal(true)}
                  className="flex items-center gap-2 rounded-[8px] border border-[#8A7C82] bg-linear-to-br from-[#ef62a4] to-[#fc298c] px-4 py-2 text-[12px] font-semibold text-white">
                  <span>Create Your First Poll</span>
                  <span className="mb-0.5 text-sm leading-none">+</span>
                </button>
              </div>
            ) : (
              <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                {polls.map((poll) => (
                  <PollCard
                    key={poll.id}
                    poll={poll}
                    onView={() => setEditingPoll(poll)}
                    onDelete={() => setDeletingItem({ id: poll.id, type: 'poll' })}
                  />
                ))}
              </div>
            )}
          </>
        )}
      </div>

      {/* Modals */}
      <CreatePostModal
        isOpen={showCreatePostModal}
        onClose={() => setShowCreatePostModal(false)}
        onSuccess={(msg) => addToast('success', msg)}
        onError={(msg) => addToast('error', msg)}
      />
      <CreatePollModal
        isOpen={showCreatePollModal}
        onClose={() => setShowCreatePollModal(false)}
        onSuccess={(msg) => addToast('success', msg)}
        onError={(msg) => addToast('error', msg)}
      />
      <EditPostModal
        isOpen={!!editingPost}
        onClose={() => setEditingPost(null)}
        post={editingPost}
        onSuccess={(msg) => addToast('success', msg)}
        onError={(msg) => addToast('error', msg)}
      />
      <EditPollModal
        isOpen={!!editingPoll}
        onClose={() => setEditingPoll(null)}
        poll={editingPoll}
        onSuccess={(msg) => addToast('info', msg)}
        onError={(msg) => addToast('error', msg)}
      />
      <DeleteConfirm
        isOpen={!!deletingItem}
        type={deletingItem?.type ?? 'post'}
        isDeleting={isDeleting}
        onClose={() => setDeletingItem(null)}
        onConfirm={handleDeleteConfirm}
      />
    </div>
  )
}

/* ─────────────────────── Post Card ─────────────────────── */
function PostCard({ post, onEdit, onDelete }: { post: LoungePost; onEdit: () => void; onDelete: () => void }) {
  const reactions = Object.entries(post.reactions ?? {}).filter(([, v]) => v > 0)

  const avatarFallback = `https://ui-avatars.com/api/?name=${encodeURIComponent(post.createdBy ?? 'Admin')}&background=ef62a4&color=fff&size=80`

  return (
    <div className="rounded-[12px] border border-[#ebe7e9] bg-white p-6">
      {/* Author row */}
      <div className="mb-4 flex items-start justify-between">
        <div className="flex items-center gap-3">
          <img
            src={post.adminProfileImg ?? avatarFallback}
            alt={post.createdBy}
            className="h-10 w-10 rounded-full object-cover"
            onError={(e) => { (e.currentTarget as HTMLImageElement).src = avatarFallback }}
          />
          <div>
            <p className="text-[14px] font-semibold text-[#220814]">{post.createdBy}</p>
            <p className="text-[12px] text-[#8a7c82]">{post.timestamp}</p>
          </div>
        </div>
        <div className="flex gap-2">
          <button type="button" onClick={onEdit} title="Edit post">
            <svg xmlns="http://www.w3.org/2000/svg" width="22" height="22" viewBox="0 0 22 22" fill="none">
              <path d="M10.084 3.66622H3.66732C3.18109 3.66622 2.71477 3.85938 2.37096 4.20319C2.02714 4.54701 1.83398 5.01333 1.83398 5.49956V18.3329C1.83398 18.8191 2.02714 19.2854 2.37096 19.6293C2.71477 19.9731 3.18109 20.1662 3.66732 20.1662H16.5007C16.9869 20.1662 17.4532 19.9731 17.797 19.6293C18.1408 19.2854 18.334 18.8191 18.334 18.3329V11.9162M16.959 2.29122C17.3237 1.92655 17.8183 1.72168 18.334 1.72168C18.8497 1.72168 19.3443 1.92655 19.709 2.29122C20.0737 2.6559 20.2785 3.1505 20.2785 3.66622C20.2785 4.18195 20.0737 4.67655 19.709 5.04122L11.0007 13.7496L7.33398 14.6662L8.25065 10.9996L16.959 2.29122Z" stroke="#999999" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
            </svg>
          </button>
          <button type="button" onClick={onDelete} title="Delete post">
            <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none">
              <path d="M9 3H15M3 6H21M19 6L18.2987 16.5193C18.1935 18.0975 18.1409 18.8867 17.8 19.485C17.4999 20.0118 17.0472 20.4353 16.5017 20.6997C15.882 21 15.0911 21 13.5093 21H10.4907C8.90891 21 8.11803 21 7.49834 20.6997C6.95276 20.4353 6.50009 20.0118 6.19998 19.485C5.85911 18.8867 5.8065 18.0975 5.70129 16.5193L5 6" stroke="#999999" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
            </svg>
          </button>
        </div>
      </div>

      {/* Content */}
      <p className="mb-4 ml-[52px] whitespace-pre-wrap text-[12px] leading-relaxed text-[#220814]">{post.content}</p>

      {/* Media */}
      {post.mediaUrl && (
        <img src={post.mediaUrl} alt="Post media" className="mb-4 ml-[52px] max-h-60 w-auto rounded-[8px] object-cover" />
      )}

      {/* Reactions */}
      <div className="ml-[52px] flex items-center justify-between rounded-[12px] border border-[#ebe7e9] px-4 py-3 overflow-x-auto scrollbar-hide">
        {reactions.length > 0 ? (
          <div className="flex items-center gap-4 text-[11px]">
            {reactions.map(([emoji, count]) => (
              <div key={emoji} className="flex items-center gap-1 shrink-0">
                <span>{EMOJI_LABEL[emoji] ?? emoji}</span>
                <span className="text-[10px] text-[#8a7c82]">{formatCount(count)}</span>
              </div>
            ))}
          </div>
        ) : (
          <span className="text-[11px] text-[#C7C7CC]">No reactions yet</span>
        )}
        <span className="ml-4 shrink-0 text-[11px] font-medium text-[#613d4e]">
          {post.totalReactions > 0 ? `${formatCount(post.totalReactions)} total` : ''}
        </span>
      </div>

      {/* Views */}
      <div className="ml-[52px] mt-2 flex items-center gap-1 text-[12px] text-[#8a7c82]">
        <svg width="14" height="14" viewBox="0 0 14 14" fill="none">
          <path d="M0.583252 7C0.583252 7 2.91659 2.33333 6.99992 2.33333C11.0833 2.33333 13.4166 7 13.4166 7C13.4166 7 11.0833 11.6667 6.99992 11.6667C2.91659 11.6667 0.583252 7 0.583252 7Z"
            stroke="currentColor" strokeWidth="1.2" strokeLinecap="round" strokeLinejoin="round"/>
          <path d="M7 8.75C7.9665 8.75 8.75 7.9665 8.75 7C8.75 6.0335 7.9665 5.25 7 5.25C6.0335 5.25 5.25 6.0335 5.25 7C5.25 7.9665 6.0335 8.75 7 8.75Z"
            stroke="currentColor" strokeWidth="1.2" strokeLinecap="round" strokeLinejoin="round"/>
        </svg>
        {formatCount(post.views)} seen
      </div>
    </div>
  )
}

/* ─────────────────────── Poll Card ─────────────────────── */
function PollCard({ poll, onView, onDelete }: { poll: LoungePoll; onView: () => void; onDelete: () => void }) {
  return (
    <div className="rounded-[12px] bg-[#FAFAFA] p-5">
      <div className="mb-4 flex items-start justify-between">
        <div className="flex-1 min-w-0 pr-2">
          <h3 className="text-[13px] font-semibold text-[#220814] leading-snug">{poll.question}</h3>
          <p className="mt-1 text-[11px] text-[#613d4e]">{poll.totalVotes} votes · expires {formatExpiry(poll.expiresAt)}</p>
        </div>
        <div className="flex shrink-0 gap-1">
          <button type="button" onClick={onView} title="View poll details">
            <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 22 22" fill="none">
              <path d="M10.084 3.66622H3.66732C3.18109 3.66622 2.71477 3.85938 2.37096 4.20319C2.02714 4.54701 1.83398 5.01333 1.83398 5.49956V18.3329C1.83398 18.8191 2.02714 19.2854 2.37096 19.6293C2.71477 19.9731 3.18109 20.1662 3.66732 20.1662H16.5007C16.9869 20.1662 17.4532 19.9731 17.797 19.6293C18.1408 19.2854 18.334 18.8191 18.334 18.3329V11.9162M16.959 2.29122C17.3237 1.92655 17.8183 1.72168 18.334 1.72168C18.8497 1.72168 19.3443 1.92655 19.709 2.29122C20.0737 2.6559 20.2785 3.1505 20.2785 3.66622C20.2785 4.18195 20.0737 4.67655 19.709 5.04122L11.0007 13.7496L7.33398 14.6662L8.25065 10.9996L16.959 2.29122Z" stroke="#999999" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
            </svg>
          </button>
          <button type="button" onClick={onDelete} title="Delete poll">
            <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none">
              <path d="M9 3H15M3 6H21M19 6L18.2987 16.5193C18.1935 18.0975 18.1409 18.8867 17.8 19.485C17.4999 20.0118 17.0472 20.4353 16.5017 20.6997C15.882 21 15.0911 21 13.5093 21H10.4907C8.90891 21 8.11803 21 7.49834 20.6997C6.95276 20.4353 6.50009 20.0118 6.19998 19.485C5.85911 18.8867 5.8065 18.0975 5.70129 16.5193L5 6" stroke="#999999" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
            </svg>
          </button>
        </div>
      </div>

      <div className="space-y-2">
        {poll.options.map((opt) => (
          <div key={opt.id} className="relative rounded-full border border-[#C6C6C8]">
            <div className="h-8 overflow-hidden rounded-full bg-[#fafafa]">
              <div
                className="h-full rounded-tl-full rounded-bl-full bg-[#FDE4F0] transition-all duration-500"
                style={{ width: `${opt.percentage}%` }}
              />
            </div>
            <div className="absolute inset-0 flex items-center justify-between px-3 text-[10px] font-medium text-[#220814]">
              <span className="truncate">{opt.text}</span>
              <span className="ml-2 shrink-0">{opt.percentage}%</span>
            </div>
          </div>
        ))}
      </div>

      <p className="mt-4 text-center text-[11px] text-[#C7C7CC]">{poll.totalVotes} total votes</p>
    </div>
  )
}

function formatExpiry(iso: string): string {
  if (!iso || typeof iso !== 'string') return 'soon'
  try {
    const d = new Date(iso)
    if (isNaN(d.getTime())) return 'soon'
    const diff = d.getTime() - Date.now()
    if (diff <= 0) return 'expired'
    const days = Math.floor(diff / 86_400_000)
    if (days > 0) return `in ${days}d`
    const hours = Math.floor(diff / 3_600_000)
    return `in ${hours}h`
  } catch {
    return 'soon'
  }
}
