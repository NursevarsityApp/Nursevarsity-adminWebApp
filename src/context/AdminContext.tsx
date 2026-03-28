import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from 'react'
import type { Admin } from '../types/admin'
import type { CreateAdminPayload } from '../api/adminApi'
import * as api from '../api/adminApi'

interface AdminContextType {
  admins: Admin[]
  isLoading: boolean
  error: string | null
  searchQuery: string
  setSearchQuery: (q: string) => void
  refreshAdmins: () => Promise<void>
  addAdmin: (payload: CreateAdminPayload) => Promise<Admin>
  suspendAdmin: (id: string) => Promise<void>
  reactivateAdmin: (id: string) => Promise<void>
  deleteAdmin: (id: string) => Promise<void>
  updateAdmin: (
    id: string,
    payload: Parameters<typeof api.updateAdmin>[1]
  ) => Promise<Admin>
}

const AdminContext = createContext<AdminContextType | undefined>(undefined)

export function useAdmins() {
  const ctx = useContext(AdminContext)
  if (!ctx) throw new Error('useAdmins must be used within AdminProvider')
  return ctx
}

export function AdminProvider({ children }: { children: ReactNode }) {
  const [admins, setAdmins] = useState<Admin[]>([])
  const [isLoading, setIsLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [searchQuery, setSearchQuery] = useState('')

  const refreshAdmins = useCallback(async () => {
    /* Skip if no token – user isn't logged in yet */
    if (!api.getToken()) return
    setIsLoading(true)
    setError(null)
    try {
      const list = await api.fetchAdmins()
      setAdmins(list)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load admins')
    } finally {
      setIsLoading(false)
    }
  }, [])

  /* Load admins once when the component mounts */
  useEffect(() => {
    refreshAdmins()
  }, [refreshAdmins])

  const addAdmin = async (payload: CreateAdminPayload): Promise<Admin> => {
    const created = await api.createAdmin(payload)
    setAdmins((prev) => [...prev, created])
    return created
  }

  const suspendAdmin = async (id: string) => {
    const updated = await api.suspendAdmin(id)
    setAdmins((prev) => prev.map((a) => (a.id === id ? updated : a)))
  }

  const reactivateAdmin = async (id: string) => {
    const updated = await api.reactivateAdmin(id)
    setAdmins((prev) => prev.map((a) => (a.id === id ? updated : a)))
  }

  const deleteAdmin = async (id: string) => {
    await api.deleteAdmin(id)
    setAdmins((prev) => prev.filter((a) => a.id !== id))
  }

  const updateAdmin = async (
    id: string,
    payload: Parameters<typeof api.updateAdmin>[1]
  ): Promise<Admin> => {
    const updated = await api.updateAdmin(id, payload)
    setAdmins((prev) => prev.map((a) => (a.id === id ? updated : a)))
    return updated
  }

  return (
    <AdminContext.Provider
      value={{
        admins,
        isLoading,
        error,
        searchQuery,
        setSearchQuery,
        refreshAdmins,
        addAdmin,
        suspendAdmin,
        reactivateAdmin,
        deleteAdmin,
        updateAdmin,
      }}
    >
      {children}
    </AdminContext.Provider>
  )
}
