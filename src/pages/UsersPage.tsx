import React, { Fragment, useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { NavLink, useNavigate, useParams } from 'react-router-dom'
import Button from '../components/common/Button'
import Input from '../components/common/Input'
import Modal from '../components/common/Modal'
import { chartValuesPrimary, chartValuesSecondary } from '../data/usersData'
import type { UserRecord, UserSegment } from '../types/users'
import { Divider, StatRow } from '../components/common/Stat'
import { useUsers } from '../context/UsersContext'
import { fetchUserHistory } from '../api/subscriptionsApi'
import type { ApiSubscriber } from '../api/subscriptionsApi'
import backArrow from '../assets/icons/backArrow.svg'
import filter from '../assets/icons/filter.svg'
import search from '../assets/icons/search.svg'
import folderLibrary from '../assets/icons/folderLibrary.svg'
import folderLibraryActive from '../assets/icons/folderLibraryActive.svg'
import exportIcon from '../assets/icons/export.svg'
import editIcon from '../assets/icons/edit.svg'
import alertIcon from '../assets/icons/alert.svg'
import cameraIcon from '../assets/icons/camera.svg'

/* ── viewport hook ── */
function useIsDesktop(bp = 768) {
  const [ok, setOk] = useState(() => (typeof window !== 'undefined' ? window.innerWidth >= bp : true))
  useEffect(() => {
    const check = () => setOk(window.innerWidth >= bp)
    window.addEventListener('resize', check)
    return () => window.removeEventListener('resize', check)
  }, [bp])
  return ok
}

/* ── Toast ── */
type ToastType = 'success' | 'error' | 'info'
interface ToastMsg { id: number; type: ToastType; text: string }
function Toast({ toasts, onDismiss }: { toasts: ToastMsg[]; onDismiss: (id: number) => void }) {
  return (
    <div className="fixed bottom-6 right-6 z-200 flex flex-col gap-2">
      {toasts.map((t) => (
        <div key={t.id}
          className={`flex items-center gap-3 rounded-[10px] px-4 py-3 text-[13px] font-medium text-white shadow-lg
            ${t.type === 'success' ? 'bg-[#22c55e]' : t.type === 'error' ? 'bg-[#ef4444]' : 'bg-[#6366f1]'}`}>
          <span>{t.text}</span>
          <button type="button" onClick={() => onDismiss(t.id)} className="ml-2 opacity-70 hover:opacity-100">
            <svg width="12" height="12" viewBox="0 0 14 14" fill="none">
              <path d="M1 1L13 13M1 13L13 1" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
            </svg>
          </button>
        </div>
      ))}
    </div>
  )
}

/* ── Spinner ── */
function Spinner({ size = 5 }: { size?: number }) {
  return (
    <svg className={`h-${size} w-${size} animate-spin text-[#ef62a4]`} viewBox="0 0 24 24" fill="none">
      <circle cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="3" strokeDasharray="32" strokeDashoffset="12" />
    </svg>
  )
}

/* ── Segment tabs ── */
const TABS: Array<{ key: UserSegment; label: string }> = [
  { key: 'all',           label: 'All Users'    },
  { key: 'basic',         label: 'Basic Users'  },
  { key: 'enhanced',      label: 'Enhance Users'},
  { key: 'comprehensive', label: 'Comprehensive'},
]

const OVERVIEW_BADGE: Record<string, string> = {
  Basic:         'bg-[#f2f2f2] text-[#613d4e]',
  Enhanced:      'bg-[#e7faef] text-[#2a9f47]',
  Comprehensive: 'bg-[#ffeef6] text-[#ef62a4]',
}

const TIME_INTERVALS = ['1D', '5D', '1M', '6M', '1Y', '5Y', 'MAX']
const X_LABELS = ['03:00 AM', '07:00 AM', '11:00 AM', '03:00 PM', '07:00 PM', '11:00 PM']
const Y_LABELS = ['1M', '800k', '600k', '400k', '200k', '0']

/* ── helpers ── */
function subBadge(v: string) {
  if (v === 'Basic')   return 'bg-[#f1eff0] text-[#613d4e]'
  if (v === 'Enhanced') return 'bg-[#bdeed4] text-[#1f8b52]'
  return 'bg-[#f8d9ea] text-[#8e4f70]'
}
function historyBg(plan: string, isCurrent?: boolean) {
  if (isCurrent) return 'border border-[#ef62a4] bg-[#fce0ed]'
  if (plan.toLowerCase().includes('enhanced')) return 'bg-[#d4f8e5]'
  if (plan.toLowerCase().includes('basic'))    return 'bg-[#f0edf0]'
  return 'bg-[#fce0ed]'
}

function fmtDate(iso: string) {
  if (!iso) return '—'
  return new Date(iso).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })
}

/* ── tiny SVG icons ── */
const DlIcon = () => (
  <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
    <path d="M8 2v8M5 7l3 3 3-3" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" strokeLinejoin="round" />
    <path d="M3 13h10" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" />
  </svg>
)
const ChevronDown = ({ className = '' }: { className?: string }) => (
  <svg width="14" height="14" viewBox="0 0 14 14" fill="none" className={className}>
    <path d="M3 5l4 4 4-4" stroke="#AC9BA3" strokeWidth="1.2" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
)
const CloseBtn = ({ onClick }: { onClick: () => void }) => (
  <button type="button" onClick={onClick}
    className="flex h-7 w-7 items-center justify-center rounded-full text-[20px] leading-none text-[#ac9ba3] transition-colors hover:bg-[#f5f0f3] hover:text-[#613d4e]">
    ×
  </button>
)

/* ── LineGraph ── */
function LineGraph({ primary, secondary }: { primary: number[]; secondary: number[] }) {
  const pts = (vs: number[], w: number, h: number) => {
    const mx = Math.max(...vs), mn = Math.min(...vs), r = mx - mn || 1
    return vs.map((v, i) => `${(i / (vs.length - 1)) * w},${h - ((v - mn) / r) * h}`).join(' ')
  }
  return (
    <div className="mt-2 flex gap-1">
      <div className="flex w-10 flex-col justify-between pb-5 text-right text-[9px] text-[#ac9ba3]">
        {Y_LABELS.map((l) => <span key={l}>{l}</span>)}
      </div>
      <div className="min-w-0 flex-1">
        <svg viewBox="0 0 100 50" className="h-44 w-full">
          <polyline fill="none" stroke="#ef62a4" strokeWidth="1.2" points={pts(primary, 100, 45)} />
          <polyline fill="none" stroke="#b4afb3" strokeWidth="1.2" points={pts(secondary, 100, 45)} />
        </svg>
        <div className="mt-1 flex justify-between text-[8px] text-[#ac9ba3]">
          {X_LABELS.map((l) => <span key={l}>{l}</span>)}
        </div>
      </div>
    </div>
  )
}

/* ─────────────────────────────────────────────────
   PROFILE CARD  (right panel in all overlay views)
   ───────────────────────────────────────────────── */
