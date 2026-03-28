import { useState, useEffect } from 'react'
import type { LoungePoll } from '../../types/lounge'
import { useLounge } from '../../context/LoungeContext'

interface EditPollModalProps {
  isOpen: boolean
  onClose: () => void
  poll: LoungePoll | null
  onSuccess?: (msg: string) => void
  onError?: (msg: string) => void
}

export default function EditPollModal({ isOpen, onClose, poll, onSuccess, onError }: EditPollModalProps) {
  const { updatePoll } = useLounge()

  const [question, setQuestion] = useState('')
  const [isActive, setIsActive] = useState(true)
  const [isSaving, setIsSaving] = useState(false)

  // Sync state when poll changes
  useEffect(() => {
    if (poll) {
      setQuestion(poll.question)
      setIsActive(poll.isActive)
    }
  }, [poll])

  const handleClose = () => {
    if (isSaving) return
    onClose()
  }

  const handleSave = async () => {
    if (!poll || !question.trim() || isSaving) return
    setIsSaving(true)
    try {
      await updatePoll(poll.id, {
        question: question.trim(),
        isActive,
      })
      onSuccess?.('Poll updated successfully.')
      onClose()
    } catch (err) {
      onError?.((err as Error).message ?? 'Failed to update poll')
    } finally {
      setIsSaving(false)
    }
  }

  if (!isOpen || !poll) return null

  const maxPct = Math.max(...poll.options.map((o) => o.percentage), 1)

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#23191f]/40 p-4">
      <div className="relative w-full max-w-xl rounded-[12px] bg-white shadow-[0px_8px_40px_rgba(0,0,0,0.18)]">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-[#ebe7e9] px-5 py-4">
          <div>
            <h3 className="text-[16px] font-semibold text-[#220814]">Edit Poll</h3>
            <p className="text-[11px] text-[#8a7c82]">Update the question or active status · Options are read-only once votes are cast</p>
          </div>
          <button type="button" onClick={handleClose} disabled={isSaving}
            className="flex h-6 w-6 items-center justify-center text-[#8a7c82] hover:text-[#220814] disabled:opacity-40">
            <svg width="14" height="14" viewBox="0 0 14 14" fill="none">
              <path d="M1 1L13 13M1 13L13 1" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
            </svg>
          </button>
        </div>

        {/* Body */}
        <div className="max-h-[calc(100vh-220px)] overflow-y-auto p-5 space-y-5">

          {/* Question (editable) */}
          <div>
            <label className="mb-1.5 block text-[12px] font-semibold text-[#220814]">
              Poll Question <span className="text-red-500">*</span>
            </label>
            <textarea
              value={question}
              onChange={(e) => setQuestion(e.target.value)}
              rows={3}
              placeholder="Enter poll question…"
              className="w-full resize-none rounded-[8px] border border-[#ebe7e9] bg-white px-3 py-2.5 text-[12px] text-[#220814] placeholder:text-[#c5c0db] focus:border-[#ef62a4] focus:outline-none"
            />
          </div>

          {/* Active toggle */}
          <div className="flex items-center justify-between rounded-[8px] border border-[#ebe7e9] bg-[#fafafa] px-4 py-3">
            <div>
              <p className="text-[12px] font-semibold text-[#220814]">Poll Status</p>
              <p className="text-[11px] text-[#8a7c82]">{isActive ? 'Active — users can vote' : 'Closed — voting disabled'}</p>
            </div>
            <button
              type="button"
              onClick={() => setIsActive(!isActive)}
              className={`relative h-6 w-11 rounded-full transition-colors ${isActive ? 'bg-[#ef62a4]' : 'bg-[#d1d5db]'
                }`}
            >
              <span
                className={`absolute top-1 left-1 h-4 w-4 rounded-full bg-white shadow transition-transform ${isActive ? 'translate-x-5' : 'translate-x-0'
                  }`}
              />
            </button>
          </div>

          {/* Options – read-only with vote bars */}
          <div>
            <div className="mb-1.5 flex items-center justify-between">
              <label className="text-[12px] font-semibold text-[#220814]">Options & Votes</label>
              <span className="text-[11px] text-[#8a7c82]">{poll.totalVotes} total votes</span>
            </div>
            <div className="space-y-2">
              {poll.options.map((opt) => (
                <div key={opt.id} className="relative overflow-hidden rounded-full border border-[#e5e0e3]">
                  {/* Vote bar */}
                  <div
                    className="absolute inset-y-0 left-0 rounded-full bg-[#FDE4F0] transition-all"
                    style={{ width: `${(opt.percentage / maxPct) * 100}%` }}
                  />
                  <div className="relative flex h-9 items-center justify-between px-3 text-[11px]">
                    <span className="font-medium text-[#220814] truncate">{opt.text}</span>
                    <span className="ml-2 shrink-0 text-[#613d4e]">
                      {opt.votes} vote{opt.votes !== 1 ? 's' : ''} · {opt.percentage}%
                    </span>
                  </div>
                </div>
              ))}
            </div>
            <p className="mt-2 text-[10px] text-[#C7C7CC]">Poll options cannot be changed once votes have been recorded.</p>
          </div>

          {/* Expiry info */}
          {poll.expiresAt && (
            <div className="rounded-[8px] border border-[#ebe7e9] bg-[#fafafa] px-4 py-2.5">
              <p className="text-[11px] text-[#8a7c82]">
                Expires: <span className="font-medium text-[#220814]">
                  {new Date(poll.expiresAt).toLocaleString('en-US', { dateStyle: 'medium', timeStyle: 'short' })}
                </span>
              </p>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="flex justify-end gap-3 border-t border-[#ebe7e9] px-5 py-4">
          <button type="button" onClick={handleClose} disabled={isSaving}
            className="rounded-[8px] border border-[#8A7C82] bg-white px-5 py-1.5 text-[12px] font-medium text-[#220814] disabled:opacity-50">
            Cancel
          </button>
          <button type="button" onClick={handleSave}
            disabled={!question.trim() || isSaving}
            className="flex items-center gap-2 rounded-[8px] bg-linear-to-br from-[#ef62a4] to-[#fc298c] px-5 py-1.5 text-[12px] font-medium text-white border border-[#8A7C82] disabled:opacity-60">
            {isSaving && (
              <svg className="h-3.5 w-3.5 animate-spin" viewBox="0 0 24 24" fill="none">
                <circle cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="3" strokeDasharray="32" strokeDashoffset="12" />
              </svg>
            )}
            {isSaving ? 'Saving…' : 'Save Changes'}
          </button>
        </div>
      </div>
    </div>
  )
}
