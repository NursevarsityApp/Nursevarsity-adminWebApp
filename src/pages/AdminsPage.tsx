import { useCallback, useMemo, useRef, useState } from 'react'
import { useAdmins } from '../context/AdminContext'
import AddAdminModal from '../components/admin/AddAdminModal'
import SuspendConfirmModal from '../components/admin/SuspendConfirmModal'
import AdminProfilePanel from '../components/admin/AdminProfilePanel'
import filterIcon from '../assets/icons/filter.svg'
import type { Admin } from '../types/admin'
import type { CreateAdminPayload } from '../api/adminApi'
import { sendCredentials } from '../api/adminApi'

/* ── Toast ── */
type ToastType = 'success' | 'error' | 'info'
interface ToastState { id: number; message: string; type: ToastType }

function ToastContainer({ toasts }: { toasts: ToastState[] }) {
  return (
    <div className="fixed bottom-6 right-6 z-100 flex flex-col gap-2 pointer-events-none">
      {toasts.map((t) => (
        <div key={t.id} className={`flex items-center gap-2 rounded-[8px] px-4 py-2.5 text-[12px] font-medium text-white shadow-lg transition-all
          ${t.type === 'success' ? 'bg-[#27ca40]' : t.type === 'error' ? 'bg-[#e53535]' : 'bg-[#613d4e]'}`}>
          {t.type === 'success' && <svg width="13" height="13" viewBox="0 0 13 13" fill="none"><path d="M2 6.5L5 9.5L11 3" stroke="white" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/></svg>}
          {t.type === 'error'   && <svg width="13" height="13" viewBox="0 0 13 13" fill="none"><path d="M2 2l9 9M11 2l-9 9" stroke="white" strokeWidth="1.5" strokeLinecap="round"/></svg>}
          {t.type === 'info'    && <svg width="13" height="13" viewBox="0 0 13 13" fill="none"><circle cx="6.5" cy="6.5" r="5.5" stroke="white" strokeWidth="1.2"/><path d="M6.5 6v3M6.5 4h.01" stroke="white" strokeWidth="1.4" strokeLinecap="round"/></svg>}
          {t.message}
        </div>
      ))}
    </div>
  )
}

/* ── Spinner ── */
const Spinner = () => (
  <svg className="h-4 w-4 animate-spin" viewBox="0 0 24 24" fill="none">
    <circle className="opacity-20" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"/>
    <path className="opacity-80" fill="currentColor" d="M4 12a8 8 0 018-8v8H4z"/>
  </svg>
)

/* ── Delete Confirm Modal ── */
function DeleteConfirmModal({ name, onConfirm, onClose }: { name: string; onConfirm: () => void; onClose: () => void }) {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50">
      <div className="w-[360px] rounded-[12px] bg-white p-8 shadow-xl">
        <div className="mb-5 flex justify-center">
          <div className="flex h-14 w-14 items-center justify-center rounded-full bg-red-50">
            <svg width="28" height="28" viewBox="0 0 24 24" fill="none">
              <path d="M9 3H15M3 6H21M19 6L18.3 16.52C18.19 18.1 18.14 18.89 17.8 19.49C17.5 20.01 17.05 20.44 16.5 20.7C15.88 21 15.09 21 13.51 21H10.49C8.91 21 8.12 21 7.5 20.7C6.95 20.44 6.5 20.01 6.2 19.49C5.86 18.89 5.81 18.1 5.7 16.52L5 6"
                stroke="#C80F0F" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
            </svg>
          </div>
        </div>
        <p className="mb-6 text-center text-[14px] text-[#220814]">
          Are you sure you want to delete <strong>{name}</strong>? This action cannot be undone.
        </p>
        <div className="flex gap-3">
          <button type="button" onClick={onClose}
            className="flex-1 h-9 rounded-[8px] border border-[#e0dade] text-[12px] font-medium text-[#220814] hover:bg-[#f5f0f3] transition-colors">
            Cancel
          </button>
          <button type="button" onClick={onConfirm}
            className="flex-1 h-9 rounded-[8px] bg-[#e53535] text-[12px] font-medium text-white hover:bg-[#c82020] transition-colors">
            Delete
          </button>
        </div>
      </div>
    </div>
  )
}

