import { useState } from 'react'
import type { AdminRole, AdminPermissions } from '../../types/admin'
import type { CreateAdminPayload } from '../../api/adminApi'

interface AddAdminModalProps {
  isOpen: boolean
  onClose: () => void
  onSubmit: (data: CreateAdminPayload) => Promise<void>
}

const defaultPermissions: AdminPermissions = {
  dashboard: false,
  users: false,
  dailyDose: false,
  questionBank: false,
  studyMaterial: false,
  lounge: false,
  subscriptions: false,
  storiesUpdate: false,
  support: false,
}

const PERMISSION_LABELS: Record<keyof AdminPermissions, string> = {
  dashboard: 'Dashboard',
  users: 'Users',
  dailyDose: 'Daily Dose',
  questionBank: 'Question Bank',
  studyMaterial: 'Study Material',
  lounge: 'Lounge',
  subscriptions: 'Subscriptions',
  storiesUpdate: 'Stories & Update',
  support: 'Support',
}

export default function AddAdminModal({ isOpen, onClose, onSubmit }: AddAdminModalProps) {
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [phone, setPhone] = useState('')
  const [password, setPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [role, setRole] = useState<AdminRole>('General Admin')
  const [customRoleName, setCustomRoleName] = useState('')
  const [permissions, setPermissions] = useState<AdminPermissions>(defaultPermissions)
  const [showRoleDropdown, setShowRoleDropdown] = useState(false)
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [submitError, setSubmitError] = useState<string | null>(null)

  const roles: AdminRole[] = ['General Admin', 'Super Admin', 'Management Admin', 'Custom']

  const reset = () => {
    setName('')
    setEmail('')
    setPhone('')
    setPassword('')
    setRole('General Admin')
    setCustomRoleName('')
    setPermissions(defaultPermissions)
    setSubmitError(null)
  }

  const handleClose = () => {
    reset()
    onClose()
  }

  const handleSubmit = async () => {
    if (!name || !email || !password) return
    setIsSubmitting(true)
    setSubmitError(null)
    try {
      await onSubmit({
        name,
        email,
        password,
        phone: phone || undefined,
        role,
        customRoleName: role === 'Custom' ? customRoleName : undefined,
        permissions,
      })
      reset()
      onClose()
    } catch (err) {
      setSubmitError(err instanceof Error ? err.message : 'Failed to create admin')
    } finally {
      setIsSubmitting(false)
    }
  }

  const handlePermissionToggle = (key: keyof AdminPermissions) => {
    setPermissions((prev) => ({ ...prev, [key]: !prev[key] }))
  }

  if (!isOpen) return null

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50">
      <div className="relative w-[406px] overflow-hidden rounded-[8px] border border-[#ebe7e9] bg-white shadow-xl">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-[#ebe7e9] px-6 py-5">
          <h3 className="text-[14px] font-medium text-[#220814]">Add New Admin</h3>
          <button
            type="button"
            onClick={handleClose}
            className="text-[#8a7c82] transition-colors hover:text-[#220814]"
          >
            <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
              <path
                d="M12 4L4 12M4 4L12 12"
                stroke="currentColor"
                strokeWidth="1.5"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
          </button>
        </div>

        {/* Content */}
        <div className="max-h-[calc(100vh-200px)] overflow-y-auto px-6 py-4">

          {/* Error banner */}
          {submitError && (
            <div className="mb-3 rounded-[6px] bg-red-50 px-3 py-2 text-[12px] text-red-600">
              {submitError}
            </div>
          )}

          {/* Name */}
          <div className="mb-4">
            <label className="mb-1 block text-[12px] text-[#8a7c82]">Full Name *</label>
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Enter full name"
              className="h-[36px] w-full rounded-[8px] border border-[#ebe7e9] bg-white px-4 text-[12px] text-[#220814] placeholder:text-[#ac9ba3] focus:border-[#ef62a4] focus:outline-none"
            />
          </div>

          {/* Email */}
          <div className="mb-4">
            <label className="mb-1 block text-[12px] text-[#8a7c82]">Email Address *</label>
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="Enter email address"
              className="h-[36px] w-full rounded-[8px] border border-[#ebe7e9] bg-white px-4 text-[12px] text-[#220814] placeholder:text-[#ac9ba3] focus:border-[#ef62a4] focus:outline-none"
            />
          </div>

          {/* Phone */}
          <div className="mb-4">
            <label className="mb-1 block text-[12px] text-[#8a7c82]">Phone Number</label>
            <input
              type="tel"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              placeholder="e.g. 391-341-4370"
              className="h-[36px] w-full rounded-[8px] border border-[#ebe7e9] bg-white px-4 text-[12px] text-[#220814] placeholder:text-[#ac9ba3] focus:border-[#ef62a4] focus:outline-none"
            />
          </div>

          {/* Password */}
          <div className="mb-4">
            <label className="mb-1 block text-[12px] text-[#8a7c82]">Initial Password *</label>
            <div className="relative">
              <input
                type={showPassword ? 'text' : 'password'}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Set initial password (min. 6 chars)"
                className="h-[36px] w-full rounded-[8px] border border-[#ebe7e9] bg-white pl-4 pr-10 text-[12px] text-[#220814] placeholder:text-[#ac9ba3] focus:border-[#ef62a4] focus:outline-none"
              />
              <button
                type="button"
                onClick={() => setShowPassword((v) => !v)}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-[#8a7c82] hover:text-[#220814]"
              >
                {showPassword ? (
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="none">
                    <path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
                    <path d="M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
                    <path d="M1 1l22 22" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
                  </svg>
                ) : (
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="none">
                    <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z" stroke="currentColor" strokeWidth="1.5" />
                    <circle cx="12" cy="12" r="3" stroke="currentColor" strokeWidth="1.5" />
                  </svg>
                )}
              </button>
            </div>
          </div>

          {/* Role */}
          <div className="mb-4">
            <label className="mb-1 block text-[12px] text-[#8a7c82]">Admin Role</label>
            <div className="relative">
              <button
                type="button"
                onClick={() => setShowRoleDropdown(!showRoleDropdown)}
                className="flex h-[34px] w-full items-center justify-between rounded-[8px] border border-[#ebe7e9] bg-white px-4 text-[12px] text-[#220814] focus:outline-none"
              >
                <span>{role}</span>
                <svg
                  width="16"
                  height="16"
                  viewBox="0 0 16 16"
                  fill="none"
                  className={`transition-transform ${showRoleDropdown ? 'rotate-180' : ''}`}
                >
                  <path d="M4 6L8 10L12 6" stroke="#8a7c82" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
                </svg>
              </button>
              {showRoleDropdown && (
                <div className="absolute z-10 mt-1 w-full rounded-[8px] border border-[#ebe7e9] bg-white py-1 shadow-lg">
                  {roles.map((r) => (
                    <button
                      key={r}
                      type="button"
                      onClick={() => { setRole(r); setShowRoleDropdown(false) }}
                      className="w-full px-4 py-1.5 text-left text-[12px] text-[#220814] hover:bg-[#fafafa]"
                    >
                      {r}
                    </button>
                  ))}
                </div>
              )}
            </div>
          </div>

          {/* Custom Role Name */}
          {role === 'Custom' && (
            <div className="mb-4">
              <label className="mb-1 block text-[12px] text-[#8a7c82]">Role Name</label>
              <input
                type="text"
                value={customRoleName}
                onChange={(e) => setCustomRoleName(e.target.value)}
                placeholder="Enter custom role name"
                className="h-[36px] w-full rounded-[8px] border border-[#ebe7e9] bg-white px-4 text-[12px] text-[#220814] placeholder:text-[#ac9ba3] focus:border-[#ef62a4] focus:outline-none"
              />
            </div>
          )}

          {/* Permissions */}
          <div className="mb-4">
            <label className="mb-2 block text-[12px] font-medium text-[#220814]">
              Select Access for this admin
            </label>
            <div className="space-y-2.5">
              {(Object.keys(permissions) as Array<keyof AdminPermissions>).map((key) => (
                <label key={key} className="flex cursor-pointer items-center gap-2">
                  <input
                    type="checkbox"
                    checked={permissions[key]}
                    onChange={() => handlePermissionToggle(key)}
                    className="h-[15px] w-[15px] cursor-pointer rounded border-[#ebe7e9] accent-[#ef62a4]"
                  />
                  <span className="text-[12px] text-[#220814]">{PERMISSION_LABELS[key]}</span>
                </label>
              ))}
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="flex gap-2 border-t border-[#ebe7e9] px-6 py-4">
          <button
            type="button"
            onClick={handleClose}
            disabled={isSubmitting}
            className="h-[32px] w-[99px] rounded-[8px] border border-[#8a7c82] bg-white px-4 text-[12px] text-[#220814] transition-colors hover:bg-[#fafafa] disabled:opacity-50"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={handleSubmit}
            disabled={!name || !email || !password || isSubmitting}
            className="flex h-[32px] w-[130px] items-center justify-center gap-2 rounded-[8px] border border-[#8a7c82] bg-[#ef62a4] px-4 text-[12px] font-medium text-white transition-opacity hover:opacity-90 disabled:opacity-50"
          >
            {isSubmitting ? (
              <>
                <svg className="h-3 w-3 animate-spin" viewBox="0 0 24 24" fill="none">
                  <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                  <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v8H4z" />
                </svg>
                Creating…
              </>
            ) : (
              'Create Admin'
            )}
          </button>
        </div>
      </div>
    </div>
  )
}
