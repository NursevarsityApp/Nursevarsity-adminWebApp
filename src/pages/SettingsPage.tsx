import { useCallback, useEffect, useRef, useState } from 'react'
import { useAuth } from '../context/AuthContext'
import { sampleAdmins } from '../data/adminData'
import type { AdminPermissions } from '../types/admin'
import {
  updateAdmin,
  uploadAvatar,
  changePassword,
  requestPasswordResetForLoggedInAdmin,
  saveNotifications,
  type NotificationPrefs,
} from '../api/adminApi'

/* Fallback when no live session (dev only) */
const SEED = sampleAdmins[0]

/* ── helpers ────────────────────────────────────────────────── */
const ACCESS_ROWS: Array<{ label: string; key: keyof AdminPermissions | null }> = [
  { label: 'All Access',       key: null },
  { label: 'Users',            key: 'users' },
  { label: 'Daily Dose',       key: 'dailyDose' },
  { label: 'Question Bank',    key: 'questionBank' },
  { label: 'Study Material',   key: 'studyMaterial' },
  { label: 'Lounge',           key: 'lounge' },
  { label: 'Subscriptions',    key: 'subscriptions' },
  { label: 'Stories & Update', key: 'storiesUpdate' },
  { label: 'Support',          key: 'support' },
]

const DEFAULT_NOTIFS: NotificationPrefs = {
  dailyActivities: true,
  weeklyActivities: true,
  signIn: true,
  newPost: true,
  newComments: true,
}

/* ── tiny shared SVG components ─────────────────────────────── */
const PencilIcon = () => (
  <svg width="14" height="14" viewBox="0 0 14 14" fill="none">
    <path d="M10 1.5a1.414 1.414 0 0 1 2 2L4 11.5l-3 .5.5-3L10 1.5Z"
      stroke="#8a7c82" strokeWidth="1.3" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
)

const EyeIcon = ({ open }: { open: boolean }) =>
  open ? (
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
  )

const Spinner = ({ size = 14 }: { size?: number }) => (
  <svg
    width={size} height={size} viewBox="0 0 24 24" fill="none"
    className="animate-spin"
  >
    <circle className="opacity-20" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
    <path className="opacity-80" fill="currentColor" d="M4 12a8 8 0 018-8v8H4z" />
  </svg>
)

const PinkCheck = ({ checked, onChange, disabled }: { checked: boolean; onChange: () => void; disabled?: boolean }) => (
  <button
    type="button" onClick={onChange} disabled={disabled}
    className={`flex h-[18px] w-[18px] shrink-0 items-center justify-center rounded-[4px] border transition-colors
      ${checked ? 'border-[#ef62a4] bg-[#ef62a4]' : 'border-[#d0c9cd] bg-white'}
      ${disabled ? 'opacity-60 cursor-not-allowed' : 'cursor-pointer'}`}
  >
    {checked && (
      <svg width="10" height="8" viewBox="0 0 10 8" fill="none">
        <path d="M1 4L3.5 6.5L9 1" stroke="white" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    )}
  </button>
)

/* ── Toast ────────────────────────────────────────────────── */
type ToastType = 'success' | 'error'
interface ToastState { id: number; message: string; type: ToastType }

function Toast({ toasts }: { toasts: ToastState[] }) {
  return (
    <div className="fixed bottom-6 right-6 z-100 flex flex-col gap-2 pointer-events-none">
      {toasts.map((t) => (
        <div
          key={t.id}
          className={`flex items-center gap-2 rounded-[8px] px-4 py-2.5 text-[12px] font-medium text-white shadow-lg
            transition-all duration-300
            ${t.type === 'success' ? 'bg-[#27ca40]' : 'bg-[#e53535]'}`}
        >
          {t.type === 'success' ? (
            <svg width="14" height="14" viewBox="0 0 14 14" fill="none">
              <path d="M2 7L5.5 10.5L12 3.5" stroke="white" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          ) : (
            <svg width="14" height="14" viewBox="0 0 14 14" fill="none">
              <path d="M2 2l10 10M12 2L2 12" stroke="white" strokeWidth="1.5" strokeLinecap="round" />
            </svg>
          )}
          {t.message}
        </div>
      ))}
    </div>
  )
}