function ProfileCard({
  user, onClose, onEdit, onHistory,
}: {
  user: UserRecord; onClose: () => void; onEdit: () => void; onHistory: () => void
}) {
  const [imgErr, setImgErr] = useState(false)
  const fields: [string, string][] = [
    ['User ID',          user.id],
    ['User type',        user.userType],
    ['Username',         user.username],
    ['Gender',           user.gender],
    ['Phone number',     user.phoneNumber || '—'],
    ['Email address',    user.email],
    ['Location',         user.location || '—'],
    ['Educational Level',user.educationLevel || '—'],
    ['User since',       user.joinedAt],
  ]
  return (
    <div className="flex w-[388px] shrink-0 flex-col overflow-hidden rounded-[12px] border border-[#e0dade] bg-white shadow-[0_8px_40px_rgba(0,0,0,0.18)]">
      {/* header */}
      <div className="flex h-[72px] shrink-0 items-center justify-between border-b border-[#e0dade] px-5">
        <div className="flex items-center gap-3">
          {imgErr || !user.imageUrl ? (
            <div className="flex h-12 w-12 items-center justify-center rounded-full bg-[#ef62a4] text-[14px] font-bold text-white">
              {user.name.charAt(0).toUpperCase()}
            </div>
          ) : (
            <img src={user.imageUrl} alt={user.name}
              onError={() => setImgErr(true)}
              className="h-12 w-12 rounded-full object-cover" />
          )}
          <div>
            <p className="text-[15px] font-semibold leading-tight text-[#220814]">{user.name}</p>
            <div className="flex items-center gap-2">
              <p className="text-[11px] text-[#8a7c82]">{user.accountStatus}</p>
              {user.isDeleted && (
                <span className="rounded-full bg-[#fee2e2] px-2 py-0.5 text-[9px] font-semibold text-[#ef4444]">Deleted</span>
              )}
            </div>
          </div>
        </div>
        <div className="flex items-center gap-1 text-[#ac9ba3]">
          <button type="button" className="hover:text-[#613d4e]"><DlIcon /></button>
          <CloseBtn onClick={onClose} />
        </div>
      </div>

      {/* body */}
      <div className="overflow-y-auto p-5">
        {/* Account Info */}
        <div className="mb-5">
          <div className="mb-3 flex items-start justify-between">
            <div>
              <p className="text-[13px] font-semibold text-[#220814]">Account Info</p>
              <p className="mt-0.5 text-[10px] text-[#8a7c82]">User registration info</p>
            </div>
            {!user.isDeleted && (
              <button type="button" onClick={onEdit} className="mt-0.5 shrink-0 text-[#8a7c82] hover:text-[#613d4e]">
                <img src={editIcon} alt="edit" className="h-4 w-4" />
              </button>
            )}
          </div>
          <dl className="space-y-[9px] text-[11px]">
            {fields.map(([label, val]) => (
              <div key={label} className="flex justify-between gap-4">
                <dt className="shrink-0 text-[#8a7c82]">{label}</dt>
                <dd className="max-w-[220px] break-all text-right text-[#220814]">{val}</dd>
              </div>
            ))}
          </dl>
        </div>

        {/* divider */}
        <div className="mb-5 h-px bg-[#e8e3e6]" />

        {/* Account Activities */}
        <div>
          <div className="mb-3">
            <p className="text-[13px] font-semibold text-[#220814]">Account Activities</p>
            <p className="mt-0.5 text-[10px] text-[#8a7c82]">User activity and account dynamics</p>
          </div>
          <div className="space-y-[10px] text-[11px]">
            <div className="flex items-center justify-between">
              <span className="text-[#8a7c82]">Current subscription</span>
              <div className="flex items-center gap-2">
                <span className="rounded-[4px] bg-[#fce0ed] px-2 py-0.5 text-[10px] text-[#69324c]">{user.subscription}</span>
                <button type="button" className="text-[10px] text-[#ef62a4] hover:underline" onClick={onHistory}>
                  View history
                </button>
              </div>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-[#8a7c82]">Account status</span>
              <span className={user.isDeleted ? 'text-[#ef4444]' : user.status === 'online' ? 'text-[#3eaf3f]' : 'text-[#8a7c82]'}>
                {user.isDeleted ? 'Deleted' : user.accountStatus}
              </span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-[#8a7c82]">Online status</span>
              <div className="flex items-center gap-1.5">
                <span className={`h-2 w-2 rounded-full ${user.status === 'online' ? 'bg-[#3eaf3f]' : 'bg-[#d0c9cd]'}`} />
                <span className="text-[#220814] capitalize">{user.status}</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}

/* ─────────────────────────────────────────────────
   CENTER TOGGLE PAIR
   ───────────────────────────────────────────────── */
function TogglePair({
  active, onChange,
}: {
  active: 'subscription' | 'insights'; onChange: (v: 'subscription' | 'insights') => void
}) {
  const isSub = active === 'subscription'
  const isIns = active === 'insights'
  return (
    <div className="flex shrink-0 items-center gap-2">
      <button type="button"
        className="flex h-8 w-8 items-center justify-center rounded-[6px] border border-[#d7d7d7] bg-white text-sm text-[#613d4e] shadow-sm hover:bg-[#f5f0f3]">
        «
      </button>
      <div className="flex flex-col gap-3">
        <button type="button" onClick={() => onChange('subscription')}
          className={`flex h-[108px] w-[130px] flex-col items-center justify-center gap-2 rounded-[10px] border-2 text-[11px] font-medium transition-colors ${
            isSub ? 'border-[#ef62a4] bg-[#fce0ed] text-[#220814]' : 'border-[#e0dade] bg-white text-[#8a7c82] hover:border-[#efcde0]'
          }`}>
          <svg width="28" height="28" viewBox="0 0 28 28" fill="none">
            <rect x="5" y="3" width="18" height="22" rx="2" stroke={isSub ? '#ef62a4' : '#ac9ba3'} strokeWidth="1.5" />
            <line x1="9" y1="9" x2="19" y2="9" stroke={isSub ? '#ef62a4' : '#ac9ba3'} strokeWidth="1.3" strokeLinecap="round" />
            <line x1="9" y1="13" x2="19" y2="13" stroke={isSub ? '#ef62a4' : '#ac9ba3'} strokeWidth="1.3" strokeLinecap="round" />
            <line x1="9" y1="17" x2="15" y2="17" stroke={isSub ? '#ef62a4' : '#ac9ba3'} strokeWidth="1.3" strokeLinecap="round" />
          </svg>
          <span className="text-center leading-tight">Subscription<br />history</span>
        </button>
        <button type="button" onClick={() => onChange('insights')}
          className={`flex h-[108px] w-[130px] flex-col items-center justify-center gap-2 rounded-[10px] border-2 text-[11px] font-medium transition-colors ${
            isIns ? 'border-[#ef62a4] bg-[#fce0ed] text-[#220814]' : 'border-[#e0dade] bg-white text-[#8a7c82] hover:border-[#efcde0]'
          }`}>
          <svg width="28" height="28" viewBox="0 0 28 28" fill="none">
            <polyline points="4,22 10,14 16,17 24,7" stroke={isIns ? '#ef62a4' : '#ac9ba3'} strokeWidth="1.5" fill="none" strokeLinecap="round" strokeLinejoin="round" />
            <polyline points="20,7 24,7 24,11" stroke={isIns ? '#ef62a4' : '#ac9ba3'} strokeWidth="1.5" fill="none" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
          <span className="text-center leading-tight">Usage<br />Insights</span>
        </button>
      </div>
      <button type="button"
        className="flex h-8 w-8 items-center justify-center rounded-[6px] border border-[#d7d7d7] bg-white text-sm text-[#613d4e] shadow-sm hover:bg-[#f5f0f3]">
        »
      </button>
    </div>
  )
}

/* ═══════════════════════════════════════
   MAIN PAGE
   ═══════════════════════════════════════ */
export default function UsersPage() {
  const navigate = useNavigate()
  const { segment } = useParams<{ segment?: string }>()
  const isDesktop = useIsDesktop(768)
  const isXL      = useIsDesktop(1280)

  const {
    users, total, totalPages,
    stats, isLoading, isLoadingStats, error,
    filters, setFilters,
    refreshUsers, refreshStats,
    deleteUser, restoreUser, updateUser,
  } = useUsers()

  /* ── toasts ── */
  const [toasts, setToasts] = useState<ToastMsg[]>([])
  const addToast = useCallback((type: ToastType, text: string) => {
    const id = Date.now()
    setToasts((prev) => [...prev, { id, type, text }])
    setTimeout(() => setToasts((prev) => prev.filter((t) => t.id !== id)), 4000)
  }, [])
  const dismissToast = (id: number) => setToasts((prev) => prev.filter((t) => t.id !== id))

  /* ── sync segment from URL → context filter ── */
  const activeSeg: UserSegment = useMemo(() => {
    if (segment === 'basic' || segment === 'enhanced' || segment === 'comprehensive') return segment
    return 'all'
  }, [segment])

  useEffect(() => {
    setFilters({ segment: activeSeg })
  }, [activeSeg, setFilters])

  const isOverview = !segment

  /* ── user panel state ── */
  const [expandedId,     setExpandedId]     = useState<string | null>(null)
  const [selectedUser,   setSelectedUser]   = useState<UserRecord | null>(null)
  const [view,           setView]           = useState<'closed' | 'details' | 'subscription' | 'insights' | 'edit'>('closed')
  const [showDeleteModal,setShowDeleteModal]= useState(false)
  const [isDeleting,     setIsDeleting]     = useState(false)
  const [isSaving,       setIsSaving]       = useState(false)
  const [activeInterval, setActiveInterval] = useState('1D')

  /* ── subscription history for selected user ── */
  const [subHistory,     setSubHistory]     = useState<ApiSubscriber[]>([])
  const [loadingHistory, setLoadingHistory] = useState(false)

  /* ── edit form draft ── */
  const [draft, setDraft] = useState({
    firstName: '', lastName: '', phone: '', email: '',
    gender: '', location: '', state: '', educationLevel: '', userType: '',
  })

  const openProfile = (user: UserRecord) => {
    setSelectedUser(user)
    setView('details')
    setDraft({
      firstName:      user.firstName,
      lastName:       user.lastName,
      phone:          user.phoneNumber,
      email:          user.email,
      gender:         user.gender,
      location:       user.country,
      state:          user.state,
      educationLevel: user.educationLevel,
      userType:       user.userType,
    })
  }
  const closeAll = () => { setView('closed'); setSelectedUser(null); setSubHistory([]) }
  const overlayOpen = view !== 'closed' && !!selectedUser
  const isWide = view === 'subscription' || view === 'insights'

  /* ── load subscription history when panel opens ── */
  useEffect(() => {
    if (view !== 'subscription' || !selectedUser) return
    setLoadingHistory(true)
    fetchUserHistory(selectedUser.id)
      .then(setSubHistory)
      .catch(() => setSubHistory([]))
      .finally(() => setLoadingHistory(false))
  }, [view, selectedUser])

  /* ── delete confirm ── */
  const handleDeleteConfirm = async () => {
    if (!selectedUser) return
    setIsDeleting(true)
    try {
      await deleteUser(selectedUser.id)
      addToast('success', `${selectedUser.name} has been deleted. They will be notified on next login attempt.`)
      setShowDeleteModal(false)
      setSelectedUser((prev) => prev ? { ...prev, isDeleted: true, accountStatus: 'Deleted' } : null)
    } catch {
      addToast('error', 'Failed to delete user')
    } finally {
      setIsDeleting(false)
    }
  }

  /* ── restore ── */
  const handleRestore = async (user: UserRecord) => {
    try {
      await restoreUser(user.id)
      addToast('success', `${user.name}'s account has been restored`)
      setSelectedUser((prev) => prev?.id === user.id ? { ...prev, isDeleted: false, accountStatus: 'Suspended' } : prev)
    } catch {
      addToast('error', 'Failed to restore account')
    }
  }

  /* ── edit save ── */
  const handleSaveEdit = async () => {
    if (!selectedUser) return
    setIsSaving(true)
    try {
      const updated = await updateUser(selectedUser.id, {
        first_name:      draft.firstName,
        last_name:       draft.lastName,
        mobile:          draft.phone,
        email:           draft.email,
        gender:          draft.gender,
        country:         draft.location,
        state:           draft.state,
        education_level: draft.educationLevel,
        user_type:       draft.userType,
      })
      setSelectedUser(updated)
      setView('details')
      addToast('success', 'Profile updated successfully')
    } catch {
      addToast('error', 'Failed to save changes')
    } finally {
      setIsSaving(false)
    }
  }

  /* ── search debounce ── */
  const searchTimer = useRef<ReturnType<typeof setTimeout> | null>(null)
  const handleSearch = (val: string) => {
    if (searchTimer.current) clearTimeout(searchTimer.current)
    searchTimer.current = setTimeout(() => setFilters({ search: val }), 350)
  }

  /* ── overview stats ── */
  const fmtNum = (n: number) => n.toLocaleString()
  const segStats = useMemo(() => {
    if (!stats) return null
    const pct = (a: number, b: number) => b ? `${((a / b) * 100).toFixed(1)}%` : '—'
    return {
      all: {
        title: 'All Users', totalUsers: fmtNum(stats.total),
        newUsers: fmtNum(stats.newToday), liveRate: pct(stats.onlineCount, stats.total),
        activeRate: pct(stats.activeCount, stats.total), inactiveRate: pct(stats.inactiveCount, stats.total),
        deletedCount: fmtNum(stats.deletedCount),
        femaleCount: fmtNum(stats.femaleCount),
        maleCount: fmtNum(stats.maleCount),
        preferNotSayCount: fmtNum(stats.preferNotSayCount),
      },
      basic: {
        title: 'Basic Users', totalUsers: fmtNum(stats.basicCount),
        newUsers: '—', liveRate: '—', activeRate: '—', inactiveRate: '—', deletedCount: '—',
        femaleCount: fmtNum(stats.basicFemaleCount),
        maleCount: fmtNum(stats.basicMaleCount),
        preferNotSayCount: fmtNum(stats.basicPreferNotSayCount),
      },
      enhanced: {
        title: 'Enhanced Users', totalUsers: fmtNum(stats.enhancedCount),
        newUsers: '—', liveRate: '—', activeRate: '—', inactiveRate: '—', deletedCount: '—',
        femaleCount: fmtNum(stats.enhancedFemaleCount),
        maleCount: fmtNum(stats.enhancedMaleCount),
        preferNotSayCount: fmtNum(stats.enhancedPreferNotSayCount),
      },
      comprehensive: {
        title: 'Comprehensive', totalUsers: fmtNum(stats.comprehensiveCount),
        newUsers: '—', liveRate: '—', activeRate: '—', inactiveRate: '—', deletedCount: '—',
        femaleCount: fmtNum(stats.comprehensiveFemaleCount),
        maleCount: fmtNum(stats.comprehensiveMaleCount),
        preferNotSayCount: fmtNum(stats.comprehensivePreferNotSayCount),
      },
    }
  }, [stats])

  const currentSegStats = segStats?.[activeSeg] ?? {
    title: 'Users', totalUsers: '—', newUsers: '—', liveRate: '—',
    activeRate: '—', inactiveRate: '—', deletedCount: '—',
    femaleCount: '—', maleCount: '—', preferNotSayCount: '—',
  }

  /* ────────────────────────────────────────────────────────
     OVERVIEW
  ──────────────────────────────────────────────────────── */
  if (isOverview) {
    return (
      <main>
        <Toast toasts={toasts} onDismiss={dismissToast} />
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-xl font-semibold text-[#220814]">Users</h2>
            <button type="button" onClick={() => Promise.all([refreshUsers(), refreshStats()])}
              className="flex items-center gap-1.5 text-[11px] text-[#8a7c82] hover:text-[#ef62a4] transition-colors">
              <svg width="13" height="13" viewBox="0 0 24 24" fill="none">
                <path d="M1 4v6h6M23 20v-6h-6" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
                <path d="M20.49 9A9 9 0 0 0 5.64 5.64L1 10m22 4-4.64 4.36A9 9 0 0 1 3.51 15" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
              </svg>
              Refresh
            </button>
          </div>

          {/* Segment cards */}
          <section className="grid grid-cols-1 gap-4 xl:grid-cols-4">
            {(TABS.map((tab) => {
              const cs = segStats?.[tab.key]
              return (
                <article key={tab.key} onClick={() => navigate(`/users/${tab.key}`)}
                  className="cursor-pointer space-y-4 rounded-[16px] bg-[#FAFAFA] pb-4">
                  <div className="rounded-[16px] border border-[#E3E0E2] px-6 py-4">
                    <div className="flex items-start justify-between">
                      <div>
                        <p className="text-[10px] text-[#5B3A47]">{cs?.title ?? tab.label}</p>
                        <h2 className="mt-2 text-[14px] font-semibold leading-none text-[#200B15]">
                          {isLoadingStats ? <span className="inline-block h-4 w-16 animate-pulse rounded bg-[#f0edf0]" /> : (cs?.totalUsers ?? '—')}
                        </h2>
                      </div>
                      <div className="flex items-center gap-6">
                        <div className="h-12 w-px bg-[#E3E0E2]" />
                        <div>
                          <p className="text-[10px] text-[#5B3A47]">New users</p>
                          <p className="mt-2 text-[12px] font-semibold text-[#6C63FF]">
                            {isLoadingStats ? '…' : (cs?.newUsers ?? '—')}
                          </p>
                        </div>
                      </div>
                    </div>
                  </div>
                  <StatRow leftLabel="Online Now"       leftValue={isLoadingStats ? '…' : (tab.key === 'all' ? fmtNum(stats?.onlineCount ?? 0) : '—')}
                           rightLabel="Live user rate"  rightValue={cs?.liveRate ?? '—'} />
                  <Divider />
                  {/* <StatRow leftLabel="Active Account"   leftValue={isLoadingStats ? '…' : (tab.key === 'all' ? fmtNum(stats?.activeCount ?? 0) : '—')}
                           rightLabel="Active acc. rate" rightValue={cs?.activeRate ?? '—'} />
                  <Divider />
                  <StatRow leftLabel="Inactive Account" leftValue="—" rightLabel="Inactive acc. rate" rightValue={cs?.inactiveRate ?? '—'} />
                  <Divider />
                  <StatRow leftLabel="Reported Account" leftValue="—" rightLabel="Rate" rightValue="—" />
                  <Divider /> */}
                  <StatRow leftLabel="Female"           leftValue={isLoadingStats ? '…' : (cs?.femaleCount ?? '—')} rightLabel="New users" rightValue="—" />
                  <Divider />
                  <StatRow leftLabel="Male"             leftValue={isLoadingStats ? '…' : (cs?.maleCount ?? '—')} rightLabel="New users" rightValue="—" />
                  <Divider />
                  <StatRow leftLabel="Prefer not to say" leftValue={isLoadingStats ? '…' : (cs?.preferNotSayCount ?? '—')} rightLabel="New users" rightValue="—" />
                </article>
              )
            }))}
          </section>

          {/* New Users mini-table */}
          <section className="mt-8 rounded-[16px] border border-[#E3E0E2] bg-white">
            <div className="flex items-center justify-between px-6 pt-2">
              <h3 className="text-[14px] font-semibold text-[#200B15]">New Users</h3>
              <div className="rounded-[16px] bg-[#EFE6EB] px-4 py-2 text-[12px] font-medium text-[#200B15]">
                New users +{isLoadingStats ? '…' : fmtNum(stats?.newToday ?? 0)}
              </div>
            </div>
            <div className="overflow-x-auto rounded-[20px]">
              <table className="min-w-[600px] w-full ">
                <thead className="bg-white">
                  <tr>
                    <th className="px-4 py-2 text-left text-[12px] font-medium text-[#5B3A47]">Name</th>
                    <th className="px-4 py-2 text-left text-[12px] font-medium text-[#5B3A47]">Subscription</th>
                    <th className="px-4 py-2 text-left text-[12px] font-medium text-[#5B3A47]">User type</th>
                    <th className="px-4 py-2 text-left text-[12px] font-medium text-[#5B3A47]">Gender</th>
                    <th className="px-4 py-2 text-left text-[12px] font-medium text-[#5B3A47]">Location</th>
                    <th className="px-4 py-2 text-left text-[12px] font-medium text-[#5B3A47]">Educational level</th>
                    <th className="px-4 py-2 text-left text-[12px] font-medium text-[#5B3A47]">Date</th>
                  </tr>
                </thead>
                <tbody>
                  {isLoading ? (
                    <tr><td colSpan={3} className="py-6 text-center"><div className="flex justify-center"><Spinner /></div></td></tr>
                  ) : users.slice(0, 8).map((u) => (
                    <tr key={u.id} className="border-t border-[#E3E0E2] hover:bg-[#fafafa] cursor-pointer" onClick={() => openProfile(u)}>
                      <td className="w-1/4 px-3 py-2">
                        <div className="flex items-center gap-3">
                          <img src={u.imageUrl} alt={u.name} className="h-6 w-6 rounded-full object-cover"
                            onError={(e) => { (e.target as HTMLImageElement).src = `https://ui-avatars.com/api/?name=${encodeURIComponent(u.name)}&size=40&background=ef62a4&color=fff` }} />
                          <span className="text-[12px] font-medium text-[#200B15]">{u.name}</span>
                        </div>
                      </td>
                      <td className="px-3 py-2">
                        <span className={`rounded px-2 py-1 text-[10px] font-medium ${OVERVIEW_BADGE[u.subscription]}`}>{u.subscription}</span>
                      </td>
                      <td className="px-3 py-2 text-[12px] text-[#5B3A47]">{u.userType}</td>
                      <td className="px-3 py-2 text-[12px] text-[#5B3A47]">{u.gender}</td>
                      <td className="px-3 py-2 text-[12px] text-[#5B3A47]">{u.location}</td>
                      <td className="px-3 py-2 text-[12px] text-[#5B3A47]">{u.educationLevel}</td>
                      <td className="px-3 py-2 text-[12px] text-[#5B3A47]">{u.joinedAt}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        </div>

        {/* Profile overlay */}
        {overlayOpen && selectedUser && (
          <ProfileOverlay
            selectedUser={selectedUser} view={view} isWide={isWide} isXL={isXL}
            draft={draft} setDraft={setDraft} isSaving={isSaving}
            subHistory={subHistory} loadingHistory={loadingHistory}
            activeInterval={activeInterval} setActiveInterval={setActiveInterval}
            onClose={closeAll}
            onEdit={() => setView('edit')}
            onHistory={() => setView('subscription')}
            onSaveEdit={handleSaveEdit}
            onDiscardEdit={() => setView('details')}
            setView={setView}
          />
        )}

        <Modal isOpen={showDeleteModal} onClose={() => setShowDeleteModal(false)} className="max-w-sm">
          <DeleteModal
            userName={selectedUser?.name ?? ''}
            isDeleting={isDeleting}
            onConfirm={handleDeleteConfirm}
            onCancel={() => setShowDeleteModal(false)}
          />
        </Modal>
      </main>
    )
  }

  /* ════════════════════════════════════════
     SEGMENT TABLE
  ════════════════════════════════════════ */
  return (
    <main>
      <Toast toasts={toasts} onDismiss={dismissToast} />
      <div className="space-y-4">
        <section className="rounded-[8px] border border-[#ebe7e9] bg-white">
          {/* header bar */}
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#ebe7e9] px-4 py-3">
            <div className="flex items-center gap-2">
              <button type="button" onClick={() => navigate('/users')} className="flex items-center gap-2">
                <img src={backArrow} alt="back" className="h-4 w-4" />
                <span className="text-[13px] font-medium text-[#200B15]">Users</span>
              </button>
              <span className="text-[#ac9ba3]">&gt;</span>
              <span className="text-[13px] font-semibold text-[#220814]">{currentSegStats.title}</span>
            </div>
            <div className="flex items-right gap-2">
              <Button variant="outline" className="flex h-8 items-center gap-2 text-[12px]">
                Export <img src={exportIcon} alt="" className="h-4 w-4" />
              </Button>
              <div className="flex items-center gap-1 text-[12px] text-[#8a7c82]">
                <span>
                  {isLoading ? '…' : `${Math.min((filters.page - 1) * 50 + 1, total)}–${Math.min(filters.page * 50, total)} of ${fmtNum(total)}`}
                </span>
                <button type="button" disabled={filters.page <= 1 || isLoading}
                  onClick={() => setFilters({ page: filters.page - 1 })}
                  className="flex h-7 w-7 items-center justify-center rounded border border-[#e0dade] hover:bg-[#f5f0f3] disabled:opacity-40">
                  <svg width="14" height="14" viewBox="0 0 14 14" fill="none"><path d="M9 5L5 7.5L9 10" stroke="#613d4e" strokeWidth="1.3" strokeLinecap="round" /></svg>
                </button>
                <button type="button" disabled={filters.page >= totalPages || isLoading}
                  onClick={() => setFilters({ page: filters.page + 1 })}
                  className="flex h-7 w-7 items-center justify-center rounded border border-[#e0dade] hover:bg-[#f5f0f3] disabled:opacity-40">
                  <svg width="14" height="14" viewBox="0 0 14 14" fill="none"><path d="M5 5l4 4-4 4" stroke="#613d4e" strokeWidth="1.3" strokeLinecap="round" /></svg>
                </button>
              </div>
            </div>
          </div>

          {/* segment tabs */}
          <div className="border-b border-[#ebe7e9]">
            <nav className="flex overflow-x-auto">
              {TABS.map((tab) => (
                <NavLink key={tab.key} to={`/users/${tab.key}`}
                  className={({ isActive }) =>
                    `flex min-w-[130px] items-center justify-center gap-2 border-b-2 px-4 py-3 text-[12px] transition-colors ${
                      isActive ? 'border-[#ef62a4] font-semibold text-[#220814]' : 'border-transparent text-[#8a7c82] hover:text-[#613d4e]'
                    }`
                  }>
                  {({ isActive }) => (
                    <>
                      <img src={isActive ? folderLibraryActive : folderLibrary} alt="" className="h-[18px] w-[18px]" />
                      {tab.label}
                    </>
                  )}
                </NavLink>
              ))}
            </nav>
          </div>

          {/* filter / search bar */}
          <div className="flex items-center gap-2 p-3">
            <Button variant="soft" className="flex h-8 items-center gap-2 text-[12px] bg-[#FFEFF7]">
              <img src={filter} alt="" className="h-3 w-3" /> Filter
            </Button>
            <div className="relative w-full max-w-[220px]">
              <input type="text" placeholder="Search by name or email"
                onChange={(e) => handleSearch(e.target.value)}
                className="h-9 w-full rounded-[10px] border border-[#F0F0F0] bg-[#FAFAFA] px-3 pr-9 text-[12px] text-[#220814] placeholder:text-[#ac9ba3] focus:outline-none focus:border-[#ef62a4]" />
              <img src={search} alt="search" className="absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 pointer-events-none opacity-50" />
            </div>
          </div>

          {/* Error */}
          {error && (
            <div className="mx-3 mb-3 rounded-[8px] bg-red-50 px-4 py-3 text-[12px] text-red-600">
              {error} — <button type="button" className="underline" onClick={refreshUsers}>Retry</button>
            </div>
          )}

          {/* DESKTOP TABLE */}
          {isDesktop ? (
            <div className="overflow-x-auto">
              <table className="min-w-[1100px] w-full text-[12px]">
                <thead>
                  <tr className="border-b border-[#ebe7e9] text-[#613d4e]">
                    <th className="w-[48px] px-3 py-3 text-left">
                      <input type="checkbox" className="h-3 w-3 rounded border-[#d0c9cd] accent-[#ef62a4]" />
                    </th>
                    <th className="w-[248px] px-3 py-2 text-left text-[12px] font-medium">Name</th>
                    <th className="w-[160px] px-3 py-2 text-left">
                      <span className="flex items-center gap-1 text-[12px] font-medium">Email <ChevronDown /></span>
                    </th>
                    <th className="w-[120px] px-3 py-2 text-left">
                      <span className="flex items-center gap-1 text-[12px] font-medium">Subscription <ChevronDown /></span>
                    </th>
                    <th className="w-[140px] px-3 py-2 text-left">
                      <span className="flex items-center gap-1 text-[12px] font-medium">User type <ChevronDown /></span>
                    </th>
                    <th className="w-[100px] px-3 py-2 text-left">
                      <span className="flex items-center gap-1 text-[12px] font-medium">Gender <ChevronDown /></span>
                    </th>
                    <th className="w-[140px] px-3 py-2 text-left">
                      <span className="flex items-center gap-1 text-[12px] font-medium">Location <ChevronDown /></span>
                    </th>
                    <th className="w-[140px] px-3 py-2 text-left">
                      <span className="flex items-center gap-1 text-[12px] font-medium">Date <ChevronDown /></span>
                    </th>
                    <th className="w-[44px]" />
                  </tr>
                </thead>
                <tbody>
                  {isLoading ? (
                    <tr>
                      <td colSpan={9} className="py-12 text-center">
                        <div className="flex justify-center"><Spinner size={7} /></div>
                        <p className="mt-2 text-[12px] text-[#8a7c82]">Loading users from database…</p>
                      </td>
                    </tr>
                  ) : users.length === 0 ? (
                    <tr>
                      <td colSpan={9} className="py-12 text-center">
                        <p className="text-[14px] font-semibold text-[#220814]">No users found</p>
                        <p className="mt-1 text-[12px] text-[#8a7c82]">
                          {filters.search ? `No results for "${filters.search}"` : 'No users in this segment yet.'}
                        </p>
                      </td>
                    </tr>
                  ) : users.map((user) => (
                    <Fragment key={user.id}>
                      <tr
                        className={`cursor-pointer border-b border-[#ebe7e9] hover:bg-[#fdfbfc] ${user.isDeleted ? 'opacity-60' : ''}`}
                        onClick={() => setExpandedId((c) => (c === user.id ? null : user.id))}>
                        <td className="px-3 py-2" onClick={(e) => e.stopPropagation()}>
                          <div className="flex items-center gap-1.5">
                            <input type="checkbox" className="h-3 w-3 rounded border-[#d0c9cd] accent-[#ef62a4]" />
                            <span className={`h-[5px] w-[5px] rounded-full ${user.status === 'online' ? 'bg-[#3eaf3f]' : 'invisible'}`} />
                          </div>
                        </td>
                        <td className="px-3 py-2">
                          <div className="flex items-center gap-3">
                            <img src={user.imageUrl} alt={user.name} className="h-7 w-7 rounded-full object-cover"
                              onError={(e) => { (e.target as HTMLImageElement).src = `https://ui-avatars.com/api/?name=${encodeURIComponent(user.name)}&size=40&background=ef62a4&color=fff` }} />
                            <div>
                              <span className="font-medium text-[#220814]">{user.name}</span>
                              {user.isDeleted && (
                                <span className="ml-2 rounded-full bg-[#fee2e2] px-1.5 text-[9px] font-semibold text-[#ef4444]">Deleted</span>
                              )}
                            </div>
                          </div>
                        </td>
                        <td className="px-3 py-2 text-[#613d4e]"><span className="block truncate">{user.email}</span></td>
                        <td className="px-3 py-2">
                          <span className={`rounded-[4px] px-2 py-1 text-[10px] ${subBadge(user.subscription)}`}>{user.subscription}</span>
                        </td>
                        <td className="px-3 py-2 text-[#220814]">{user.userType}</td>
                        <td className="px-3 py-2 text-[#220814]">{user.gender}</td>
                        <td className="px-3 py-2 text-[#220814]"><span className="block truncate">{user.location || '—'}</span></td>
                        <td className="px-3 py-2">
                          <p className="text-[11px] text-[#613d4e]">{user.joinedAt}</p>
                        </td>
                        <td className="px-2 py-2 text-right">
                          <ChevronDown className={`ml-auto transition-transform duration-200 ${expandedId === user.id ? 'rotate-180' : ''}`} />
                        </td>
                      </tr>

                      {/* Expanded row */}
                      {expandedId === user.id && (
                        <tr className="border-b border-[#ebe7e9] bg-[#fdfbfc]">
                          <td colSpan={9} className="px-3 py-2.5">
                            <div className="flex items-center justify-between gap-5 pl-[56px]">
                              <div className="flex items-center gap-6 text-[12px] text-[#613d4e]">
                                <span>Status: <strong className={`${user.status === 'online' ? 'text-[#3eaf3f]' : 'text-[#613d4e]'} capitalize`}>{user.status}</strong></span>
                                <span>Account: <strong className={user.isDeleted ? 'text-[#ef4444]' : 'text-[#220814]'}>{user.accountStatus}</strong></span>
                                <span>Plan: <strong className="text-[#220814]">{user.subscription}</strong></span>
                              </div>
                              <div className="flex items-center gap-2">
                                <Button className="h-6 px-3 text-[11px]"
                                  onClick={(e) => { e.stopPropagation(); openProfile(user) }}>
                                  Full Profile
                                </Button>
                                {user.isDeleted ? (
                                  <Button variant="outline" className="h-6 px-3 text-[11px] text-[#3eaf3f] border-[#3eaf3f]"
                                    onClick={(e) => { e.stopPropagation(); handleRestore(user) }}>
                                    Restore
                                  </Button>
                                ) : (
                                  <Button variant="outline" className="h-6 px-3 text-[11px]"
                                    onClick={(e) => { e.stopPropagation(); setSelectedUser(user); setShowDeleteModal(true) }}>
                                    Delete User
                                  </Button>
                                )}
                              </div>
                            </div>
                          </td>
                        </tr>
                      )}
                    </Fragment>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            /* MOBILE CARDS */
            <div className="p-3">
              {isLoading ? (
                <div className="flex justify-center py-10"><Spinner size={7} /></div>
              ) : users.map((user) => (
                <article key={`m-${user.id}`}
                  className={`mb-3 rounded-[8px] border border-[#ebe7e9] p-3 ${user.isDeleted ? 'opacity-60' : ''}`}
                  onClick={() => setExpandedId((p) => (p === user.id ? null : user.id))}>
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-center gap-2">
                      <span className={`h-[5px] w-[5px] shrink-0 rounded-full ${user.status === 'online' ? 'bg-[#3eaf3f]' : 'bg-transparent'}`} />
                      <div>
                        <p className="font-medium text-[#220814]">
                          {user.name}
                          {user.isDeleted && <span className="ml-2 text-[10px] text-[#ef4444]">(Deleted)</span>}
                        </p>
                        <p className="text-xs text-[#613d4e]">{user.email}</p>
                      </div>
                    </div>
                    <ChevronDown className={`mt-1 shrink-0 transition-transform duration-200 ${expandedId === user.id ? 'rotate-180' : ''}`} />
                  </div>
                  <div className="mt-2 flex items-center justify-between">
                    <span className={`rounded-[4px] px-2 py-1 text-xs ${subBadge(user.subscription)}`}>{user.subscription}</span>
                    <span className="text-xs text-[#613d4e]">{user.userType}</span>
                  </div>
                  {expandedId === user.id && (
                    <div className="mt-3 space-y-2 border-t border-[#ebe7e9] pt-2" onClick={(e) => e.stopPropagation()}>
                      <p className="text-xs text-[#613d4e]">Status: <strong className="capitalize text-[#220814]">{user.status}</strong></p>
                      <p className="text-xs text-[#613d4e]">Account: <strong className="text-[#220814]">{user.accountStatus}</strong></p>
                      <p className="text-xs text-[#613d4e]">Gender: <strong className="text-[#220814]">{user.gender}</strong></p>
                      <p className="text-xs text-[#613d4e]">Location: <strong className="text-[#220814]">{user.location || '—'}</strong></p>
                      <div className="flex gap-2 pt-1">
                        <Button className="h-8 flex-1 text-xs" onClick={() => openProfile(user)}>Full Profile</Button>
                        {user.isDeleted ? (
                          <Button variant="outline" className="h-8 flex-1 text-xs text-[#3eaf3f]" onClick={() => handleRestore(user)}>Restore</Button>
                        ) : (
                          <Button variant="outline" className="h-8 flex-1 text-xs" onClick={() => { setSelectedUser(user); setShowDeleteModal(true) }}>Delete</Button>
                        )}
                      </div>
                    </div>
                  )}
                </article>
              ))}
            </div>
          )}

          {/* Pagination buttons (bottom) */}
          {totalPages > 1 && !isLoading && (
            <div className="flex items-center justify-center gap-1 p-3 border-t border-[#ebe7e9]">
              {Array.from({ length: Math.min(7, totalPages) }, (_, i) => {
                let p = i + 1
                if (totalPages > 7) {
                  if (filters.page <= 4) p = i + 1
                  else if (filters.page >= totalPages - 3) p = totalPages - 6 + i
                  else p = filters.page - 3 + i
                }
                return (
                  <button key={p} type="button" onClick={() => setFilters({ page: p })}
                    className={`flex h-7 w-7 items-center justify-center rounded-[6px] text-[12px] transition-colors
                      ${filters.page === p
                        ? 'bg-[#ef62a4] font-semibold text-white'
                        : 'border border-[#ebe7e9] bg-white text-[#8a7c82] hover:bg-[#fafafa]'}`}>
                    {p}
                  </button>
                )
              })}
            </div>
          )}
        </section>
      </div>

      {/* Overlay */}
      {overlayOpen && selectedUser && (
        <ProfileOverlay
          selectedUser={selectedUser} view={view} isWide={isWide} isXL={isXL}
          draft={draft} setDraft={setDraft} isSaving={isSaving}
          subHistory={subHistory} loadingHistory={loadingHistory}
          activeInterval={activeInterval} setActiveInterval={setActiveInterval}
          onClose={closeAll}
          onEdit={() => setView('edit')}
          onHistory={() => setView('subscription')}
          onSaveEdit={handleSaveEdit}
          onDiscardEdit={() => setView('details')}
          setView={setView}
        />
      )}

      {/* Delete Modal */}
      <Modal isOpen={showDeleteModal} onClose={() => setShowDeleteModal(false)} className="max-w-sm">
        <DeleteModal
          userName={selectedUser?.name ?? ''}
          isDeleting={isDeleting}
          onConfirm={handleDeleteConfirm}
          onCancel={() => setShowDeleteModal(false)}
        />
      </Modal>
    </main>
  )
}

/* ═══════════════════════════════════════
   PROFILE OVERLAY (shared between views)
   ═══════════════════════════════════════ */
function ProfileOverlay({
  selectedUser, view, isWide, isXL,
  draft, setDraft, isSaving,
  subHistory, loadingHistory,
  activeInterval, setActiveInterval,
  onClose, onEdit, onHistory, onSaveEdit, onDiscardEdit, setView,
}: {
  selectedUser: UserRecord
  view: string; isWide: boolean; isXL: boolean
  draft: { firstName: string; lastName: string; phone: string; email: string; gender: string; location: string; state: string; educationLevel: string; userType: string }
  setDraft: React.Dispatch<React.SetStateAction<{ firstName: string; lastName: string; phone: string; email: string; gender: string; location: string; state: string; educationLevel: string; userType: string }>>
  isSaving: boolean
  subHistory: ApiSubscriber[]; loadingHistory: boolean
  activeInterval: string; setActiveInterval: (v: string) => void
  onClose: () => void; onEdit: () => void; onHistory: () => void
  onSaveEdit: () => void; onDiscardEdit: () => void
  setView: (v: 'subscription' | 'insights' | 'details' | 'edit') => void
}) {
  return (
    <div className="fixed inset-0 z-50 flex items-start justify-end overflow-auto bg-[#23191f]/40 px-4 pb-4 pt-[68px]"
      onClick={onClose}>

      {/* Details only */}
      {view === 'details' && (
        <div onClick={(e) => e.stopPropagation()}>
          <ProfileCard user={selectedUser} onClose={onClose} onEdit={onEdit} onHistory={onHistory} />
        </div>
      )}

      {/* Subscription / Insights */}
      {isWide && (
        <div className="flex items-start gap-3" onClick={(e) => e.stopPropagation()}>
          {/* Left panel */}
          <div className="flex max-h-[calc(100vh-80px)] w-[340px] shrink-0 flex-col overflow-hidden rounded-[12px] border border-[#e0dade] bg-white shadow-[0_8px_40px_rgba(0,0,0,0.18)]">
            <div className="flex h-[72px] shrink-0 items-center justify-between border-b border-[#e0dade] px-5">
              <div>
                <h4 className="text-[14px] font-semibold text-[#220814]">
                  {view === 'subscription' ? 'Subscription history' : 'Usability Insight'}
                </h4>
                <p className="text-[11px] text-[#8a7c82]">User activity and account dynamics</p>
              </div>
              <div className="flex items-center gap-1 text-[#ac9ba3]">
                <button type="button" className="hover:text-[#613d4e]"><DlIcon /></button>
                <CloseBtn onClick={onClose} />
              </div>
            </div>

            <div className="overflow-y-auto">
              {view === 'subscription' ? (
                <div className="p-4">
                  {loadingHistory ? (
                    <div className="flex justify-center py-6"><Spinner /></div>
                  ) : subHistory.length === 0 ? (
                    <p className="py-6 text-center text-[12px] text-[#8a7c82]">No subscription history found.</p>
                  ) : (
                    <div className="space-y-2">
                      {subHistory.map((item, i) => (
                        <article key={item.historyId ?? i} className={`rounded-[8px] p-3 ${historyBg(item.planType ?? '', i === 0)}`}>
                          <div className="flex items-center justify-between">
                            <p className="text-[13px] font-semibold text-[#220814]">{item.planType}</p>
                            {i === 0 && (
                              <span className="rounded-[26px] bg-[#ef62a4] px-3 py-0.5 text-[9px] font-medium text-white">Current</span>
                            )}
                          </div>
                          <p className="mt-0.5 text-[10px] capitalize text-[#613d4e]">{item.planPeriod}</p>
                          {i === 0 && (
                            <dl className="mt-3 space-y-1.5 text-[11px]">
                              <div className="flex justify-between">
                                <dt className="text-[#8a7c82]">Period</dt>
                                <dd className="font-medium capitalize text-[#220814]">{item.planPeriod || '—'}</dd>
                              </div>
                              <div className="flex justify-between">
                                <dt className="text-[#8a7c82]">Amount</dt>
                                <dd className="font-medium text-[#220814]">{item.planAmount}</dd>
                              </div>
                              <div className="flex justify-between">
                                <dt className="text-[#8a7c82]">Action</dt>
                                <dd className="font-medium text-[#220814]">{item.action || '—'}</dd>
                              </div>
                              <div className="flex justify-between">
                                <dt className="text-[#8a7c82]">Expiry date</dt>
                                <dd className="font-medium text-[#220814]">{fmtDate(item.endDate)}</dd>
                              </div>
                            </dl>
                          )}
                        </article>
                      ))}
                    </div>
                  )}
                </div>
              ) : (
                <div className="p-4">
                  <h5 className="text-[18px] font-semibold text-[#220814]">User Statistics</h5>
                  <div className="mt-3 flex items-center justify-between">
                    <Button variant="outline" className="flex h-8 items-center gap-1 text-xs">
                      Participations <ChevronDown />
                    </Button>
                    <div className="flex gap-3 text-xs text-[#613d4e]">
                      <span className="inline-flex items-center gap-1"><span className="h-2 w-2 rounded-full bg-[#ef62a4]" /> Active</span>
                      <span className="inline-flex items-center gap-1"><span className="h-2 w-2 rounded-full bg-[#b4afb3]" /> Inactive</span>
                    </div>
                  </div>
                  <div className="mt-3 flex gap-3 text-[11px]">
                    {TIME_INTERVALS.map((t) => (
                      <button key={t} type="button" onClick={() => setActiveInterval(t)}
                        className={t === activeInterval ? 'font-semibold text-[#ef62a4]' : 'text-[#ac9ba3] hover:text-[#613d4e]'}>
                        {t}
                      </button>
                    ))}
                  </div>
                  <p className="mt-1 text-[10px] text-[#ac9ba3]">Engagement patterns over time</p>
                  <LineGraph primary={chartValuesPrimary} secondary={chartValuesSecondary} />
                </div>
              )}
            </div>
          </div>

          {isXL && (
            <div className="flex items-center self-center">
              <TogglePair active={view as 'subscription' | 'insights'} onChange={(v) => setView(v)} />
            </div>
          )}

          {isXL && (
            <ProfileCard user={selectedUser} onClose={onClose} onEdit={onEdit} onHistory={onHistory} />
          )}
        </div>
      )}

      {/* Edit form */}
      {view === 'edit' && (
        <div className="flex items-start gap-3" onClick={(e) => e.stopPropagation()}>
          <div className="max-h-[calc(100vh-80px)] w-full max-w-[500px] overflow-y-auto rounded-[12px] border border-[#e0dade] bg-white shadow-[0_8px_40px_rgba(0,0,0,0.18)]">
            <div className="flex items-start justify-between border-b border-[#e0dade] px-6 py-4">
              <div>
                <h3 className="text-[15px] font-semibold text-[#220814]">Edit Account Info</h3>
                <p className="text-[11px] text-[#8a7c82]">Update user registration info</p>
              </div>
              <CloseBtn onClick={onDiscardEdit} />
            </div>
            <div className="space-y-5 p-6">
              {/* Avatar */}
              <div className="relative mx-auto w-fit">
                <img src={selectedUser.imageUrl} alt={selectedUser.name}
                  className="h-[110px] w-[110px] rounded-full object-cover bg-[#e8ab1a]"
                  onError={(e) => { (e.target as HTMLImageElement).src = `https://ui-avatars.com/api/?name=${encodeURIComponent(selectedUser.name)}&size=110&background=ef62a4&color=fff` }} />
                <button type="button" className="absolute bottom-1 right-1 flex h-8 w-8 items-center justify-center rounded-full border border-[#ebe7e9] bg-white shadow-md">
                  <img src={cameraIcon} alt="camera" className="h-8 w-8" />
                </button>
              </div>

              {/* Form */}
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="mb-1.5 block text-[12px] text-[#613d4e]">First name</label>
                  <Input value={draft.firstName} onChange={(e) => setDraft({ ...draft, firstName: e.target.value })} className="text-[12px]" />
                </div>
                <div>
                  <label className="mb-1.5 block text-[12px] text-[#613d4e]">Last name</label>
                  <Input value={draft.lastName} onChange={(e) => setDraft({ ...draft, lastName: e.target.value })} className="text-[12px]" />
                </div>
                <div>
                  <label className="mb-1.5 block text-[12px] text-[#613d4e]">Phone number</label>
                  <Input value={draft.phone} onChange={(e) => setDraft({ ...draft, phone: e.target.value })} className="text-[12px]" />
                </div>
                <div>
                  <label className="mb-1.5 block text-[12px] text-[#613d4e]">Email address</label>
                  <Input value={draft.email} onChange={(e) => setDraft({ ...draft, email: e.target.value })} className="text-[12px]" />
                </div>
                <div>
                  <label className="mb-1.5 block text-[12px] text-[#613d4e]">Gender</label>
                  <select value={draft.gender} onChange={(e) => setDraft({ ...draft, gender: e.target.value })}
                    className="h-10 w-full rounded-[8px] border border-[#ebe7e9] bg-white px-3 text-[12px] text-[#220814] focus:outline-none focus:ring-1 focus:ring-[#ef62a4]">
                    <option>Female</option><option>Male</option><option>Prefer not to say</option>
                  </select>
                </div>
                <div>
                  <label className="mb-1.5 block text-[12px] text-[#613d4e]">Country</label>
                  <Input value={draft.location} onChange={(e) => setDraft({ ...draft, location: e.target.value })} className="text-[12px]" />
                </div>
                <div>
                  <label className="mb-1.5 block text-[12px] text-[#613d4e]">State</label>
                  <Input value={draft.state} onChange={(e) => setDraft({ ...draft, state: e.target.value })} className="text-[12px]" />
                </div>
                <div>
                  <label className="mb-1.5 block text-[12px] text-[#613d4e]">User type</label>
                  <select value={draft.userType} onChange={(e) => setDraft({ ...draft, userType: e.target.value })}
                    className="h-10 w-full rounded-[8px] border border-[#ebe7e9] bg-white px-3 text-[12px] text-[#220814] focus:outline-none focus:ring-1 focus:ring-[#ef62a4]">
                    {['Nursing Student','Nursing Graduate','Nursing Practitioner','Nursing Instructor','Nursing Researcher','NCLEX Candidate'].map((t) => <option key={t}>{t}</option>)}
                  </select>
                </div>
                <div className="col-span-2">
                  <label className="mb-1.5 block text-[12px] text-[#613d4e]">Educational level</label>
                  <select value={draft.educationLevel} onChange={(e) => setDraft({ ...draft, educationLevel: e.target.value })}
                    className="h-10 w-full rounded-[8px] border border-[#ebe7e9] bg-white px-3 text-[12px] text-[#220814] focus:outline-none focus:ring-1 focus:ring-[#ef62a4]">
                    {['Pre-Nursing','Associate Degree in Nursing (ADN)','Bachelor of Science in Nursing (BSN)','Master of Science in Nursing (MSN)','Doctor of Nursing Practice (DNP)','PhD in Nursing','Licensed Practical Nurse (LPN)'].map((e) => <option key={e}>{e}</option>)}
                  </select>
                </div>
              </div>

              {/* Action buttons */}
              <div className="flex justify-center gap-3 pt-1">
                <button type="button" onClick={onSaveEdit} disabled={isSaving}
                  className="flex h-8 min-w-[110px] items-center justify-center gap-2 rounded-[8px] bg-[#ef62a4] text-[12px] font-medium text-white hover:bg-[#e0558f] border border-[#8A7C82] disabled:opacity-60">
                  {isSaving ? <><Spinner size={4} /> Saving…</> : 'Save updates'}
                </button>
                <button type="button" onClick={onDiscardEdit} disabled={isSaving}
                  className="flex h-8 w-24 items-center justify-center rounded-[8px] text-[12px] font-medium text-[#220814] hover:bg-[#f5f0f3] border border-[#8A7C82]">
                  Discard
                </button>
              </div>
            </div>
          </div>

          {isXL && (
            <ProfileCard user={selectedUser} onClose={onClose} onEdit={onEdit} onHistory={onHistory} />
          )}
        </div>
      )}

      {/* Mobile bottom tab bar */}
      {isWide && !isXL && (
        <div className="fixed bottom-0 left-0 right-0 flex gap-3 border-t border-[#ebe7e9] bg-white p-3 shadow-[0_-4px_12px_rgba(0,0,0,0.08)]"
          onClick={(e) => e.stopPropagation()}>
          <button type="button" onClick={() => setView('subscription')}
            className={`flex flex-1 items-center justify-center gap-2 rounded-[8px] border py-3 text-[12px] ${view === 'subscription' ? 'border-[#ef62a4] bg-[#fce0ed] font-semibold' : 'border-[#d7d7d7] bg-white text-[#69324c]'}`}>
            Subscription history
          </button>
          <button type="button" onClick={() => setView('insights')}
            className={`flex flex-1 items-center justify-center gap-2 rounded-[8px] border py-3 text-[12px] ${view === 'insights' ? 'border-[#ef62a4] bg-[#fce0ed] font-semibold' : 'border-[#d7d7d7] bg-white text-[#69324c]'}`}>
            Usage Insights
          </button>
        </div>
      )}
    </div>
  )
}

/* ── Delete Confirm Modal ── */
function DeleteModal({
  userName, isDeleting, onConfirm, onCancel,
}: {
  userName: string; isDeleting: boolean; onConfirm: () => void; onCancel: () => void
}) {
  return (
    <div className="px-8 py-10 text-center">
      <img src={alertIcon} alt="alert" className="mx-auto mb-5 h-12 w-12" />
      <p className="text-[13px] font-medium leading-tight text-[#220814]">
        Delete <strong>{userName}</strong>?
      </p>
      <p className="mt-2 text-[11px] text-[#8a7c82]">
        This will soft-delete the account. The user will see a message saying their account was deleted by an administrator when they try to log in.
      </p>
      <div className="mt-8 flex items-center justify-center gap-3">
        <Button className="h-8 px-6 text-[12px]" onClick={onConfirm} disabled={isDeleting}>
          {isDeleting ? 'Deleting…' : 'Yes, Delete'}
        </Button>
        <Button variant="outline" className="h-8 px-6 text-[12px]" onClick={onCancel} disabled={isDeleting}>No</Button>
      </div>
    </div>
  )
}
