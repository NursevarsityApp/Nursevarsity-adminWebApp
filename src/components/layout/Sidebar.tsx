import { useState } from 'react'
import { NavLink, useNavigate } from 'react-router-dom'
import { useAuth } from '../../context/AuthContext'
import {
  isSuperAdmin,
  normalizePermissions,
} from '../../utils/adminPermissions'
import type { Admin, AdminPermissions } from '../../types/admin'
import adminsIcon from '../../assets/icons/admins.svg'
import adminsActiveIcon from '../../assets/icons/adminsActive.svg'
import dailyDoseIcon from '../../assets/icons/dailyDose.svg'
import dailyDoseActiveIcon from '../../assets/icons/dailyDoseActive.svg'
import loungeIcon from '../../assets/icons/lounge.svg'
import loungeActiveIcon from '../../assets/icons/loungeActive.svg'
import overviewIcon from '../../assets/icons/overView.svg'
import overviewActiveIcon from '../../assets/icons/overViewActive.svg'
import questionBankIcon from '../../assets/icons/questionBank.svg'
import questionBankActiveIcon from '../../assets/icons/questionBankActive.svg'
import settingsIcon from '../../assets/icons/settings.svg'
import settingsActiveIcon from '../../assets/icons/settingsActive.svg'
import storiesIcon from '../../assets/icons/stories.svg'
import storiesActiveIcon from '../../assets/icons/storiesActive.svg'
import studyMaterialIcon from '../../assets/icons/studyMaterial.svg'
import studyMaterialActiveIcon from '../../assets/icons/studyMaterialActive.svg'
import subscriptionIcon from '../../assets/icons/subscription.svg'
import subscriptionActiveIcon from '../../assets/icons/subscriptionActive.svg'
// import supportIcon from '../../assets/icons/support.svg'
// import supportActiveIcon from '../../assets/icons/supportActive.svg'
import usersIcon from '../../assets/icons/users.svg'
import usersActiveIcon from '../../assets/icons/usersActive.svg'
import logoName from '../../assets/svgs/logoName.svg'
import logOutIcon from '../../assets/icons/logOut.svg'

type SidebarItem = {
  label: string
  path: string
  icon: string
  activeIcon: string
  /** Section access (ignored for Super Admin). Omit for items everyone signed-in may see. */
  permission?: keyof AdminPermissions
  superAdminOnly?: boolean
}

type SidebarProps = {
  onItemClick?: () => void
}

const sidebarItems: SidebarItem[] = [
  { label: 'Overview', path: '/dashboard', icon: overviewIcon, activeIcon: overviewActiveIcon, permission: 'dashboard' },
  { label: 'Users', path: '/users', icon: usersIcon, activeIcon: usersActiveIcon, permission: 'users' },
  { label: 'Daily Dose', path: '/daily-dose', icon: dailyDoseIcon, activeIcon: dailyDoseActiveIcon, permission: 'dailyDose' },
  { label: 'Question Bank', path: '/question-bank', icon: questionBankIcon, activeIcon: questionBankActiveIcon, permission: 'questionBank' },
  { label: 'Study Material', path: '/study-material', icon: studyMaterialIcon, activeIcon: studyMaterialActiveIcon, permission: 'studyMaterial' },
  { label: 'Lounge', path: '/lounge', icon: loungeIcon, activeIcon: loungeActiveIcon, permission: 'lounge' },
  { label: 'Subscriptions', path: '/subscriptions', icon: subscriptionIcon, activeIcon: subscriptionActiveIcon, permission: 'subscriptions' },
  { label: 'Stories & Update', path: '/stories', icon: storiesIcon, activeIcon: storiesActiveIcon, permission: 'storiesUpdate' },
  // { label: 'Support', path: '/support', icon: supportIcon, activeIcon: supportActiveIcon, permission: 'support' },
  { label: 'Admins', path: '/admins', icon: adminsIcon, activeIcon: adminsActiveIcon, superAdminOnly: true },
  { label: 'Account Settings', path: '/settings', icon: settingsIcon, activeIcon: settingsActiveIcon },
]

function visibleSidebarItems(admin: Admin | null): SidebarItem[] {
  if (!admin) return []
  if (isSuperAdmin(admin)) return sidebarItems
  const p = normalizePermissions(admin)
  return sidebarItems.filter((item) => {
    if (item.superAdminOnly) return false
    if (!item.permission) return true
    return p[item.permission]
  })
}

export default function Sidebar({ onItemClick }: SidebarProps) {
  const navigate = useNavigate()
  const { currentAdmin, logout } = useAuth()
  const items = visibleSidebarItems(currentAdmin)
  const [signingOut, setSigningOut] = useState(false)

  const handleSignOut = async () => {
    if (signingOut) return
    setSigningOut(true)
    try {
      onItemClick?.()
      await logout()
      navigate('/login', { replace: true })
    } finally {
      setSigningOut(false)
    }
  }

  return (
    <aside className="flex h-full w-56 flex-col border-r border-[#ebe7e9] bg-[#fafafa]">
      <div className="flex h-16 items-center px-6">
        <img src={logoName} alt="NurseVarsity" className="h-6 w-auto" />
      </div>

      <nav className="flex-1 space-y-2 overflow-y-auto px-3 pb-4 pt-2">
        {items.map((item) => (
          <NavLink
            key={item.label}
            to={item.path}
            onClick={onItemClick}
            className={({ isActive }) =>
              `flex h-10 items-center gap-3 rounded-lg px-4 text-sm transition-colors ${
                isActive
                  ? 'bg-[#ffeff7] font-medium text-[#220814]'
                  : 'text-[#613d4e] hover:bg-[#f7f3f5]'
              }`
            }
          >
            {({ isActive }) => (
              <>
                <img
                  src={isActive ? item.activeIcon : item.icon}
                  alt=""
                  aria-hidden
                  className="h-5 w-5 shrink-0"
                />
                <span>{item.label}</span>
              </>
            )}
          </NavLink>
        ))}
      </nav>

      <button
        type="button"
        onClick={() => void handleSignOut()}
        disabled={signingOut}
        className="m-3 flex h-10 items-center gap-3 rounded-lg px-4 text-sm text-[#613d4e] hover:bg-[#f7f3f5] disabled:opacity-60"
      >
        <img src={logOutIcon} alt="" aria-hidden className="h-5 w-5 shrink-0" />
        <span>{signingOut ? 'Signing out…' : 'Sign Out'}</span>
      </button>
    </aside>
  )
}