/* ═══════════════════════════════════════════════════════════
   Main Page Component
═══════════════════════════════════════════════════════════ */
export default function SettingsPage() {
  const { currentAdmin, updateCurrentAdmin } = useAuth()
  const source = currentAdmin ?? SEED
  const adminId = source.id

  const avatarInputRef = useRef<HTMLInputElement>(null)
  const notifSaveTimer = useRef<ReturnType<typeof setTimeout> | null>(null)

  /* ── toasts ── */
  const [toasts, setToasts] = useState<ToastState[]>([])
  const toastId = useRef(0)
  const showToast = useCallback((message: string, type: ToastType = 'success') => {
    const id = ++toastId.current
    setToasts((prev) => [...prev, { id, message, type }])
    setTimeout(() => setToasts((prev) => prev.filter((t) => t.id !== id)), 3000)
  }, [])

  /* ── avatar ── */
  const [avatarSrc, setAvatarSrc] = useState(source.avatar)
  const [avatarUploading, setAvatarUploading] = useState(false)

  /* ── profile ── */
  const nameParts = source.name.split(' ')
  const [profile, setProfile] = useState({
    firstName: nameParts[0] ?? '',
    lastName:  nameParts.slice(1).join(' '),
    phone:     source.phone,
    email:     source.email,
  })
  const [draft, setDraft]         = useState(profile)
  const [isEditing, setIsEditing] = useState(false)
  const [profileSaving, setProfileSaving] = useState(false)
  const [profileError,  setProfileError]  = useState<string | null>(null)

  /* ── password ── */
  const [pwOpen, setPwOpen]       = useState(false)
  const [pwForm, setPwForm]       = useState({ current: '', next: '', confirm: '' })
  const [pwShow, setPwShow]       = useState({ current: false, next: false, confirm: false })
  const [pwSaving, setPwSaving]   = useState(false)
  const [pwError, setPwError]     = useState<string | null>(null)
  const [resetLinkSending, setResetLinkSending] = useState(false)

  /* ── permissions ── */
  const [permissions] = useState(source.permissions)

  /* ── notifications ── */
  const [notifs, setNotifs] = useState<NotificationPrefs>(DEFAULT_NOTIFS)
  const [notifSaving, setNotifSaving] = useState(false)

  /* Sync notifications from DB on mount */
  useEffect(() => {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const saved = (source as any).notifications as NotificationPrefs | undefined
    if (saved) setNotifs(saved)
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [source.id]) // re-sync only when the logged-in admin changes

  /* ── helpers ── */
  const getAccess = (key: keyof AdminPermissions | null): string => {
    if (key === null) return Object.values(permissions).every(Boolean) ? 'Full Access' : 'Restricted'
    return permissions[key] ? 'Full Access' : 'Restricted'
  }

  /* ── avatar upload ── */
  const handleAvatarChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return

    /* Immediate local preview */
    const previewUrl = URL.createObjectURL(file)
    setAvatarSrc(previewUrl)
    setAvatarUploading(true)

    try {
      const url = await uploadAvatar(adminId, file)
      setAvatarSrc(url)
      if (currentAdmin) updateCurrentAdmin({ ...currentAdmin, avatar: url })
      showToast('Profile photo updated')
    } catch (err) {
      setAvatarSrc(source.avatar) /* revert preview on failure */
      showToast(err instanceof Error ? err.message : 'Failed to upload photo', 'error')
    } finally {
      setAvatarUploading(false)
      /* reset file input so same file can be selected again */
      e.target.value = ''
    }
  }

  /* ── profile save ── */
  const handleProfileSave = async () => {
    setProfileSaving(true)
    setProfileError(null)
    try {
      const updated = await updateAdmin(adminId, {
        name:  `${draft.firstName} ${draft.lastName}`.trim(),
        phone: draft.phone,
      })
      const newProfile = {
        firstName: draft.firstName,
        lastName:  draft.lastName,
        phone:     draft.phone,
        email:     draft.email,
      }
      setProfile(newProfile)
      setIsEditing(false)
      if (currentAdmin) updateCurrentAdmin({ ...currentAdmin, ...updated })
      showToast('Profile updated successfully')
    } catch (err) {
      setProfileError(err instanceof Error ? err.message : 'Failed to save profile')
    } finally {
      setProfileSaving(false)
    }
  }

  const handleProfileCancel = () => {
    setDraft(profile)
    setProfileError(null)
    setIsEditing(false)
  }

  /* ── password change ── */
  const handlePasswordSave = async () => {
    setPwError(null)
    if (!pwForm.current) { setPwError('Enter your current password.'); return }
    if (pwForm.next.length < 6) { setPwError('New password must be at least 6 characters.'); return }
    if (pwForm.next !== pwForm.confirm) { setPwError('Passwords do not match.'); return }

    setPwSaving(true)
    try {
      await changePassword(adminId, pwForm.current, pwForm.next)
      setPwOpen(false)
      setPwForm({ current: '', next: '', confirm: '' })
      showToast('Password changed successfully')
    } catch (err) {
      setPwError(err instanceof Error ? err.message : 'Failed to change password')
    } finally {
      setPwSaving(false)
    }
  }

  /* ── notifications: debounced auto-save ── */
  const handleNotifToggle = (key: keyof NotificationPrefs) => {
    const updated = { ...notifs, [key]: !notifs[key] }
    setNotifs(updated)

    if (notifSaveTimer.current) clearTimeout(notifSaveTimer.current)
    setNotifSaving(true)
    notifSaveTimer.current = setTimeout(async () => {
      try {
        await saveNotifications(adminId, updated)
        showToast('Notification preferences saved')
      } catch {
        showToast('Failed to save notification preferences', 'error')
      } finally {
        setNotifSaving(false)
      }
    }, 600)
  }

  /* ── derived display ── */
  const statusBadge =
    source.status === 'Online'    ? 'bg-[#27ca40] text-white' :
    source.status === 'Suspended' ? 'bg-[#ff2727] text-white' :
                                    'bg-[#8a7c82] text-white'
  const statusLabel = source.status === 'Online' ? 'Active' : source.status

  const notifItems: Array<{ key: keyof NotificationPrefs; label: string }> = [
    { key: 'dailyActivities',  label: 'Daily activities summary' },
    { key: 'weeklyActivities', label: 'Weekly activities summary' },
    { key: 'signIn',           label: 'Sign In notifications' },
    { key: 'newPost',          label: 'New Post notifications' },
    { key: 'newComments',      label: 'New Comments on posts' },
  ]

  /* ══════════════════════════════════════ RENDER ══════════════════════════════════ */
  return (
    <>
      <Toast toasts={toasts} />

      <div className="space-y-6">
        <h1 className="text-[20px] font-semibold text-[#220814]">Account Settings</h1>

        {/* ── Avatar hero ── */}
        <div className="flex items-center gap-6">
          <div className="relative shrink-0">
            <img
              src={avatarSrc}
              alt={`${profile.firstName} ${profile.lastName}`}
              className={`h-[120px] w-[120px] rounded-full object-cover transition-opacity ${avatarUploading ? 'opacity-60' : 'opacity-100'}`}
            />
            {avatarUploading && (
              <div className="absolute inset-0 flex items-center justify-center rounded-full bg-black/20">
                <Spinner size={24} />
              </div>
            )}
            <button
              type="button"
              disabled={avatarUploading}
              onClick={() => avatarInputRef.current?.click()}
              className="absolute bottom-1 right-1 flex h-[30px] w-[30px] items-center justify-center rounded-full bg-[#ef62a4] shadow-md hover:bg-[#e0558f] transition-colors disabled:opacity-60"
            >
              {avatarUploading
                ? <Spinner size={12} />
                : <svg width="13" height="13" viewBox="0 0 14 14" fill="none">
                    <path d="M10 1.5a1.414 1.414 0 0 1 2 2L4 11.5l-3 .5.5-3L10 1.5Z"
                      stroke="white" strokeWidth="1.3" strokeLinecap="round" strokeLinejoin="round" />
                  </svg>
              }
            </button>
            <input ref={avatarInputRef} type="file" accept="image/*" className="hidden" onChange={handleAvatarChange} />
          </div>

          <div>
            <h2 className="text-[24px] font-bold text-[#220814]">
              {profile.firstName} {profile.lastName}
            </h2>
            <div className="mt-1 flex items-center gap-2">
              <span className="text-[13px] text-[#8a7c82]">{source.role}</span>
              <span className={`rounded px-2 py-0.5 text-[10px] font-medium ${statusBadge}`}>{statusLabel}</span>
            </div>
          </div>
        </div>

        {/* ── Two-column body ── */}
        <div className="flex flex-col md:flex-row gap-10">

          {/* ════ LEFT COLUMN ════ */}
          <div className="flex-1 min-w-0 space-y-8">

            {/* ── Profile Information ── */}
            <section>
              <div className="mb-4 flex items-center justify-between">
                <h3 className="text-[14px] font-semibold text-[#220814]">Profile Information</h3>
                {!isEditing && (
                  <button
                    type="button"
                    onClick={() => { setDraft(profile); setProfileError(null); setIsEditing(true) }}
                    className="text-[#8a7c82] hover:text-[#613d4e] transition-colors"
                  >
                    <PencilIcon />
                  </button>
                )}
              </div>

              {isEditing ? (
                <div className="space-y-4">
                  {profileError && (
                    <div className="rounded-[6px] bg-red-50 px-3 py-2 text-[12px] text-red-600">{profileError}</div>
                  )}

                  {([
                    ['First Name:',    'firstName', 'text'],
                    ['Last Name:',     'lastName',  'text'],
                    ['Phone number:',  'phone',     'tel'],
                    ['Email Address:', 'email',     'email'],
                  ] as const).map(([label, field, type]) => (
                    <div key={field}>
                      <label className="mb-1 block text-[12px] text-[#8a7c82]">{label}</label>
                      <input
                        type={type}
                        value={draft[field]}
                        disabled={field === 'email' || profileSaving}
                        onChange={(e) => setDraft((d) => ({ ...d, [field]: e.target.value }))}
                        className="h-10 w-full rounded-[8px] border border-[#D7D7D7] px-3 text-[12px] text-[#220814]
                          focus:outline-none focus:border-[#ef62a4] hover:border-[#ef62a4] transition-colors
                          disabled:bg-[#fafafa] disabled:text-[#8a7c82] disabled:cursor-not-allowed"
                      />
                      {field === 'email' && (
                        <p className="mt-0.5 text-[11px] text-[#8a7c82]">Contact support to change your email.</p>
                      )}
                    </div>
                  ))}

                  <div className="flex items-center gap-3 pt-1">
                    <button
                      type="button" onClick={handleProfileCancel} disabled={profileSaving}
                      className="flex h-8 w-[100px] items-center justify-center rounded-[8px] border border-[#e0dade] text-[12px] font-medium text-[#220814] hover:bg-[#f5f0f3] transition-colors disabled:opacity-50"
                    >
                      Cancel
                    </button>
                    <button
                      type="button" onClick={handleProfileSave} disabled={profileSaving}
                      className="flex h-8 w-[100px] items-center justify-center gap-1.5 rounded-[8px] bg-[#ef62a4] text-[12px] font-medium text-white hover:bg-[#e0558f] transition-colors disabled:opacity-60"
                    >
                      {profileSaving ? <><Spinner size={12} /> Saving…</> : 'Save'}
                    </button>
                  </div>
                </div>
              ) : (
                <div className="space-y-3 text-[13px]">
                  {([
                    ['First Name:',  profile.firstName],
                    ['Last Name:',   profile.lastName],
                    ['Phone number', profile.phone],
                    ['Email address', profile.email],
                  ] as const).map(([label, value]) => (
                    <div key={label} className="flex items-center gap-6">
                      <span className="w-[130px] shrink-0 text-[#8a7c82]">{label}</span>
                      <span className="text-[#220814]">{value || '—'}</span>
                    </div>
                  ))}
                </div>
              )}
            </section>

            {/* ── Login and Security ── */}
            <section>
              <h3 className="mb-4 text-[14px] font-semibold text-[#220814]">Login and Security</h3>

              <div className="flex flex-wrap items-center gap-6 text-[13px]">
                <span className="w-[130px] shrink-0 text-[#8a7c82]">Password:</span>
                <span className="tracking-widest text-[#220814] select-none">••••••••••••••••</span>
                <button
                  type="button"
                  onClick={() => { setPwOpen((v) => !v); setPwError(null); setPwForm({ current: '', next: '', confirm: '' }) }}
                  className="text-[12px] text-[#ef62a4] hover:underline transition-colors"
                >
                  {pwOpen ? 'Cancel' : 'Change password'}
                </button>
              </div>

              <p className="mt-3 max-w-xl text-[11px] leading-relaxed text-[#8a7c82]">
                Forgot your current password? We can email a secure reset link to{' '}
                <span className="font-medium text-[#613d4e]">{profile.email}</span>.
              </p>
              <button
                type="button"
                disabled={resetLinkSending}
                onClick={async () => {
                  setResetLinkSending(true)
                  try {
                    const msg = await requestPasswordResetForLoggedInAdmin()
                    showToast(msg)
                  } catch (e) {
                    showToast(e instanceof Error ? e.message : 'Could not send reset email', 'error')
                  } finally {
                    setResetLinkSending(false)
                  }
                }}
                className="mt-2 text-[12px] font-medium text-[#ef62a4] hover:underline disabled:opacity-50"
              >
                {resetLinkSending ? 'Sending…' : 'Email me a reset link'}
              </button>

              {pwOpen && (
                <div className="mt-4 space-y-3 rounded-[10px] border border-[#ebe7e9] bg-[#fafafa] p-4">
                  {pwError && (
                    <div className="rounded-[6px] bg-red-50 px-3 py-2 text-[12px] text-red-600">{pwError}</div>
                  )}

                  {([
                    ['current',  'Current password',  pwShow.current],
                    ['next',     'New password',       pwShow.next],
                    ['confirm',  'Confirm new password', pwShow.confirm],
                  ] as const).map(([field, label, visible]) => (
                    <div key={field}>
                      <label className="mb-1 block text-[12px] text-[#8a7c82]">{label}</label>
                      <div className="relative">
                        <input
                          type={visible ? 'text' : 'password'}
                          value={pwForm[field]}
                          disabled={pwSaving}
                          onChange={(e) => setPwForm((f) => ({ ...f, [field]: e.target.value }))}
                          placeholder={field === 'next' ? 'Min. 6 characters' : ''}
                          className="h-10 w-full rounded-[8px] border border-[#D7D7D7] pl-3 pr-10 text-[12px] text-[#220814]
                            focus:outline-none focus:border-[#ef62a4] hover:border-[#ef62a4] transition-colors disabled:opacity-60"
                        />
                        <button
                          type="button"
                          onClick={() => setPwShow((s) => ({ ...s, [field]: !s[field] }))}
                          className="absolute right-3 top-1/2 -translate-y-1/2 text-[#8a7c82] hover:text-[#220814]"
                        >
                          <EyeIcon open={visible} />
                        </button>
                      </div>
                    </div>
                  ))}

                  <div className="flex items-center gap-3 pt-1">
                    <button
                      type="button"
                      onClick={() => { setPwOpen(false); setPwError(null) }}
                      disabled={pwSaving}
                      className="flex h-8 w-[100px] items-center justify-center rounded-[8px] border border-[#e0dade] text-[12px] font-medium text-[#220814] hover:bg-[#f5f0f3] transition-colors disabled:opacity-50"
                    >
                      Cancel
                    </button>
                    <button
                      type="button" onClick={handlePasswordSave} disabled={pwSaving}
                      className="flex h-8 w-[120px] items-center justify-center gap-1.5 rounded-[8px] bg-[#ef62a4] text-[12px] font-medium text-white hover:bg-[#e0558f] transition-colors disabled:opacity-60"
                    >
                      {pwSaving ? <><Spinner size={12} /> Saving…</> : 'Update Password'}
                    </button>
                  </div>
                </div>
              )}
            </section>

            {/* ── Admin Access ── */}
            <section>
              <h3 className="mb-4 text-[14px] font-semibold text-[#220814]">Admin Access</h3>
              <div className="space-y-2.5 text-[13px]">
                {ACCESS_ROWS.map(({ label, key }) => (
                  <div key={label} className="flex items-center gap-6">
                    <span className="w-[130px] shrink-0 text-[#8a7c82]">{label}</span>
                    <span className={`text-[13px] font-medium ${getAccess(key) === 'Full Access' ? 'text-[#27ca40]' : 'text-[#8a7c82]'}`}>
                      {getAccess(key)}
                    </span>
                  </div>
                ))}
              </div>
              {source.role !== 'Super Admin' && (
                <p className="mt-3 text-[11px] text-[#8a7c82]">
                  Access permissions are managed by a Super Admin.
                </p>
              )}
            </section>
          </div>

          {/* ════ RIGHT COLUMN ════ */}
          <div className="w-[300px] shrink-0">
            <section>
              <div className="mb-4 flex items-center justify-between">
                <h3 className="text-[14px] font-semibold text-[#220814]">Email Alerts and Notifications</h3>
                {notifSaving && <Spinner size={13} />}
              </div>
              <div className="space-y-3">
                {notifItems.map(({ key, label }) => (
                  <div key={key} className="flex items-center gap-3">
                    <PinkCheck
                      checked={notifs[key]}
                      onChange={() => handleNotifToggle(key)}
                      disabled={notifSaving}
                    />
                    <span className="text-[13px] text-[#220814]">{label}</span>
                  </div>
                ))}
              </div>
            </section>
          </div>
        </div>
      </div>
    </>
  )
}
