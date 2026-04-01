import {
  createContext,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from 'react'
import { useNavigate } from 'react-router-dom'
import type { Admin } from '../types/admin'
import {
  loginAdmin,
  logoutAdmin,
  getMe,
  setTokens,
  clearTokens,
  getToken,
} from '../api/adminApi'

interface AuthContextType {
  currentAdmin: Admin | null
  isAuthenticated: boolean
  isLoading: boolean
  login: (email: string, password: string) => Promise<Admin>
  logout: () => Promise<void>
  updateCurrentAdmin: (admin: Admin) => void
}

const AuthContext = createContext<AuthContextType | undefined>(undefined)

export function useAuth() {
  const ctx = useContext(AuthContext)
  if (!ctx) throw new Error('useAuth must be used within AuthProvider')
  return ctx
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [currentAdmin, setCurrentAdmin] = useState<Admin | null>(null)
  const [isLoading, setIsLoading] = useState(true)
  const navigate = useNavigate()

  /* Restore session from localStorage on first mount */
  useEffect(() => {
    const restore = async () => {
      const token = getToken()
      if (!token) {
        setIsLoading(false)
        return
      }
      try {
        const admin = await getMe()
        setCurrentAdmin(admin)
      } catch {
        clearTokens()
      } finally {
        setIsLoading(false)
      }
    }
    restore()
  }, [])

  /* Listen for session-expiry events fired by apiFetch */
  useEffect(() => {
    const handleExpired = () => {
      setCurrentAdmin(null)
      clearTokens()
      navigate('/login', { replace: true })
    }
    window.addEventListener('auth:expired', handleExpired)
    return () => window.removeEventListener('auth:expired', handleExpired)
  }, [navigate])

  const login = async (email: string, password: string): Promise<Admin> => {
    const res = await loginAdmin(email, password)
    setTokens(res.token, res.refreshToken)
    localStorage.setItem('adminUser', JSON.stringify(res.admin))
    setCurrentAdmin(res.admin)
    return res.admin
  }

  const logout = async () => {
    try {
      await logoutAdmin()
    } catch {
      /* ignore – clear local state regardless */
    }
    clearTokens()
    setCurrentAdmin(null)
  }

  const updateCurrentAdmin = (admin: Admin) => {
    setCurrentAdmin(admin)
    localStorage.setItem('adminUser', JSON.stringify(admin))
  }

  return (
    <AuthContext.Provider
      value={{
        currentAdmin,
        isAuthenticated: !!currentAdmin,
        isLoading,
        login,
        logout,
        updateCurrentAdmin,
      }}
    >
      {children}
    </AuthContext.Provider>
  )
}
