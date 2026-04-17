import { useState } from 'react'
import type { DailyDoseFormData } from '../../types/dailyDose'
import { useDailyDose } from '../../context/DailyDoseContext'
import { dailyDoseErrorMessage, uploadDailyDoseImage } from '../../api/dailyDoseApi'
import { useImagePicker } from './useImagePicker'

interface NewBoostModalProps {
  isOpen: boolean
  onClose: () => void
}

interface AdditionalDoseDraft {
  date: string
  title: string
  description: string
}

export default function NewBoostModal({ isOpen, onClose }: NewBoostModalProps) {
  const { addMultipleDoses, getDoseByDate } = useDailyDose()
  const [showMore, setShowMore] = useState(false)
  const mainImage = useImagePicker()
  const [formData, setFormData] = useState<DailyDoseFormData>({
    date: new Date().toISOString().split('T')[0],
    title: '',
    description: '',
  })
  const [additionalDoses, setAdditionalDoses] = useState<AdditionalDoseDraft[]>([])
  const [errors, setErrors] = useState<Record<string, string>>({})

  const [sideDate, setSideDate] = useState<string>(
    new Date().toISOString().split('T')[0]
  )
  const [sideTitle, setSideTitle] = useState('')
  const [sideDescription, setSideDescription] = useState('')
  const [sideSaveError, setSideSaveError] = useState<string | null>(null)

  const handleClose = () => {
    setSubmitting(false)
    setFormData({
      date: new Date().toISOString().split('T')[0],
      title: '',
      description: '',
    })
    setAdditionalDoses([])
    setShowMore(false)
    mainImage.clear()
    setSideDate(new Date().toISOString().split('T')[0])
    setSideTitle('')
    setSideDescription('')
    setSideSaveError(null)
    setErrors({})
    onClose()
  }

  const handleImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const f = e.target.files?.[0]
    if (f) mainImage.setFromFile(f)
    e.target.value = ''
  }

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault()
  }

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault()
    const f = e.dataTransfer.files[0]
    if (f?.type.startsWith('image/')) mainImage.setFromFile(f)
  }

  const [submitting, setSubmitting] = useState(false)

  const validateForm = (): boolean => {
    const newErrors: Record<string, string> = {}

    if (!formData.title.trim()) {
      newErrors.title = 'Title is required'
    }
    if (!formData.description.trim()) {
      newErrors.description = 'Description is required'
    }

    const existingDose = getDoseByDate(formData.date)
    if (existingDose) {
      newErrors.date = 'A dose already exists for this date'
    }

    const selectedDates = [formData.date, ...additionalDoses.map((dose) => dose.date)]
    const duplicateDates = selectedDates.filter((date, index) => selectedDates.indexOf(date) !== index)
    if (duplicateDates.length > 0) {
      newErrors.more = 'Each dose must use a different date'
    }

    for (const dose of additionalDoses) {
      if (!dose.title.trim() || !dose.description.trim()) {
        newErrors.more = 'Each additional dose requires title and description'
        break
      }
      if (getDoseByDate(dose.date)) {
        newErrors.more = `A dose already exists for ${dose.date}`
        break
      }
    }

    setErrors(newErrors)
    return Object.keys(newErrors).length === 0
  }

  const handleSubmit = async () => {
    if (!validateForm()) return
    setSubmitting(true)
    setErrors({})
    try {
      let imageUrl: string | undefined
      if (mainImage.file) {
        imageUrl = await uploadDailyDoseImage(mainImage.file)
      }
      const title = formData.title.trim()
      const allDoses: DailyDoseFormData[] = [
        { date: formData.date, title, description: formData.description, imageUrl },
        ...additionalDoses.map((dose) => ({
          date: dose.date,
          title: dose.title.trim(),
          description: dose.description.trim(),
          imageUrl,
        })),
      ]
      await addMultipleDoses(allDoses)
      handleClose()
    } catch (e) {
      setErrors({ submit: dailyDoseErrorMessage(e) })
    } finally {
      setSubmitting(false)
    }
  }

  const currentDate = new Date(formData.date)
  const formattedDate = currentDate.toLocaleDateString('en-US', {
    weekday: 'long',
    month: 'long',
    day: 'numeric',
    year: 'numeric',
  })

  return (
    <div
      className={`fixed inset-0 z-50 ${isOpen ? 'block' : 'hidden'}`}
      role="dialog"
      aria-modal="true"
    >
      {/* Backdrop */}
      <div className="absolute inset-0 bg-[#23191f]/40" onClick={handleClose} />

      {/* Modal Container */}
      <div className="absolute inset-0 overflow-y-auto p-4">
        <div className="flex min-h-full items-start justify-center md:items-center">
          <div className={`relative flex ${showMore ? 'max-w-3xl' : 'max-w-xl'} w-full flex-col gap-4 transition-all md:flex-row`}>
            {/* Main Modal */}
            <div className="relative z-10 w-full rounded-[12px] border border-[#ebe7e9] bg-white shadow-[0px_8px_40px_rgba(0,0,0,0.18)]">
              {/* Header */}
              <div className="flex items-center justify-between border-b border-[#ebe7e9] px-5 py-4">
                <div>
                  <h3 className="text-[16px] font-semibold text-[#220814]">New Boost</h3>
                  <p className="text-[11px] text-[#8a7c82]">{formattedDate}</p>
                </div>
                <button
                  type="button"
                  onClick={handleClose}
                  className="flex h-6 w-6 items-center justify-center text-[#8a7c82] hover:text-[#220814]"
                >
                  <svg width="14" height="14" viewBox="0 0 14 14" fill="none">
                    <path
                      d="M1 1L13 13M1 13L13 1"
                      stroke="currentColor"
                      strokeWidth="2"
                      strokeLinecap="round"
                    />
                  </svg>
                </button>
              </div>

              {/* Content */}
              <div className="p-5">
                <div className="space-y-4">
                  <div className="grid gap-3 sm:grid-cols-2">
                    <div>
                      <label htmlFor="dose-date" className="mb-1.5 block text-[13px] font-medium text-[#979797]">
                        Scheduled date
                      </label>
                      <input
                        id="dose-date"
                        type="date"
                        value={formData.date}
                        onChange={(e) => {
                          setFormData({ ...formData, date: e.target.value })
                          if (errors.date) setErrors({ ...errors, date: '' })
                        }}
                        className={`h-10 w-full rounded-[8px] border px-3 text-[13px] ${errors.date ? 'border-red-500' : 'border-[#ebe7e9]'
                          }`}
                      />
                      {errors.date && <p className="mt-1 text-[11px] text-red-500">{errors.date}</p>}
                    </div>
                    <div>
                      <label htmlFor="dose-title" className="mb-1.5 block text-[13px] font-medium text-[#979797]">
                        Title
                      </label>
                      <input
                        id="dose-title"
                        type="text"
                        value={formData.title}
                        onChange={(e) => {
                          setFormData({ ...formData, title: e.target.value })
                          if (errors.title) setErrors({ ...errors, title: '' })
                        }}
                        placeholder="Short headline for the notification"
                        className={`h-10 w-full rounded-[8px] border px-3 text-[13px] ${errors.title ? 'border-red-500' : 'border-[#ebe7e9]'
                          }`}
                      />
                      {errors.title && <p className="mt-1 text-[11px] text-red-500">{errors.title}</p>}
                    </div>
                  </div>

                  {/* Image Upload Area */}
                  <div>
                    {!mainImage.preview ? (
                      <label
                        htmlFor="image-upload"
                        onDragOver={handleDragOver}
                        onDrop={handleDrop}
                        className="flex h-[160px] cursor-pointer flex-col items-center justify-center rounded-[8px] border-2 border-dashed border-[#ebe7e9] bg-[#fafafa] transition-colors hover:border-[#ef62a4] hover:bg-[#fff8fc]"
                      >
                        <div className="flex flex-col items-center gap-2">

                          <svg xmlns="http://www.w3.org/2000/svg" width="32" height="32" viewBox="0 0 32 32" fill="none">
                            <path d="M29.3327 8.99984C29.885 8.99984 30.3327 8.55212 30.3327 7.99984C30.3327 7.44755 29.885 6.99984 29.3327 6.99984V8.99984ZM18.666 6.99984C18.1137 6.99984 17.666 7.44755 17.666 7.99984C17.666 8.55212 18.1137 8.99984 18.666 8.99984V6.99984ZM24.9993 2.6665C24.9993 2.11422 24.5516 1.6665 23.9993 1.6665C23.4471 1.6665 22.9993 2.11422 22.9993 2.6665H24.9993ZM22.9993 13.3332C22.9993 13.8855 23.4471 14.3332 23.9993 14.3332C24.5516 14.3332 24.9993 13.8855 24.9993 13.3332H22.9993ZM29.3327 6.99984H23.9993V8.99984H29.3327V6.99984ZM23.9993 6.99984H18.666V8.99984H23.9993V6.99984ZM22.9993 2.6665V7.99984H24.9993V2.6665H22.9993ZM22.9993 7.99984V13.3332H24.9993V7.99984H22.9993Z" fill="#8A7C82" />
                            <path d="M15.3327 4C9.36156 4 6.376 4 4.52101 5.85499C2.66602 7.70998 2.66602 10.6955 2.66602 16.6667C2.66602 22.6378 2.66602 25.6234 4.52101 27.4783C6.376 29.3333 9.36156 29.3333 15.3327 29.3333C21.3038 29.3333 24.2894 29.3333 26.1444 27.4783C27.9993 25.6234 27.9993 22.6378 27.9993 16.6667V16" stroke="#8A7C82" stroke-width="2" stroke-linecap="round" />
                            <path d="M6.66602 27.9997C12.2793 21.6645 18.5876 13.263 27.9993 19.5643" stroke="#8A7C82" stroke-width="2" />
                          </svg>

                          <div className="text-center">
                            <p className="text-[13px] text-[#220814]">
                              Drag & drop or{' '}
                              <span className="font-medium text-[#ef62a4]">Choose image/animation</span> to upload
                            </p>
                            <p className="mt-1 text-[10px] text-[#ac9ba3]">
                              JPEG, PNG, WebP, or GIF up to 5 MB. Uploaded to S3 when you save.
                            </p>
                          </div>
                        </div>
                        <input
                          id="image-upload"
                          type="file"
                          accept="image/*"
                          onChange={handleImageUpload}
                          className="hidden"
                        />
                      </label>
                    ) : (
                      <div className="relative flex items-center gap-4 rounded-[8px] border border-[#ebe7e9] p-4">
                        <div className="h-[100px] w-[100px] shrink-0 overflow-hidden rounded-[8px] bg-linear-to-br from-[#ef62a4] to-[#fc298c]">
                          <img src={mainImage.preview} alt="Upload preview" className="h-full w-full object-cover" />
                        </div>
                        <button
                          type="button"
                          onClick={() => document.getElementById('image-reupload')?.click()}
                          className="flex items-center gap-2 text-[13px] font-medium text-[#ef62a4] hover:text-[#d94d8f]"
                        >
                          <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
                            <path
                              d="M14 10V12.6667C14 13.0203 13.8595 13.3594 13.6095 13.6095C13.3594 13.8595 13.0203 14 12.6667 14H3.33333C2.97971 14 2.64057 13.8595 2.39052 13.6095C2.14048 13.3594 2 13.0203 2 12.6667V10"
                              stroke="currentColor"
                              strokeWidth="1.5"
                              strokeLinecap="round"
                              strokeLinejoin="round"
                            />
                            <path
                              d="M11.3337 5.33334L8.00033 2L4.66699 5.33334"
                              stroke="currentColor"
                              strokeWidth="1.5"
                              strokeLinecap="round"
                              strokeLinejoin="round"
                            />
                            <path
                              d="M8 2V10"
                              stroke="currentColor"
                              strokeWidth="1.5"
                              strokeLinecap="round"
                              strokeLinejoin="round"
                            />
                          </svg>
                          Re-upload
                        </button>
                        <input
                          id="image-reupload"
                          type="file"
                          accept="image/*"
                          onChange={handleImageUpload}
                          className="hidden"
                        />
                      </div>
                    )}
                  </div>

                  {/* Text Input */}
                  <div>
                    <label htmlFor="dose-text" className="mb-1.5 block text-[13px] font-medium text-[#979797]">
                      Type daily dose here
                    </label>
                    <textarea
                      id="dose-text"
                      value={formData.description}
                      onChange={(e) => {
                        setFormData({ ...formData, description: e.target.value })
                        if (errors.description) {
                          setErrors({ ...errors, description: '' })
                        }
                      }}
                      placeholder="Write your message"
                      rows={4}
                      className={`w-full rounded-[8px] h-[200px] border ${errors.description ? 'border-red-500' : 'border-[#ebe7e9]'
                        } bg-white px-3 py-2 text-[13px] text-[#220814] placeholder:text-[#8a7c82] focus:border-[#ef62a4] focus:outline-none`}
                    />
                    {errors.description && (
                      <p className="mt-1 text-[11px] text-red-500">{errors.description}</p>
                    )}
                    {errors.submit && (
                      <p className="mt-2 text-[11px] text-red-600">{errors.submit}</p>
                    )}
                  </div>
                </div>
              </div>

              {/* Footer */}
              <div className="flex items-center justify-between border-t border-[#ebe7e9] px-5 py-4">


                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={handleClose}
                    disabled={submitting}
                    className="rounded-[8px] bg-white px-4 py-1.5 text-[12px] font-medium text-[#220814] hover:bg-[#fafafa] border border-[#8A7C82] disabled:opacity-50"
                  >
                    Discard
                  </button>
                  <button
                    type="button"
                    onClick={() => void handleSubmit()}
                    disabled={submitting}
                    className="rounded-[8px] bg-linear-to-br from-[#ef62a4] to-[#fc298c] px-4 py-1.5 text-[12px] font-medium text-white hover:opacity-90 border border-[#8A7C82] disabled:opacity-50"
                  >
                    {submitting ? 'Saving…' : 'Save'}
                  </button>
                </div>


                <button
                  type="button"
                  onClick={() => setShowMore(!showMore)}
                  className="flex items-center gap-2 rounded-[8px] border border-[#979797] bg-white px-4 py-1.5 text-[12px] font-medium text-[#979797]"
                >
                  <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 16 16" fill="none">
                    <g clip-path="url(#clip0_755_27727)">
                      <path d="M12 1.3335V2.66683M4 1.3335V2.66683" stroke="#979797" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" />
                      <path d="M2 5.3335H14" stroke="#979797" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" />
                      <path d="M1.66602 8.16216C1.66602 5.25729 1.66602 3.80486 2.50076 2.90243C3.33551 2 4.67901 2 7.36602 2H8.63268C11.3197 2 12.6632 2 13.4979 2.90243C14.3327 3.80486 14.3327 5.25729 14.3327 8.16216V8.5045C14.3327 11.4094 14.3327 12.8618 13.4979 13.7642C12.6632 14.6667 11.3197 14.6667 8.63268 14.6667H7.36602C4.67901 14.6667 3.33551 14.6667 2.50076 13.7642C1.66602 12.8618 1.66602 11.4094 1.66602 8.5045V8.16216Z" stroke="#979797" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" />
                      <path d="M6 10H10M8 8L8 12" stroke="#979797" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" />
                    </g>
                    <defs>
                      <clipPath id="clip0_755_27727">
                        <rect width="16" height="16" fill="white" />
                      </clipPath>
                    </defs>
                  </svg>
                  {showMore ? 'Less' : 'More'}
                </button>
              </div>
            </div>

            {/* Side Panel - Additional Dates */}
            {showMore && (
              <div className="relative z-10 w-full shrink-0 rounded-[12px] border border-[#ebe7e9] bg-white shadow-[0px_8px_40px_rgba(0,0,0,0.18)] md:w-[320px]">

                {/* Header */}
                <div className="flex items-center justify-between border-b border-[#ebe7e9] px-4 py-3">
                  <h4 className="text-[14px] font-semibold text-[#220814]">
                    Add New Date Dose
                  </h4>
                  <button
                    type="button"
                    onClick={() => setShowMore(false)}
                    className="text-[18px] text-[#8a7c82] hover:text-[#220814]"
                  >
                    ×
                  </button>
                </div>

                <div className="space-y-4 p-4">

                  {/* Date Picker */}
                  <div>
                    <label className="mb-1 block text-[12px] font-medium text-[#979797]">
                      Select Date
                    </label>
                    <input
                      type="date"
                      value={sideDate}
                      onChange={(e) => setSideDate(e.target.value)}
                      className="w-full rounded-[8px] border border-[#ebe7e9] px-3 py-2 text-[13px] focus:border-[#ef62a4] focus:outline-none"
                    />
                  </div>

                  {/* Title */}
                  <div>
                    <label className="mb-1 block text-[12px] font-medium text-[#979797]">
                      Title
                    </label>
                    <input
                      type="text"
                      value={sideTitle}
                      onChange={(e) => setSideTitle(e.target.value)}
                      placeholder="Dose title"
                      className="w-full rounded-[8px] border border-[#ebe7e9] px-3 py-2 text-[13px] focus:border-[#ef62a4] focus:outline-none"
                    />
                  </div>

                  {/* Description */}
                  <div>
                    <label className="mb-1 block text-[12px] font-medium text-[#979797]">
                      Description
                    </label>
                    <textarea
                      rows={3}
                      value={sideDescription}
                      onChange={(e) => setSideDescription(e.target.value)}
                      className="w-full rounded-[8px] border border-[#ebe7e9] px-3 py-2 text-[13px] focus:border-[#ef62a4] focus:outline-none"
                    />
                  </div>

                  {/* Save Button */}
                  {sideSaveError && (
                    <p className="text-[11px] text-red-600">{sideSaveError}</p>
                  )}
                  {errors.more && (
                    <p className="text-[11px] text-red-600">{errors.more}</p>
                  )}
                  <button
                    type="button"
                    onClick={() => {
                      setSideSaveError(null)
                      if (!sideTitle.trim() || !sideDescription.trim()) {
                        setSideSaveError('Title and description are required')
                        return
                      }
                      if (sideDate === formData.date || additionalDoses.some((dose) => dose.date === sideDate)) {
                        setSideSaveError('Choose a different date')
                        return
                      }
                      if (getDoseByDate(sideDate)) {
                        setSideSaveError('A dose already exists for this date')
                        return
                      }
                      setAdditionalDoses((prev) => [
                        ...prev,
                        { date: sideDate, title: sideTitle.trim(), description: sideDescription.trim() },
                      ])
                      setSideTitle('')
                      setSideDescription('')
                    }}
                    className="w-full rounded-[8px] bg-linear-to-br from-[#ef62a4] to-[#fc298c] py-2 text-[13px] font-medium text-white hover:opacity-90"
                  >
                    Add Dose
                  </button>

                  {additionalDoses.length > 0 && (
                    <div className="space-y-2 border-t border-[#ebe7e9] pt-3">
                      <p className="text-[12px] font-medium text-[#220814]">Added Doses</p>
                      {additionalDoses.map((dose, index) => (
                        <div key={`${dose.date}-${index}`} className="rounded-[8px] border border-[#ebe7e9] bg-[#fafafa] p-2">
                          <div className="flex items-start justify-between gap-2">
                            <div className="min-w-0">
                              <p className="truncate text-[12px] font-medium text-[#220814]">{dose.title}</p>
                              <p className="text-[11px] text-[#8a7c82]">{dose.date}</p>
                            </div>
                            <button
                              type="button"
                              onClick={() => setAdditionalDoses((prev) => prev.filter((_, i) => i !== index))}
                              className="rounded px-1 text-[11px] text-[#8a7c82] hover:bg-white hover:text-[#220814]"
                            >
                              Remove
                            </button>
                          </div>
                        </div>
                      ))}
                      <p className="text-[10px] text-[#8a7c82]">
                        These doses will reuse the main image and save together.
                      </p>
                    </div>
                  )}
                </div>
              </div>
            )}
            {/* {showMore && (
            <div className="relative z-10 w-[280px] shrink-0 rounded-[12px] border border-[#ebe7e9] bg-white shadow-[0px_8px_40px_rgba(0,0,0,0.18)]">
              <div className="flex items-center justify-between border-b border-[#ebe7e9] px-4 py-3">
                <h4 className="text-[13px] font-semibold text-[#220814]">Additional Dates</h4>
                <button
                  type="button"
                  onClick={() => setShowMore(false)}
                  className="text-[20px] leading-none text-[#8a7c82] hover:text-[#220814]"
                >
                  ×
                </button>
              </div>

              <div className="max-h-[calc(100vh-240px)] overflow-y-auto p-4">
                {additionalDates.length === 0 ? (
                  <div className="py-8 text-center">
                    <p className="text-[12px] text-[#8a7c82]">No additional dates yet</p>
                  </div>
                ) : (
                  <div className="space-y-3">
                    {additionalDates.map((date, index) => {
                      const dateObj = new Date(date)
                      const dayNum = dateObj.getDate()

                      return (
                        <div key={index} className="rounded-[8px] border border-[#ebe7e9] bg-[#fafafa] p-3">
                          <div className="mb-2 flex items-center justify-between">
                            <span className="text-[16px] font-semibold text-[#220814]">{dayNum}</span>
                            <button
                              type="button"
                              onClick={() => handleRemoveDate(index)}
                              className="flex h-6 w-6 items-center justify-center rounded-full text-[#8a7c82] hover:bg-white hover:text-[#220814]"
                            >
                              <svg width="12" height="12" viewBox="0 0 12 12" fill="none">
                                <path
                                  d="M1 1L11 11M1 11L11 1"
                                  stroke="currentColor"
                                  strokeWidth="1.5"
                                  strokeLinecap="round"
                                />
                              </svg>
                            </button>
                          </div>
                          <input
                            type="date"
                            value={date}
                            onChange={(e) => handleDateChange(index, e.target.value)}
                            className="w-full rounded-[6px] border border-[#ebe7e9] bg-white px-2 py-1.5 text-[11px] text-[#220814] focus:border-[#ef62a4] focus:outline-none"
                          />
                          <p className="mt-2 line-clamp-2 text-[10px] leading-[14px] text-[#8a7c82]">
                            {formData.description || 'Same content will be applied'}
                          </p>
                        </div>
                      )
                    })}
                  </div>
                )}

                <button
                  type="button"
                  onClick={handleAddDate}
                  className="mt-4 flex w-full items-center justify-center gap-2 rounded-[8px] border border-dashed border-[#ef62a4] bg-[#fff8fc] py-2 text-[13px] font-medium text-[#ef62a4] hover:bg-[#ffeff7]"
                >
                  <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
                    <path d="M8 3.33334V12.6667" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
                    <path d="M3.33301 8H12.6663" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
                  </svg>
                  Add Date
                </button>
              </div>
            </div>
          )} */}
          </div>
        </div>
      </div>
    </div>
  )
}