/* ══════════════════════════════════════════
   Main Page
══════════════════════════════════════════ */
export default function AdminsPage() {
  const {
    admins, isLoading, error,
    addAdmin, suspendAdmin, reactivateAdmin, deleteAdmin,
    searchQuery, setSearchQuery,
  } = useAdmins()

  /* ── modal/panel state ── */
  const [isAddModalOpen,    setIsAddModalOpen]    = useState(false)
  const [suspendTarget,     setSuspendTarget]     = useState<Admin | null>(null)
  const [deleteTarget,      setDeleteTarget]      = useState<Admin | null>(null)
  const [profilePanelAdmin, setProfilePanelAdmin] = useState<Admin | null>(null)

  /* ── per-card busy state (action in flight) ── */
  const [busyIds, setBusyIds] = useState<Set<string>>(new Set())
  const setBusy   = (id: string) => setBusyIds((s) => new Set(s).add(id))
  const clearBusy = (id: string) => setBusyIds((s) => { const n = new Set(s); n.delete(id); return n })

  /* ── toasts ── */
  const [toasts, setToasts] = useState<ToastState[]>([])
  const tid = useRef(0)
  const toast = useCallback((message: string, type: ToastType = 'success') => {
    const id = ++tid.current
    setToasts((p) => [...p, { id, message, type }])
    setTimeout(() => setToasts((p) => p.filter((t) => t.id !== id)), 3500)
  }, [])

  /* ── derived stats (computed live from real admins) ── */
  const roleStats = useMemo(() => {
    const roleOrder = ['General Admin', 'Super Admin', 'Management Admin']
    const byRole = new Map<string, { role: string; total: number; online: number }>()

    // Keep base roles visible even when count is zero.
    roleOrder.forEach((role) => byRole.set(role, { role, total: 0, online: 0 }))

    admins.forEach((admin) => {
      const displayRole =
        admin.role === 'Custom'
          ? (admin.customRoleName?.trim() || 'Custom')
          : admin.role

      const current = byRole.get(displayRole) ?? { role: displayRole, total: 0, online: 0 }
      current.total += 1
      if (admin.status === 'Online') current.online += 1
      byRole.set(displayRole, current)
    })

    return Array.from(byRole.values()).sort((a, b) => {
      const aIdx = roleOrder.indexOf(a.role)
      const bIdx = roleOrder.indexOf(b.role)
      if (aIdx !== -1 && bIdx !== -1) return aIdx - bIdx
      if (aIdx !== -1) return -1
      if (bIdx !== -1) return 1
      return a.role.localeCompare(b.role)
    })
  }, [admins])

  const filteredAdmins = admins.filter((a) =>
    a.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
    a.email.toLowerCase().includes(searchQuery.toLowerCase())
  )

  /* ── actions ── */
  const handleAdd = async (payload: CreateAdminPayload) => {
    await addAdmin(payload)
    toast(`Admin ${payload.name} created successfully`)
    /* Also send credentials email automatically */
    try {
      const created = admins.find((a) => a.email === payload.email.toLowerCase())
      if (created) await sendCredentials(created.id, payload.password)
    } catch { /* non-fatal */ }
  }

  const handleSuspend = async (id: string) => {
    setBusy(id)
    try {
      await suspendAdmin(id)
      toast('Admin suspended')
    } catch (err) {
      toast(err instanceof Error ? err.message : 'Failed to suspend admin', 'error')
    } finally { clearBusy(id) }
  }

  const handleReactivate = async (id: string) => {
    setBusy(id)
    try {
      await reactivateAdmin(id)
      toast('Admin reactivated')
    } catch (err) {
      toast(err instanceof Error ? err.message : 'Failed to reactivate admin', 'error')
    } finally { clearBusy(id) }
  }

  const handleDelete = async (id: string) => {
    setDeleteTarget(null)
    setBusy(id)
    try {
      await deleteAdmin(id)
      toast('Admin deleted')
    } catch (err) {
      toast(err instanceof Error ? err.message : 'Failed to delete admin', 'error')
    } finally { clearBusy(id) }
  }

  const handleSendEmail = async (admin: Admin) => {
    setBusy(`email-${admin.id}`)
    try {
      const msg = await sendCredentials(admin.id)
      toast(msg, 'info')
    } catch (err) {
      toast(err instanceof Error ? err.message : 'Failed to send email', 'error')
    } finally { clearBusy(`email-${admin.id}`) }
  }

  /* ══════════════ RENDER ══════════════ */
  return (
    <>
      <ToastContainer toasts={toasts} />

      <div className="space-y-6">
        {/* ── Header row ── */}
        <div className="flex items-center justify-between">
          <div className="flex gap-1">
            {/* <button type="button"
              className="flex h-[32px] items-center gap-2 rounded-[8px] border border-[#ebe7e9] bg-white px-4 text-[12px] text-[#220814]">
              <span>Today</span>
              <svg width="14" height="14" viewBox="0 0 16 16" fill="none">
                <path d="M4 6L8 10L12 6" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
              </svg>
            </button> */}
          </div>
          <button type="button" onClick={() => setIsAddModalOpen(true)}
            className="flex h-[32px] items-center gap-2 rounded-[8px] border border-[#8a7c82] bg-linear-to-br from-[#ef62a4] to-[#fc298c] px-3 text-[12px] font-semibold text-white hover:opacity-90 transition-opacity">
            <span>Add Admin</span>
            <svg width="14" height="14" viewBox="0 0 16 16" fill="none">
              <path d="M8 3V13M3 8H13" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
            </svg>
          </button>
        </div>

        {/* ── Live Stats Cards ── */}
        <div className="flex flex-wrap gap-4">
          {roleStats.map((stat) => (
            <div key={stat.role} className="w-full md:w-[280px] rounded-[6px] border border-[#D7D7D7] bg-white px-6 py-3">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-[12px] text-[#220814]">{stat.role}</p>
                  <h3 className="mt-2 text-[20px] font-bold text-[#220814]">
                    {isLoading ? '—' : stat.total.toString().padStart(2, '0')}
                  </h3>
                </div>
                <div className="mx-3 h-[30px] w-px bg-[#ebe7e9]" />
                <div className="flex flex-col items-end gap-1">
                  <div className="inline-flex items-center rounded-full bg-[#3EAF3F] px-2 py-0.5">
                    <span className="text-[10px] font-medium text-white">Online</span>
                  </div>
                  <div className="mt-2 text-[12px] text-[#8a7c82]">
                    {isLoading ? '—' : stat.online.toString().padStart(2, '0')}
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>

        {/* ── Admins list header ── */}
        <div className="flex items-center justify-between">
          <h2 className="text-[18px] font-semibold text-[#220814]">
            Admins
            {!isLoading && <span className="ml-2 text-[13px] font-normal text-[#8a7c82]">({admins.length})</span>}
          </h2>
          <div className="flex gap-2">
            {/* <button type="button"
              className="flex h-[32px] items-center gap-2 rounded-[8px] bg-[#FFEFF7] px-4 text-[12px] text-[#220814]">
              <img src={filterIcon} alt="filter" className="h-4 w-4"/>
              <span>Filter</span>
            </button> */}
            <div className="relative">
              <input type="text" value={searchQuery} onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search by name or email"
                className="h-[33px] w-full rounded-[8px] border border-[#F0F0F0] bg-[#FAFAFA] pl-4 pr-10 text-[12px] text-[#220814] focus:outline-none md:w-[280px]"/>
              <svg width="16" height="16" viewBox="0 0 16 16" fill="none"
                className="absolute right-4 top-1/2 -translate-y-1/2 text-[#8a7c82]">
                <circle cx="7" cy="7" r="4" stroke="currentColor" strokeWidth="1.5"/>
                <path d="M10 10L13 13" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round"/>
              </svg>
            </div>
          </div>
        </div>

        {/* ── Error banner ── */}
        {error && (
          <div className="rounded-[8px] bg-red-50 px-4 py-3 text-[13px] text-red-600">{error}</div>
        )}

        {/* ── Grid ── */}
        {isLoading ? (
          <div className="flex items-center justify-center py-20">
            <svg className="h-9 w-9 animate-spin text-[#ef62a4]" viewBox="0 0 24 24" fill="none">
              <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"/>
              <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v8H4z"/>
            </svg>
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-3 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            {filteredAdmins.length === 0 ? (
              <div className="col-span-full py-16 text-center">
                <p className="text-[13px] text-[#8a7c82]">
                  {searchQuery ? `No admins match "${searchQuery}"` : 'No admins yet. Add your first admin!'}
                </p>
              </div>
            ) : (
              filteredAdmins.map((admin) => {
                const isBusy      = busyIds.has(admin.id)
                const isEmailBusy = busyIds.has(`email-${admin.id}`)
                return (
                  <div key={admin.id}
                    className={`relative overflow-hidden rounded-[12px] border border-[#ebe7e9] bg-white transition-opacity ${isBusy ? 'opacity-60' : 'opacity-100'}`}>

                    {/* Busy overlay */}
                    {isBusy && (
                      <div className="absolute inset-0 z-10 flex items-center justify-center bg-white/60">
                        <svg className="h-6 w-6 animate-spin text-[#ef62a4]" viewBox="0 0 24 24" fill="none">
                          <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"/>
                          <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v8H4z"/>
                        </svg>
                      </div>
                    )}

                    {/* Action icons row */}
                    <div className="absolute right-2 top-2 z-5 flex items-center gap-1.5">
                      {/* View profile */}
                      <button type="button" title="View profile" disabled={isBusy}
                        onClick={() => setProfilePanelAdmin(admin)}
                        className="flex h-7 w-7 items-center justify-center rounded-full hover:bg-[#fce7f3] transition-colors disabled:opacity-40">
                        <svg width="18" height="18" viewBox="0 0 24 24" fill="none">
                          <circle cx="12" cy="12" r="10" stroke="#69324C" strokeWidth="1.5"/>
                          <path d="M7.5 17C9.83 14.56 14.14 14.44 16.5 17M14.5 9.5a2.5 2.5 0 1 1-5 0 2.5 2.5 0 0 1 5 0Z"
                            stroke="#69324C" strokeWidth="1.5" strokeLinecap="round"/>
                        </svg>
                      </button>

                      {/* Send login email */}
                      <button type="button" title={`Send login credentials to ${admin.email}`}
                        disabled={isBusy || isEmailBusy}
                        onClick={() => handleSendEmail(admin)}
                        className="flex h-7 w-7 items-center justify-center rounded-full hover:bg-[#fce7f3] transition-colors disabled:opacity-40">
                        {isEmailBusy
                          ? <Spinner />
                          : <svg width="18" height="14" viewBox="0 0 24 20" fill="none">
                              <path d="M3 1.5C2.17 1.5 1.5 2.17 1.5 3V4.87L10.67 11.59C11.46 12.17 12.54 12.17 13.33 11.59L22.5 4.87V3C22.5 2.17 21.83 1.5 21 1.5H3ZM1.5 6.73V15C1.5 15.83 2.17 16.5 3 16.5H21C21.83 16.5 22.5 15.83 22.5 15V6.73L14.22 12.8C12.9 13.77 11.1 13.77 9.78 12.8L1.5 6.73Z" fill="#69324C"/>
                            </svg>
                        }
                      </button>

                      {/* Suspend / Reactivate */}
                      {admin.status === 'Suspended' ? (
                        <button type="button" title="Reactivate" disabled={isBusy}
                          onClick={() => handleReactivate(admin.id)}
                          className="flex h-7 w-7 items-center justify-center rounded-full hover:bg-[#e8f5e9] transition-colors disabled:opacity-40">
                          <svg width="18" height="18" viewBox="0 0 24 24" fill="none">
                            <circle cx="12" cy="12" r="10.5" stroke="#27CA40" strokeWidth="1.5"/>
                            <path d="M9.75 8.54L15.41 12L9.75 15.45V8.54Z" fill="#27CA40"/>
                          </svg>
                        </button>
                      ) : (
                        <button type="button" title="Suspend" disabled={isBusy}
                          onClick={() => setSuspendTarget(admin)}
                          className="flex h-7 w-7 items-center justify-center rounded-full hover:bg-[#fce7f3] transition-colors disabled:opacity-40">
                          <svg width="18" height="18" viewBox="0 0 24 24" fill="none">
                            <path d="M5 19L19 5" stroke="#69324C" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
                            <circle cx="12" cy="12" r="10" stroke="#69324C" strokeWidth="1.5"/>
                          </svg>
                        </button>
                      )}

                      {/* Delete */}
                      <button type="button" title="Delete admin" disabled={isBusy}
                        onClick={() => setDeleteTarget(admin)}
                        className="flex h-7 w-7 items-center justify-center rounded-full hover:bg-red-50 transition-colors disabled:opacity-40">
                        <svg width="16" height="18" viewBox="0 0 20 22" fill="none">
                          <path d="M7 1H13M1 4H19M17 4L16.3 14.52C16.19 16.1 16.14 16.89 15.8 17.49C15.5 18.01 15.05 18.44 14.5 18.7C13.88 19 13.09 19 11.51 19H8.49C6.91 19 6.12 19 5.5 18.7C4.95 18.44 4.5 18.01 4.2 17.49C3.86 16.89 3.81 16.1 3.7 14.52L3 4"
                            stroke="#C80F0F" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round"/>
                        </svg>
                      </button>
                    </div>

                    {/* Card body */}
                    <div className="p-5 pt-10">
                      <div className="mb-3 h-[80px] w-[80px] overflow-hidden rounded-full ring-2 ring-[#ebe7e9]">
                        <img src={admin.avatar} alt={admin.name} className="h-full w-full object-cover"/>
                      </div>

                      <h3 className="mb-0.5 text-[14px] font-semibold text-[#220814]">{admin.name}</h3>
                      <div className="mb-3 flex items-center gap-2">
                        <span className="text-[11px] text-[#8a7c82]">{admin.role === 'Custom' ? admin.customRoleName : admin.role}</span>
                        <span className={`rounded px-1.5 py-0.5 text-[8px] font-medium
                          ${admin.status === 'Online'    ? 'bg-[#0e9348] text-white' :
                            admin.status === 'Suspended' ? 'bg-[#ff2727] text-white' :
                                                           'bg-[#8a7c82] text-white'}`}>
                          {admin.status}
                        </span>
                      </div>

                      <div className="border-t border-[#F0F0F0] pt-3" />
                      <div className="mt-3 space-y-2 text-[12px]">
                        <div className="flex justify-between gap-2">
                          <span className="shrink-0 text-[#8a7c82]">Phone</span>
                          <span className="truncate text-right text-[#220814]">{admin.phone || '—'}</span>
                        </div>
                        <div className="flex justify-between gap-2">
                          <span className="shrink-0 text-[#8a7c82]">Email</span>
                          <span className="max-w-[150px] truncate text-right text-[#220814]">{admin.email}</span>
                        </div>
                        <div className="flex justify-between gap-2">
                          <span className="shrink-0 text-[#8a7c82]">Location</span>
                          <span className="text-right text-[#220814]">{admin.location || '—'}</span>
                        </div>
                      </div>
                    </div>
                  </div>
                )
              })
            )}
          </div>
        )}

        {/* ── Modals ── */}
        <AddAdminModal
          isOpen={isAddModalOpen}
          onClose={() => setIsAddModalOpen(false)}
          onSubmit={handleAdd}
        />

        <SuspendConfirmModal
          isOpen={!!suspendTarget}
          onClose={() => setSuspendTarget(null)}
          onConfirm={async () => { if (suspendTarget) await handleSuspend(suspendTarget.id) }}
          adminName={suspendTarget?.name ?? ''}
        />

        {deleteTarget && (
          <DeleteConfirmModal
            name={deleteTarget.name}
            onClose={() => setDeleteTarget(null)}
            onConfirm={() => handleDelete(deleteTarget.id)}
          />
        )}

        {profilePanelAdmin && (
          <AdminProfilePanel
            admin={profilePanelAdmin}
            onClose={() => setProfilePanelAdmin(null)}
            onSuspend={() => { setSuspendTarget(profilePanelAdmin); setProfilePanelAdmin(null) }}
            onReactivate={async () => { await handleReactivate(profilePanelAdmin.id); setProfilePanelAdmin(null) }}
            onDelete={async () => { setDeleteTarget(profilePanelAdmin); setProfilePanelAdmin(null) }}
          />
        )}
      </div>
    </>
  )
}
