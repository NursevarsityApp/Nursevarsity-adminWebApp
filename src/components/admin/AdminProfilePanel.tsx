import type { Admin } from '../../types/admin'
import type { AdminPermissions } from '../../types/admin'

interface Props {
  admin: Admin
  onClose: () => void
  onSuspend: () => void
  onReactivate: () => void
  onDelete: () => void
}

export default function AdminProfilePanel({ admin, onClose, onSuspend, onReactivate, onDelete }: Props) {
  const username = `@${admin.name.toLowerCase().replace(/\s+/g, '').replace(/[^a-z0-9]/g, '')}`

  const accessItems: Array<{ label: string; key: keyof AdminPermissions | null }> = [
    { label: 'All Access', key: null },
    { label: 'Users', key: 'users' },
    { label: 'Daily Dose', key: 'dailyDose' },
    { label: 'Question Bank', key: 'questionBank' },
    { label: 'Study Material', key: 'studyMaterial' },
    { label: 'Lounge', key: 'lounge' },
    { label: 'Subscriptions', key: 'subscriptions' },
    { label: 'Stories & Update', key: 'storiesUpdate' },
    { label: 'Support', key: 'support' },
  ]

  const getAccess = (key: keyof AdminPermissions | null): string => {
    if (key === null) {
      const all = Object.values(admin.permissions).every(Boolean)
      const none = Object.values(admin.permissions).every((v) => !v)
      if (all) return 'Full Access'
      if (none) return 'Restricted'
      return 'Partial'
    }
    return admin.permissions[key] ? 'Full Access' : 'Restricted'
  }

  return (
    <>
      {/* Backdrop */}
      <div
        className="fixed inset-0 z-40 bg-[#23191f]/40"
        onClick={onClose}
      />

      {/* Slide-in panel */}
      <div className="fixed right-0 top-0 z-50 flex h-full w-[350px] flex-col bg-white shadow-[-8px_0_32px_rgba(0,0,0,0.14)]">

        {/* ── Arrow tab at the vertical middle of the left edge ── */}
        <button
          type="button"
          onClick={onClose}
          aria-label="Close panel"
          className="absolute left-0 top-1/2 z-10 flex h-[48px] w-[22px] -translate-x-full -translate-y-1/2 items-center justify-center rounded-l-[6px] bg-white shadow-[-4px_0_10px_rgba(0,0,0,0.12)]"
        >
          {/* Left-pointing chevron — indicates "collapse" */}
          <svg width="9" height="15" viewBox="0 0 9 15" fill="none">
            <path d="M7.5 1.5L2 7.5L7.5 13.5" stroke="#69324C" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        </button>

        {/* ── Header ── */}
        <div className="shrink-0 border-b border-[#e8e3e6] px-5 py-4">
          <h3 className="text-[14px] font-semibold text-[#220814]">Admin Profile</h3>
        </div>

        {/* ── Scrollable body ── */}
        <div className="flex-1 overflow-y-auto">

          {/* Avatar + name + actions */}
          <div className="flex gap-4 px-5 py-5">
            {/* Avatar with edit button */}
            <div className="relative shrink-0">
              <img
                src={admin.avatar}
                alt={admin.name}
                className="h-[80px] w-[80px] rounded-full object-cover"
              />
              <button
                type="button"
                className="absolute bottom-0.5 right-0.5 flex h-[26px] w-[26px] items-center justify-center rounded-full bg-[#ef62a4] shadow-md"
              >
                <svg width="12" height="12" viewBox="0 0 14 14" fill="none">
                  <path
                    d="M10 1.5a1.414 1.414 0 0 1 2 2L4 11.5l-3 .5.5-3L10 1.5Z"
                    stroke="white"
                    strokeWidth="1.3"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                </svg>
              </button>
            </div>

            {/* Name / role / status / actions */}
            <div className="min-w-0 flex-1">
              <p className="truncate text-[15px] font-semibold text-[#220814]">{admin.name}</p>
              <div className="mt-0.5 flex items-center gap-2">
                <span className="text-[11px] text-[#8a7c82]">{admin.role}</span>
                <span
                  className={`rounded px-1.5 py-0.5 text-[8px] font-medium text-white ${
                    admin.status === 'Online'
                      ? 'bg-[#3eaf3f]'
                      : admin.status === 'Suspended'
                      ? 'bg-[#ff2727]'
                      : 'bg-[#8a7c82]'
                  }`}
                >
                  {admin.status}
                </span>
              </div>

              {/* Action row */}
              <div className="mt-3 flex items-center gap-2">
                {/* Email */}
                <button type="button" className="text-[#69324c] hover:opacity-70 transition-opacity" title="Send email">
                <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none">
  <path d="M3 4.5C2.17031 4.5 1.5 5.17031 1.5 6V7.87031L10.6688 14.5922C11.4609 15.1734 12.5391 15.1734 13.3312 14.5922L22.5 7.87031V6C22.5 5.17031 21.8297 4.5 21 4.5H3ZM1.5 9.73125V18C1.5 18.8297 2.17031 19.5 3 19.5H21C21.8297 19.5 22.5 18.8297 22.5 18V9.73125L14.2172 15.8016C12.8953 16.7672 11.1 16.7672 9.78281 15.8016L1.5 9.73125ZM0 6C0 4.34531 1.34531 3 3 3H21C22.6547 3 24 4.34531 24 6V18C24 19.6547 22.6547 21 21 21H3C1.34531 21 0 19.6547 0 18V6Z" fill="#69324C"/>
</svg>
                </button>

                {/* Suspend / Reactivate */}
                {admin.status === 'Suspended' ? (
                  <button type="button" onClick={onReactivate} className="hover:opacity-70 transition-opacity" title="Reactivate">
                    <svg width="18" height="18" viewBox="0 0 24 24" fill="none">
                      <path d="M12 1.5C14.79 1.5 17.46 2.61 19.42 4.58C21.39 6.54 22.5 9.22 22.5 12C22.5 14.78 21.39 17.46 19.42 19.42C17.46 21.39 14.79 22.5 12 22.5C9.22 22.5 6.54 21.39 4.58 19.42C2.61 17.46 1.5 14.78 1.5 12C1.5 9.22 2.61 6.54 4.58 4.58C6.54 2.61 9.22 1.5 12 1.5ZM12 24C15.18 24 18.23 22.74 20.49 20.49C22.74 18.23 24 15.18 24 12C24 8.82 22.74 5.77 20.49 3.51C18.23 1.26 15.18 0 12 0C8.82 0 5.77 1.26 3.51 3.51C1.26 5.77 0 8.82 0 12C0 15.18 1.26 18.23 3.51 20.49C5.77 22.74 8.82 24 12 24ZM15.41 12L9.75 15.45V8.54L15.41 12Z" fill="#27CA40" />
                    </svg>
                  </button>
                ) : (
                  <button type="button" onClick={onSuspend} className="hover:opacity-70 transition-opacity" title="Suspend">
                    <svg width="18" height="18" viewBox="0 0 24 24" fill="none">
                      <path d="M5 19L19 5" stroke="#69324C" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
                      <path d="M12 2C6.48 2 2 6.48 2 12C2 17.52 6.48 22 12 22C17.52 22 22 17.52 22 12C22 6.48 17.52 2 12 2Z" stroke="#69324C" strokeWidth="1.5" />
                    </svg>
                  </button>
                )}

                {/* Delete */}
                <button type="button" onClick={onDelete} className="hover:opacity-70 transition-opacity" title="Delete">
                  <svg width="18" height="18" viewBox="0 0 24 24" fill="none">
                    <path d="M9 3H15M3 6H21M19 6L18.3 16.52C18.19 18.1 18.14 18.89 17.8 19.49C17.5 20.01 17.05 20.44 16.5 20.7C15.88 21 15.09 21 13.51 21H10.49C8.91 21 8.12 21 7.5 20.7C6.95 20.44 6.5 20.01 6.2 19.49C5.86 18.89 5.81 18.1 5.7 16.52L5 6" stroke="#C80F0F" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
                  </svg>
                </button>
              </div>
            </div>
          </div>

          {/* ── Divider ── */}
          <div className="mx-5 h-px bg-[#e8e3e6]" />

          {/* ── Info rows ── */}
          <div className="space-y-3 px-5 py-4">
            {[
              ['Admin Username', username],
              ['Phone number', admin.phone],
              ['Email address', admin.email],
              ['Admin since', 'Fri. Aug 18, 2023 | 03:32:34 GMT+0100'],
            ].map(([label, value]) => (
              <div key={label} className="flex justify-between gap-3 text-[11px]">
                <span className="shrink-0 text-[#8a7c82]">{label}</span>
                <span className="break-all text-right text-[#220814]">{value}</span>
              </div>
            ))}
          </div>

          {/* ── Divider ── */}
          <div className="mx-5 h-px bg-[#e8e3e6]" />

          {/* ── Account Activities ── */}
          <div className="px-5 py-4">
            <p className="mb-3 text-[12px] font-semibold text-[#220814]">Account Activities</p>
            <div className="space-y-2.5 text-[11px]">
              <div className="flex items-center justify-between">
                <span className="text-[#8a7c82]">Status</span>
                <span
                  className={
                    admin.status === 'Online'
                      ? 'text-[#3eaf3f]'
                      : admin.status === 'Suspended'
                      ? 'text-[#ff2727]'
                      : 'text-[#8a7c82]'
                  }
                >
                  {admin.status === 'Online' ? 'Active' : admin.status}
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-[#8a7c82]">Last logged in</span>
                <span className="text-[#220814]">December 4th 2024 • 05:05 PM</span>
              </div>
            </div>
          </div>

          {/* ── Divider ── */}
          <div className="mx-5 h-px bg-[#e8e3e6]" />

          {/* ── Admin Access ── */}
          <div className="px-5 py-4">
            <p className="mb-3 text-[12px] font-semibold text-[#220814]">Admin Access</p>
            <div className="space-y-2.5 text-[11px]">
              {accessItems.map(({ label, key }) => {
                const val = getAccess(key)
                return (
                  <div key={label} className="flex items-center justify-between">
                    <span className="text-[#8a7c82]">{label}</span>
                    <button
                      type="button"
                      className="flex items-center gap-0.5 text-[#220814] hover:text-[#613d4e]"
                    >
                      {val}
                      <svg width="10" height="10" viewBox="0 0 12 12" fill="none">
                        <path d="M3 4.5L6 7.5L9 4.5" stroke="#8a7c82" strokeWidth="1.2" strokeLinecap="round" strokeLinejoin="round" />
                      </svg>
                    </button>
                  </div>
                )
              })}
            </div>
          </div>

          {/* bottom padding */}
          <div className="h-6" />
        </div>
      </div>
    </>
  )
}
