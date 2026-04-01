import { useState, type PropsWithChildren } from 'react'
import { Navigate, useLocation } from 'react-router-dom'
import { useAuth } from '../../context/AuthContext'
import {
  canAccessRoute,
  getFirstAccessibleSectionPath,
} from '../../utils/adminPermissions'
import Sidebar from './Sidebar'
import TopNavbar from './TopNavbar'
import NotificationPanel from './NotificationPanel'
import type { NotificationItem } from './NotificationPanel'

function RequireRouteAccess({ children }: PropsWithChildren) {
  const { currentAdmin } = useAuth()
  const location = useLocation()

  if (!currentAdmin) {
    return <>{children}</>
  }

  if (canAccessRoute(currentAdmin, location.pathname)) {
    return <>{children}</>
  }

  const fallback = getFirstAccessibleSectionPath(currentAdmin) ?? '/settings'
  return <Navigate to={fallback} replace />
}

/* Sample initial unread count — keep in sync with NotificationPanel's SAMPLE_NOTIFICATIONS */
const INITIAL_UNREAD = 3

export default function AdminLayout({ children }: PropsWithChildren) {
  const [isMobileMenuOpen,  setIsMobileMenuOpen]  = useState(false)
  const [isNotifOpen,       setIsNotifOpen]        = useState(false)
  const [unreadCount,       setUnreadCount]        = useState(INITIAL_UNREAD)

  /* Whenever the panel marks items read, re-sync the badge */
  const handleNotifRead = (items: NotificationItem[]) => {
    setUnreadCount(items.filter((n) => !n.isRead).length)
  }

  return (
    <div className="min-h-screen bg-white text-[#220814]">
      <div className="flex min-h-screen">

        {/* Desktop sidebar */}
        <div className="hidden lg:block">
          <Sidebar />
        </div>

        {/* Mobile sidebar overlay */}
        {isMobileMenuOpen && (
          <>
            <button
              type="button"
              aria-label="Close navigation menu"
              className="fixed inset-0 z-30 bg-black/30 lg:hidden"
              onClick={() => setIsMobileMenuOpen(false)}
            />
            <div className="fixed inset-y-0 left-0 z-40 w-64 lg:hidden">
              <Sidebar onItemClick={() => setIsMobileMenuOpen(false)} />
            </div>
          </>
        )}

        {/* Main content */}
        <div className="flex min-w-0 flex-1 flex-col">
          <TopNavbar
            onMenuClick={() => setIsMobileMenuOpen(true)}
            onNotifClick={() => setIsNotifOpen(true)}
            unreadCount={unreadCount}
          />
          <main className="flex-1 bg-white p-4 md:p-6">
            <RequireRouteAccess>{children}</RequireRouteAccess>
          </main>
        </div>
      </div>

      {/* Notification slide-in panel */}
      <NotificationPanel
        isOpen={isNotifOpen}
        onClose={() => setIsNotifOpen(false)}
        onItemsChange={handleNotifRead}
      />
    </div>
  )
}
