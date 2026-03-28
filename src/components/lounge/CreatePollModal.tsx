import { useState } from 'react'
import { useLounge } from '../../context/LoungeContext'

interface CreatePollModalProps {
  isOpen: boolean
  onClose: () => void
  onSuccess?: (msg: string) => void
  onError?: (msg: string) => void
}

export default function CreatePollModal({ isOpen, onClose, onSuccess, onError }: CreatePollModalProps) {
  const { createPoll } = useLounge()
  const [question, setQuestion] = useState('')
  const [options, setOptions] = useState(['', '', '', ''])
  const [isSaving, setIsSaving] = useState(false)

  const handleSubmit = async () => {
    const filled = options.filter((o) => o.trim())
    if (!question.trim() || filled.length < 2 || isSaving) return
    setIsSaving(true)
    try {
      await createPoll({ question, options: filled })
      onSuccess?.('Poll created successfully!')
      handleClose()
    } catch (err) {
      onError?.((err as Error).message ?? 'Failed to create poll')
    } finally {
      setIsSaving(false)
    }
  }

  const handleClose = () => {
    if (isSaving) return
    setQuestion('')
    setOptions(['', '', '', ''])
    onClose()
  }

  const handleAddOption = () => setOptions([...options, ''])

  const handleRemoveOption = (i: number) => {
    if (options.length > 2) setOptions(options.filter((_, idx) => idx !== i))
  }

  const handleOptionChange = (i: number, val: string) => {
    const next = [...options]
    next[i] = val
    setOptions(next)
  }

  if (!isOpen) return null

  const canSubmit = question.trim() && options.filter((o) => o.trim()).length >= 2

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#23191f]/40 p-4">
      <div className="relative w-full max-w-md rounded-[12px] bg-white shadow-[0px_8px_40px_rgba(0,0,0,0.18)]">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-[#ebe7e9] px-5 py-4">
          <div>
            <h3 className="text-[16px] font-semibold text-[#220814]">Create Poll</h3>
            <p className="text-[11px] text-[#8a7c82]">Engage your members with a new poll</p>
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
        <div className="max-h-[calc(100vh-200px)] overflow-y-auto p-5">
          <div className="space-y-4">
            <div>
              <label htmlFor="poll-question" className="mb-1.5 block text-[12px] font-medium text-[#220814]">
                Poll Question
              </label>
              <input
                type="text"
                id="poll-question"
                value={question}
                onChange={(e) => setQuestion(e.target.value)}
                placeholder="e.g., What's your main focus this week?"
                disabled={isSaving}
                className="h-10 w-full rounded-[8px] border border-[#ebe7e9] bg-white px-3 text-[12px] text-[#220814] placeholder:text-[#c5c0db] focus:outline-none disabled:opacity-60"
              />
            </div>

            <div>
              <label className="mb-1.5 block text-[12px] font-medium text-[#220814]">Options</label>
              <div className="space-y-2">
                {options.map((option, index) => (
                  <div key={index} className="flex gap-2">
                    <input
                      type="text"
                      value={option}
                      onChange={(e) => handleOptionChange(index, e.target.value)}
                      placeholder={`Option ${index + 1}`}
                      disabled={isSaving}
                      className="h-10 flex-1 rounded-[8px] border border-[#ebe7e9] bg-white px-3 text-[12px] text-[#220814] placeholder:text-[#c5c0db] focus:outline-none disabled:opacity-60"
                    />
                    {options.length > 2 && (
                      <button
                        type="button"
                        onClick={() => handleRemoveOption(index)}
                        disabled={isSaving}
                        className="flex h-10 w-10 shrink-0 items-center justify-center rounded-[8px] border border-[#ebe7e9] text-[#8a7c82] hover:border-red-500 hover:bg-red-50 hover:text-red-500 disabled:opacity-40"
                      >
                        <svg width="10" height="10" viewBox="0 0 14 14" fill="none">
                          <path d="M1 1L13 13M1 13L13 1" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
                        </svg>
                      </button>
                    )}
                  </div>
                ))}
              </div>

              <button
                type="button"
                onClick={handleAddOption}
                disabled={isSaving}
                className="mt-3 flex items-center gap-1 rounded-[8px] border border-[#8A7C82] bg-white px-2 py-1.5 text-[12px] font-medium text-[#220814] disabled:opacity-50"
              >
                <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
                  <path d="M8 3.33334V12.6667" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
                  <path d="M3.33301 8H12.6663" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
                </svg>
                Add Option
              </button>
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="flex items-center justify-end gap-2 px-5 py-4">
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
            disabled={!canSubmit || isSaving}
            className="flex items-center gap-2 rounded-[8px] bg-linear-to-br from-[#ef62a4] to-[#fc298c] px-4 py-1.5 text-[12px] font-medium text-white border border-[#8A7C82] disabled:opacity-60"
          >
            {isSaving && (
              <svg className="h-3.5 w-3.5 animate-spin" viewBox="0 0 24 24" fill="none">
                <circle cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="3" strokeDasharray="32" strokeDashoffset="12" />
              </svg>
            )}
            {isSaving ? 'Creating…' : 'Create Poll'}
          </button>
        </div>
      </div>
    </div>
  )
}
