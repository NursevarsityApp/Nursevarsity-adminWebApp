import { useEffect, useRef, useState } from 'react'

export interface NotificationItem {
  id: string
  title: string
  description: string
  time: string
  isRead: boolean
  type: 'user' | 'system' | 'alert' | 'success'
}

const SAMPLE_NOTIFICATIONS: NotificationItem[] = [
  {
    id: '1', type: 'user', isRead: false,
    title: 'New user registered',
    description: 'Sarah Johnson just created an account and completed onboarding.',
    time: '2 min ago',
  },
  {
    id: '2', type: 'alert', isRead: false,
    title: 'Subscription payment failed',
    description: 'Payment for user mike@email.com failed. Retry required.',
    time: '18 min ago',
  },
  {
    id: '3', type: 'success', isRead: false,
    title: 'Daily Dose published',
    description: 'Today\'s Daily Dose "Pharmacology Basics" is now live.',
    time: '1 hr ago',
  },
  {
    id: '4', type: 'user', isRead: true,
    title: 'User account suspended',
    description: 'Admin Jill Hettinger suspended account #A2918.',
    time: '3 hrs ago',
  },
  {
    id: '5', type: 'system', isRead: true,
    title: 'System backup completed',
    description: 'Scheduled backup ran successfully at 03:00 AM UTC.',
    time: 'Yesterday',
  },
  {
    id: '6', type: 'alert', isRead: true,
    title: 'High lounge activity',
    description: 'Post "#4812 – NCLEX Prep Tips" received 300+ reactions.',
    time: 'Yesterday',
  },
  {
    id: '7', type: 'success', isRead: true,
    title: 'New question bank batch',
    description: '120 new questions were approved and added to the Question Bank.',
    time: '2 days ago',
  },
]

function NotifIcon({ type }: { type: NotificationItem['type'] }) {
  const base = 'flex h-9 w-9 shrink-0 items-center justify-center rounded-full'
  if (type === 'user')
    return (
      <div className={`${base} bg-[#fce7f3]`}>
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none">
          <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2" stroke="#ef62a4" strokeWidth="1.6" strokeLinecap="round" />
          <circle cx="12" cy="7" r="4" stroke="#ef62a4" strokeWidth="1.6" />
        </svg>
      </div>
    )
  if (type === 'alert')
    return (
      <div className={`${base} bg-[#fff3e0]`}>
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none">
          <path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z" stroke="#f59e0b" strokeWidth="1.6" />
          <path d="M12 9v4M12 17h.01" stroke="#f59e0b" strokeWidth="1.6" strokeLinecap="round" />
        </svg>
      </div>
    )
  if (type === 'success')
    return (
      <div className={`${base} bg-[#e8f5e9]`}>
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none">
          <path d="M22 11.08V12a10 10 0 1 1-5.93-9.14" stroke="#27ca40" strokeWidth="1.6" strokeLinecap="round" />
          <path d="M22 4L12 14.01l-3-3" stroke="#27ca40" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      </div>
    )
  return (
    <div className={`${base} bg-[#ede9fe]`}>
      <svg width="16" height="16" viewBox="0 0 24 24" fill="none">
        <circle cx="12" cy="12" r="10" stroke="#7c3aed" strokeWidth="1.6" />
        <path d="M12 8v4M12 16h.01" stroke="#7c3aed" strokeWidth="1.6" strokeLinecap="round" />
      </svg>
    </div>
  )
}

interface Props {
  isOpen: boolean
  onClose: () => void
  onItemsChange?: (items: NotificationItem[]) => void
}

