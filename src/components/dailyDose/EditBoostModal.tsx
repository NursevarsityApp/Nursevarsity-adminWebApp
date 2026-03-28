import { useState, useEffect } from 'react'
import Modal from '../common/Modal'
import type { DailyDose, DailyDoseFormData } from '../../types/dailyDose'
import { useDailyDose } from '../../context/DailyDoseContext'

interface EditBoostModalProps {
  isOpen: boolean
  onClose: () => void
  dose: DailyDose | null
}

export default function EditBoostModal({ isOpen, onClose, dose }: EditBoostModalProps) {
  const { updateDose, getDoseByDate } = useDailyDose()
  const [formData, setFormData] = useState<DailyDoseFormData>({
    date: '',
    title: '',
    description: '',
  })
  const [errors, setErrors] = useState<Record<string, string>>({})

  useEffect(() => {
    if (dose) {
      setFormData({
        date: dose.date,
        title: dose.title,
        description: dose.description,
      })
    }
  }, [dose])

  const handleClose = () => {
    setErrors({})
    onClose()
  }

  const validateForm = (): boolean => {
    const newErrors: Record<string, string> = {}

    if (!formData.date) {
      newErrors.date = 'Date is required'
    } else if (dose && formData.date !== dose.date) {
      const existingDose = getDoseByDate(formData.date)
      if (existingDose) {
        newErrors.date = 'A dose already exists for this date'
      }
    }

    if (!formData.title.trim()) {
      newErrors.title = 'Title is required'
    }

    if (!formData.description.trim()) {
      newErrors.description = 'Description is required'
    }

    setErrors(newErrors)
    return Object.keys(newErrors).length === 0
  }

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()

    if (!dose || !validateForm()) return

    updateDose(dose.id, formData)
    handleClose()
  }

  const handleFieldChange = (field: keyof DailyDoseFormData, value: string) => {
    setFormData({ ...formData, [field]: value })
    if (errors[field]) {
      setErrors((prev) => {
        const newErrors = { ...prev }
        delete newErrors[field]
        return newErrors
      })
    }
  }

  if (!dose) return null

  return (
    <Modal
      isOpen={isOpen}
      onClose={handleClose}
      title="Edit Boost"
      subtitle="Update the daily dose details"
      className="max-w-xl"
    >
      <form onSubmit={handleSubmit}>
        <div className="space-y-4 px-5 py-4">
          <div>
            <label htmlFor="edit-date" className="mb-1.5 block text-[13px] font-medium text-[#220814]">
              Date <span className="text-[#ef62a4]">*</span>
            </label>
            <input
              type="date"
              id="edit-date"
              value={formData.date}
              onChange={(e) => handleFieldChange('date', e.target.value)}
              className={`h-10 w-full rounded-[8px] border ${
                errors.date ? 'border-red-500' : 'border-[#ebe7e9]'
              } bg-white px-3 text-[13px] text-[#220814] focus:outline-none focus:ring-1 focus:ring-[#ef62a4]`}
            />
            {errors.date && <p className="mt-1 text-[11px] text-red-500">{errors.date}</p>}
          </div>

          <div>
            <label htmlFor="edit-title" className="mb-1.5 block text-[13px] font-medium text-[#220814]">
              Title <span className="text-[#ef62a4]">*</span>
            </label>
            <input
              type="text"
              id="edit-title"
              value={formData.title}
              onChange={(e) => handleFieldChange('title', e.target.value)}
              placeholder="Enter a motivational title"
              className={`h-10 w-full rounded-[8px] border ${
                errors.title ? 'border-red-500' : 'border-[#ebe7e9]'
              } bg-white px-3 text-[13px] text-[#220814] placeholder:text-[#ac9ba3] focus:outline-none focus:ring-1 focus:ring-[#ef62a4]`}
            />
            {errors.title && <p className="mt-1 text-[11px] text-red-500">{errors.title}</p>}
          </div>

          <div>
            <label htmlFor="edit-description" className="mb-1.5 block text-[13px] font-medium text-[#220814]">
              Description <span className="text-[#ef62a4]">*</span>
            </label>
            <textarea
              id="edit-description"
              value={formData.description}
              onChange={(e) => handleFieldChange('description', e.target.value)}
              placeholder="Enter an inspiring message for nurses"
              rows={5}
              className={`w-full rounded-[8px] border ${
                errors.description ? 'border-red-500' : 'border-[#ebe7e9]'
              } bg-white px-3 py-2 text-[13px] text-[#220814] placeholder:text-[#ac9ba3] focus:outline-none focus:ring-1 focus:ring-[#ef62a4]`}
            />
            {errors.description && <p className="mt-1 text-[11px] text-red-500">{errors.description}</p>}
          </div>
        </div>

        <div className="flex items-center justify-end gap-2 border-t border-[#ebe7e9] px-5 py-4">
          <button
            type="button"
            onClick={handleClose}
            className="rounded-[8px] border border-[#e0dade] bg-white px-4 py-2 text-[13px] font-medium text-[#220814] hover:bg-[#f5f0f3]"
          >
            Cancel
          </button>
          <button
            type="submit"
            className="rounded-[8px] bg-[#ef62a4] px-4 py-2 text-[13px] font-medium text-white hover:bg-[#d94d8f]"
          >
            Update
          </button>
        </div>
      </form>
    </Modal>
  )
}
