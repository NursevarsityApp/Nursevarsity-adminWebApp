import { useState } from 'react'
import { useLounge } from '../../context/LoungeContext'

interface CreatePostModalProps {
  isOpen: boolean
  onClose: () => void
  onSuccess?: (msg: string) => void
  onError?: (msg: string) => void
}

export default function CreatePostModal({ isOpen, onClose, onSuccess, onError }: CreatePostModalProps) {
  const { createPost } = useLounge()
  const [content, setContent] = useState('')
  const [isSaving, setIsSaving] = useState(false)

  const handleSubmit = async () => {
    if (!content.trim() || isSaving) return
    setIsSaving(true)
    try {
      await createPost({ content })
      onSuccess?.('Post published successfully!')
      setContent('')
      onClose()
    } catch (err) {
      onError?.((err as Error).message ?? 'Failed to publish post')
    } finally {
      setIsSaving(false)
    }
  }

  const handleClose = () => {
    if (isSaving) return
    setContent('')
    onClose()
  }

  if (!isOpen) return null

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#23191f]/40 p-4">
      <div className="relative w-full max-w-md rounded-[12px] bg-white shadow-[0px_8px_40px_rgba(0,0,0,0.18)]">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-[#ebe7e9] px-5 py-4">
          <div>
            <h3 className="text-[16px] font-semibold text-[#220814]">Create Post</h3>
            <p className="text-[11px] text-[#8a7c82]">Share a message with your lounge members</p>
          </div>
          <button
            type="button"
            onClick={handleClose}
            disabled={isSaving}
            className="flex h-6 w-6 items-center justify-center text-[#8a7c82] hover:text-[#220814] disabled:opacity-40"
          >
            <svg width="14" height="14" viewBox="0 0 14 14" fill="none">
              <path d="M1 1L13 13M1 13L13 1" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
            </svg>
          </button>
        </div>

        {/* Content */}
        <div className="p-5">
          <label htmlFor="post-content" className="mb-2 block text-[13px] font-semibold text-[#220814]">
            Post Content
          </label>
          <textarea
            id="post-content"
            value={content}
            onChange={(e) => setContent(e.target.value)}
            placeholder="Write your post content here..."
            rows={8}
            disabled={isSaving}
            className="w-full rounded-[8px] border border-[#ef62a4] bg-white px-3 py-2 text-[13px] text-[#220814] placeholder:text-[#c5c0db] focus:outline-none disabled:opacity-60"
          />
        </div>

        {/* Footer */}
        <div className="flex items-center justify-start gap-2 border-t border-[#ebe7e9] px-5 py-4">
          <button
            type="button"
            onClick={handleClose}
            disabled={isSaving}
            className="rounded-[8px] border border-[#8A7C82] bg-white px-4 py-1.5 text-[12px] font-medium text-[#220814] disabled:opacity-50"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={handleSubmit}
            disabled={!content.trim() || isSaving}
            className="flex items-center gap-2 rounded-[8px] bg-linear-to-br from-[#ef62a4] to-[#fc298c] px-4 py-1.5 text-[12px] font-medium text-white border border-[#8A7C82] disabled:opacity-60"
          >
            {isSaving && (
              <svg className="h-3.5 w-3.5 animate-spin" viewBox="0 0 24 24" fill="none">
                <circle cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="3" strokeDasharray="32" strokeDashoffset="12" />
              </svg>
            )}
            {isSaving ? 'Publishing…' : 'Publish Post'}
          </button>
        </div>
      </div>
    </div>
  )
}
