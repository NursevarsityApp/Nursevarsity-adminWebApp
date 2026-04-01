import { useState, type FormEvent } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import loginImage from '../assets/images/login.png'
import logoName from '../assets/svgs/logoName.svg'
import { useAuth } from '../context/AuthContext'
import { getDefaultLandingPath } from '../utils/adminPermissions'

export default function LoginPage() {
  const navigate = useNavigate()
  const location = useLocation()
  const { login } = useAuth()
  const resetSuccess = Boolean(
    (location.state as { resetSuccess?: boolean } | null)?.resetSuccess,
  )

  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [isLoading, setIsLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    if (!email || !password) {
      setError('Please enter your email and password.')
      return
    }
    setIsLoading(true)
    setError(null)
    try {
      const admin = await login(email, password)
      navigate(getDefaultLandingPath(admin), { replace: true })
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Login failed. Please try again.')
    } finally {
      setIsLoading(false)
    }
  }

  return (
    <div className="flex min-h-screen items-center justify-center px-4 py-8 md:bg-[#F6F6F6] md:px-10 md:py-12">
      <div className="mx-auto w-full max-w-[800px] overflow-hidden md:rounded-[24px]">
        <div className="grid min-h-[492px] grid-cols-1 md:grid-cols-[448px_1fr] md:bg-[#220814]">

          {/* Illustration panel */}
          <div className="relative hidden overflow-hidden rounded-[24px] bg-[#220814] md:block">
            <img
              src={loginImage}
              alt="Nurse illustration"
              className="absolute bottom-0 left-1/2 z-10 w-[72%] max-w-[360px] -translate-x-1/2 object-contain"
            />
          </div>

          {/* Form panel */}
          <div className="flex items-center justify-center rounded-xl bg-white px-6 py-10 sm:px-10 md:rounded-[24px]">
            <div className="w-full max-w-[382px]">
              <div className="mb-14 flex justify-center">
                <img src={logoName} alt="NurseVarsity" className="h-6 w-auto" />
              </div>

              <form onSubmit={handleSubmit} className="space-y-5">
                <h2 className="text-center text-[12px] font-medium leading-none text-[#220814] md:text-[14px]">
                  Admin Sign In
                </h2>

                {/* Success after password reset */}
                {resetSuccess && (
                  <div className="rounded-[8px] bg-emerald-50 px-4 py-2.5 text-[12px] text-emerald-800">
                    Password updated. Sign in with your new password.
                  </div>
                )}

                {/* Error message */}
                {error && (
                  <div className="rounded-[8px] bg-red-50 px-4 py-2.5 text-[12px] text-red-600">
                    {error}
                  </div>
                )}

                <div className="space-y-4">
                  {/* Email */}
                  <label className="block">
                    <span className="mb-2 block text-[12px] text-[#613d4e]">Username or Email</span>
                    <input
                      type="email"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="Enter your email"
                      required
                      className="h-11 w-full rounded-xl border border-[#ebe7e9] bg-transparent px-5 text-[12px] text-[#220814] outline-none transition focus:border-[#ef62a4]"
                    />
                  </label>

                  {/* Password */}
                  <label className="block">
                    <span className="mb-2 block text-[12px] text-[#613d4e]">Password</span>
                    <div className="relative">
                      <input
                        type={showPassword ? 'text' : 'password'}
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        placeholder="Enter your password"
                        required
                        className="h-11 w-full rounded-xl border border-[#ebe7e9] bg-transparent pl-5 pr-12 text-[12px] text-[#220814] outline-none transition focus:border-[#ef62a4]"
                      />
                      <button
                        type="button"
                        onClick={() => setShowPassword((v) => !v)}
                        className="absolute right-4 top-1/2 -translate-y-1/2 text-[#8a7c82] hover:text-[#220814]"
                      >
                        {showPassword ? (
                          <svg width="18" height="18" viewBox="0 0 24 24" fill="none">
                            <path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
                            <path d="M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
                            <path d="M1 1l22 22" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
                          </svg>
                        ) : (
                          <svg width="18" height="18" viewBox="0 0 24 24" fill="none">
                            <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z" stroke="currentColor" strokeWidth="1.5" />
                            <circle cx="12" cy="12" r="3" stroke="currentColor" strokeWidth="1.5" />
                          </svg>
                        )}
                      </button>
                    </div>
                  </label>
                </div>

                <Link
                  to="/forgot-password"
                  className="block text-left text-[12px] font-normal text-[#613d4e] hover:text-[#220814]"
                >
                  Forgot password?
                </Link>

                <button
                  type="submit"
                  disabled={isLoading}
                  className="mx-auto flex h-10 w-full max-w-[208px] items-center justify-center gap-2 rounded-full bg-[#ef62a4] text-[13px] font-medium text-white transition hover:bg-[#e24f95] disabled:opacity-70"
                >
                  {isLoading ? (
                    <>
                      <svg className="h-4 w-4 animate-spin" viewBox="0 0 24 24" fill="none">
                        <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                        <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v8H4z" />
                      </svg>
                      Signing in…
                    </>
                  ) : (
                    'Sign In'
                  )}
                </button>
              </form>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
