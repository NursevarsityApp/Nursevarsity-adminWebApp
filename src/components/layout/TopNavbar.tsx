import notificationIcon from '../../assets/icons/notification.svg'
import { useAuth } from '../../context/AuthContext'

type TopNavbarProps = {
  onMenuClick: () => void
  onNotifClick: () => void
  unreadCount: number
}

export default function TopNavbar({ onMenuClick, onNotifClick, unreadCount }: TopNavbarProps) {
  const { currentAdmin } = useAuth()

  /* Build initials from name (fallback when avatar fails to load) */
  const initials = currentAdmin?.name
    ? currentAdmin.name
        .split(' ')
        .slice(0, 2)
        .map((w) => w[0])
        .join('')
        .toUpperCase()
    : 'NS'

  const displayName = currentAdmin?.name ?? 'Nursesugar'

  return (
    <header className="sticky top-0 z-20 h-16 border-b border-[#ebe7e9] bg-[#fafafa]/95 backdrop-blur">
      <div className="flex h-full items-center justify-between px-4 md:px-6">

        {/* Left — mobile hamburger */}
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={onMenuClick}
            className="inline-flex h-9 w-9 items-center justify-center text-[#613d4e] lg:hidden"
            aria-label="Open navigation menu"
          >
            <svg width="24" height="24" viewBox="0 0 24 24" fill="none">
              <path d="M3 7H21" stroke="#220814" strokeWidth="2" strokeLinecap="round" />
              <path d="M3 12H21" stroke="#220814" strokeWidth="2" strokeLinecap="round" />
              <path d="M3 17H21" stroke="#220814" strokeWidth="2" strokeLinecap="round" />
            </svg>
          </button>
        </div>

        {/* Right — profile + bell */}
        <div className="flex items-center gap-3">

          {/* Admin avatar + name */}
          <div className="hidden items-center gap-2.5 md:flex">
            {currentAdmin?.avatar ? (
              <img
                src={currentAdmin.avatar}
                alt={displayName}
                className="h-8 w-8 rounded-full object-cover ring-2 ring-[#ef62a4]/30"
                onError={(e) => {
                  /* fall back to initials on broken image */
                  const target = e.currentTarget
                  target.style.display = 'none'
                  const sib = target.nextElementSibling as HTMLElement | null
                  if (sib) sib.style.display = 'flex'
                }}
              />
            ) : null}

            {/* Initials fallback (also hidden by default when avatar loads) */}
            <span
              className="inline-flex h-8 w-8 items-center justify-center rounded-full bg-[#ef62a4] text-[11px] font-semibold text-white"
              style={{ display: currentAdmin?.avatar ? 'none' : 'flex' }}
            >
              {initials}
            </span>

            <span className="max-w-[140px] truncate text-[13px] font-medium text-[#220814]">
              {displayName}
            </span>
          </div>

          {/* Notification bell */}
          <button
            type="button"
            onClick={onNotifClick}
            className="relative inline-flex h-9 w-9 items-center justify-center text-[#613d4e] transition-colors hover:text-[#220814]"
            aria-label="Notifications"
          >
            <img src={notificationIcon} alt="" aria-hidden />

            {/* Unread badge */}
            {unreadCount > 0 && (
              <span className="absolute right-1 top-1 flex h-[16px] min-w-[16px] items-center justify-center rounded-full bg-[#ef62a4] px-[3px] text-[9px] font-bold leading-none text-white">
                {unreadCount > 99 ? '99+' : unreadCount}
              </span>
            )}
          </button>
        </div>
      </div>
    </header>
  )
}
