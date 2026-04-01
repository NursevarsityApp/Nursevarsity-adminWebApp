import { useEffect, useState, type FormEvent } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import loginImage from '../assets/images/login.png'
import logoName from '../assets/svgs/logoName.svg'
import { resetAdminPasswordWithToken } from '../api/adminApi'

export default function ResetPasswordPage() {
  const navigate = useNavigate()
  const [searchParams] = useSearchParams()
  const [email, setEmail] = useState('')
  const [token, setToken] = useState('')
  const [newPassword, setNewPassword] = useState('')
  const [confirm, setConfirm] = useState('')
  const [showPw, setShowPw] = useState(false)
  const [isLoading, setIsLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    const e = searchParams.get('email')
    const t = searchParams.get('token')
    if (e) setEmail(e)
    if (t) setToken(t)
  }, [searchParams])

  const handleSubmit = async (ev: FormEvent) => {
    ev.preventDefault()
    setError(null)
    if (!email.trim() || !token.trim()) {
      setError('Email and reset token are required. Open the link from your email or paste the token.')
      return
    }
    if (newPassword.length < 6) {
      setError('Password must be at least 6 characters.')
      return
    }
    if (newPassword !== confirm) {
      setError('Passwords do not match.')
      return
    }
    setIsLoading(true)
    try {
      await resetAdminPasswordWithToken(email, token, newPassword)
      navigate('/login', { replace: true, state: { resetSuccess: true } })
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not reset password.')
    } finally {
      setIsLoading(false)
    }
  }

  return (
    <div className="flex min-h-screen items-center justify-center px-4 py-8 md:bg-[#F6F6F6] md:px-10 md:py-12">
      <div className="mx-auto w-full max-w-[800px] overflow-hidden md:rounded-[24px]">
        <div className="grid min-h-[492px] grid-cols-1 md:grid-cols-[448px_1fr] md:bg-[#220814]">
          <div className="relative hidden overflow-hidden rounded-[24px] bg-[#220814] md:block">
            <img
              src={loginImage}
              alt="Nurse illustration"
              className="absolute bottom-0 left-1/2 z-10 w-[72%] max-w-[360px] -translate-x-1/2 object-contain"
            />
          </div>

          <div className="flex items-center justify-center rounded-xl bg-white px-6 py-10 sm:px-10 md:rounded-[24px]">
            <div className="w-full max-w-[382px]">
              <div className="mb-10 flex justify-center">
                <img src={logoName} alt="NurseVarsity" className="h-6 w-auto" />
              </div>

              <h2 className="mb-1 text-center text-[14px] font-medium text-[#220814]">Set new password</h2>
              <p className="mb-6 text-center text-[11px] leading-relaxed text-[#8a7c82]">
                Use the email and token from your reset email. Tokens expire after one hour.
              </p>

              {error && (
                <div className="mb-4 rounded-[8px] bg-red-50 px-4 py-2.5 text-[12px] text-red-600">{error}</div>
              )}

              <form onSubmit={handleSubmit} className="space-y-4">
                <label className="block">
                  <span className="mb-2 block text-[12px] text-[#613d4e]">Email</span>
                  <input
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    required
                    autoComplete="email"
                    className="h-11 w-full rounded-xl border border-[#ebe7e9] bg-transparent px-5 text-[12px] text-[#220814] outline-none transition focus:border-[#ef62a4]"
                  />
                </label>
                <label className="block">
                  <span className="mb-2 block text-[12px] text-[#613d4e]">Reset token</span>
                  <textarea
                    value={token}
                    onChange={(e) => setToken(e.target.value)}
                    required
                    rows={2}
                    placeholder="Paste from email"
                    className="w-full resize-y rounded-xl border border-[#ebe7e9] bg-transparent px-4 py-2.5 text-[11px] text-[#220814] outline-none transition focus:border-[#ef62a4]"
                  />
                </label>
                <label className="block">
                  <span className="mb-2 block text-[12px] text-[#613d4e]">New password</span>
                  <div className="relative">
                    <input
                      type={showPw ? 'text' : 'password'}
                      value={newPassword}
                      onChange={(e) => setNewPassword(e.target.value)}
                      required
                      minLength={6}
                      autoComplete="new-password"
                      className="h-11 w-full rounded-xl border border-[#ebe7e9] bg-transparent pl-5 pr-12 text-[12px] text-[#220814] outline-none transition focus:border-[#ef62a4]"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPw((v) => !v)}
                      className="absolute right-4 top-1/2 -translate-y-1/2 text-[#8a7c82] hover:text-[#220814]"
                    >
                      {showPw ? 'Hide' : 'Show'}
                    </button>
                  </div>
                </label>
                <label className="block">
                  <span className="mb-2 block text-[12px] text-[#613d4e]">Confirm password</span>
                  <input
                    type={showPw ? 'text' : 'password'}
                    value={confirm}
                    onChange={(e) => setConfirm(e.target.value)}
                    required
                    autoComplete="new-password"
                    className="h-11 w-full rounded-xl border border-[#ebe7e9] bg-transparent px-5 text-[12px] text-[#220814] outline-none transition focus:border-[#ef62a4]"
                  />
                </label>

                <button
                  type="submit"
                  disabled={isLoading}
                  className="mx-auto flex h-10 w-full max-w-[208px] items-center justify-center gap-2 rounded-full bg-[#ef62a4] text-[13px] font-medium text-white transition hover:bg-[#e24f95] disabled:opacity-70"
                >
                  {isLoading ? 'Updating…' : 'Update password'}
                </button>
              </form>

              <p className="mt-8 text-center text-[12px]">
                <Link to="/login" className="text-[#ef62a4] hover:underline">
                  Back to sign in
                </Link>
                {' · '}
                <Link to="/forgot-password" className="text-[#8a7c82] hover:text-[#220814]">
                  Request new email
                </Link>
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