export default function NotificationPanel({ isOpen, onClose, onItemsChange }: Props) {
  const [items, setItems] = useState(SAMPLE_NOTIFICATIONS)
  const panelRef = useRef<HTMLDivElement>(null)
  const unreadCount = items.filter((n) => !n.isRead).length

  /* Notify parent of badge changes */
  const updateItems = (next: NotificationItem[]) => {
    setItems(next)
    onItemsChange?.(next)
  }

  /* Close on Escape */
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose() }
    if (isOpen) document.addEventListener('keydown', onKey)
    return () => document.removeEventListener('keydown', onKey)
  }, [isOpen, onClose])

  /* Prevent body scroll when open */
  useEffect(() => {
    document.body.style.overflow = isOpen ? 'hidden' : ''
    return () => { document.body.style.overflow = '' }
  }, [isOpen])

  const markAllRead = () => updateItems(items.map((n) => ({ ...n, isRead: true })))
  const markRead   = (id: string) => updateItems(items.map((n) => n.id === id ? { ...n, isRead: true } : n))
  const dismiss    = (id: string) => updateItems(items.filter((n) => n.id !== id))

  const today     = items.filter((n) => ['min ago', 'hr ago'].some((s) => n.time.includes(s)))
  const yesterday = items.filter((n) => n.time === 'Yesterday')
  const earlier   = items.filter((n) => n.time.includes('days ago'))

  return (
    <>
      {/* Backdrop */}
      <div
        className={`fixed inset-0 z-40 bg-[#23191f]/30 transition-opacity duration-300
          ${isOpen ? 'opacity-100 pointer-events-auto' : 'opacity-0 pointer-events-none'}`}
        onClick={onClose}
      />

      {/* Slide-in panel */}
      <div
        ref={panelRef}
        className={`fixed right-0 top-0 z-50 flex h-full w-[360px] flex-col bg-white shadow-[-8px_0_32px_rgba(0,0,0,0.12)]
          transition-transform duration-300 ease-in-out
          ${isOpen ? 'translate-x-0' : 'translate-x-full'}`}
      >
        {/* Arrow tab on left edge (middle) */}
        <button
          type="button"
          onClick={onClose}
          aria-label="Close notifications"
          className="absolute left-0 top-1/2 z-10 flex h-[48px] w-[22px] -translate-x-full -translate-y-1/2
            items-center justify-center rounded-l-[6px] bg-white shadow-[-4px_0_10px_rgba(0,0,0,0.10)]"
        >
          <svg width="8" height="14" viewBox="0 0 8 14" fill="none">
            <path d="M7 1L1.5 7L7 13" stroke="#69324C" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        </button>

        {/* Header */}
        <div className="flex shrink-0 items-center justify-between border-b border-[#ebe7e9] px-5 py-4">
          <div className="flex items-center gap-2">
            <h3 className="text-[15px] font-semibold text-[#220814]">Notifications</h3>
            {unreadCount > 0 && (
              <span className="flex h-5 min-w-[20px] items-center justify-center rounded-full bg-[#ef62a4] px-1.5 text-[10px] font-semibold text-white">
                {unreadCount}
              </span>
            )}
          </div>
          <div className="flex items-center gap-3">
            {unreadCount > 0 && (
              <button
                type="button" onClick={markAllRead}
                className="text-[11px] text-[#ef62a4] hover:underline transition-colors"
              >
                Mark all read
              </button>
            )}
            <button
              type="button" onClick={onClose}
              className="text-[#8a7c82] hover:text-[#220814] transition-colors"
            >
              <svg width="18" height="18" viewBox="0 0 18 18" fill="none">
                <path d="M13.5 4.5L4.5 13.5M4.5 4.5l9 9" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
              </svg>
            </button>
          </div>
        </div>

        {/* Notification list */}
        <div className="flex-1 overflow-y-auto">
          {items.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-20 text-center">
              <svg width="48" height="48" viewBox="0 0 48 48" fill="none" className="mb-3 opacity-30">
                <path d="M24 4a6 6 0 0 0-6 6v1.27A14 14 0 0 0 10 24v6l-3 3v2h34v-2l-3-3v-6a14 14 0 0 0-8-12.73V10a6 6 0 0 0-6-6zm0 40a4 4 0 0 0 4-4H20a4 4 0 0 0 4 4z"
                  fill="#8a7c82" />
              </svg>
              <p className="text-[13px] text-[#8a7c82]">You're all caught up!</p>
            </div>
          ) : (
            <>
              {today.length > 0 && <Group label="Today" items={today} onRead={markRead} onDismiss={dismiss} />}
              {yesterday.length > 0 && <Group label="Yesterday" items={yesterday} onRead={markRead} onDismiss={dismiss} />}
              {earlier.length > 0 && <Group label="Earlier" items={earlier} onRead={markRead} onDismiss={dismiss} />}
            </>
          )}
          <div className="h-6" />
        </div>
      </div>
    </>
  )
}

function Group({
  label, items, onRead, onDismiss,
}: {
  label: string
  items: NotificationItem[]
  onRead: (id: string) => void
  onDismiss: (id: string) => void
}) {
  return (
    <div>
      <p className="sticky top-0 bg-white px-5 py-2 text-[11px] font-semibold uppercase tracking-wide text-[#8a7c82]">
        {label}
      </p>
      {items.map((n) => (
        <div
          key={n.id}
          onClick={() => onRead(n.id)}
          className={`group relative flex cursor-pointer gap-3 px-5 py-3.5 transition-colors hover:bg-[#fafafa]
            ${!n.isRead ? 'bg-[#fff5fa]' : ''}`}
        >
          <NotifIcon type={n.type} />

          <div className="min-w-0 flex-1">
            <p className={`text-[13px] leading-snug ${!n.isRead ? 'font-semibold text-[#220814]' : 'font-medium text-[#3d2530]'}`}>
              {n.title}
            </p>
            <p className="mt-0.5 text-[11px] leading-relaxed text-[#8a7c82]">{n.description}</p>
            <p className="mt-1 text-[10px] text-[#b0a3a8]">{n.time}</p>
          </div>

          {/* Unread dot */}
          {!n.isRead && (
            <span className="mt-1.5 h-2 w-2 shrink-0 rounded-full bg-[#ef62a4]" />
          )}

          {/* Dismiss × */}
          <button
            type="button"
            onClick={(e) => { e.stopPropagation(); onDismiss(n.id) }}
            className="absolute right-3 top-3 hidden rounded-full p-0.5 text-[#8a7c82]
              hover:bg-[#f0ecee] hover:text-[#220814] group-hover:flex"
          >
            <svg width="12" height="12" viewBox="0 0 12 12" fill="none">
              <path d="M9 3L3 9M3 3l6 6" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" />
            </svg>
          </button>
        </div>
      ))}
    </div>
  )
}
