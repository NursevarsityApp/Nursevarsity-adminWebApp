import { useState, type FormEvent } from 'react'
import { Link } from 'react-router-dom'
import loginImage from '../assets/images/login.png'
import logoName from '../assets/svgs/logoName.svg'
import { requestAdminPasswordResetEmail } from '../api/adminApi'

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState('')
  const [isLoading, setIsLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [doneMessage, setDoneMessage] = useState<string | null>(null)

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault()
    const trimmed = email.trim()
    if (!trimmed) {
      setError('Enter the email address for your admin account.')
      return
    }
    setIsLoading(true)
    setError(null)
    setDoneMessage(null)
    try {
      const msg = await requestAdminPasswordResetEmail(trimmed)
      setDoneMessage(msg)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Something went wrong.')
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

              <h2 className="mb-1 text-center text-[14px] font-medium text-[#220814]">Forgot password</h2>
              <p className="mb-6 text-center text-[11px] leading-relaxed text-[#8a7c82]">
                Enter your admin email. We&apos;ll send a reset link and token if an account exists.
              </p>

              {error && (
                <div className="mb-4 rounded-[8px] bg-red-50 px-4 py-2.5 text-[12px] text-red-600">{error}</div>
              )}
              {doneMessage && (
                <div className="mb-4 rounded-[8px] bg-emerald-50 px-4 py-2.5 text-[12px] text-emerald-800">
                  {doneMessage}
                </div>
              )}

              <form onSubmit={handleSubmit} className="space-y-4">
                <label className="block">
                  <span className="mb-2 block text-[12px] text-[#613d4e]">Email</span>
                  <input
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="you@example.com"
                    required
                    autoComplete="email"
                    disabled={!!doneMessage}
                    className="h-11 w-full rounded-xl border border-[#ebe7e9] bg-transparent px-5 text-[12px] text-[#220814] outline-none transition focus:border-[#ef62a4] disabled:opacity-60"
                  />
                </label>

                <button
                  type="submit"
                  disabled={isLoading || !!doneMessage}
                  className="mx-auto flex h-10 w-full max-w-[208px] items-center justify-center gap-2 rounded-full bg-[#ef62a4] text-[13px] font-medium text-white transition hover:bg-[#e24f95] disabled:opacity-70"
                >
                  {isLoading ? (
                    <>
                      <svg className="h-4 w-4 animate-spin" viewBox="0 0 24 24" fill="none">
                        <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                        <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v8H4z" />
                      </svg>
                      Sending…
                    </>
                  ) : (
                    'Send reset email'
                  )}
                </button>
              </form>

              <div className="mt-8 space-y-2 text-center text-[12px]">
                <Link to="/login" className="block text-[#ef62a4] hover:underline">
                  Back to sign in
                </Link>
                <Link to="/reset-password" className="block text-[#8a7c82] hover:text-[#220814]">
                  I already have a reset token
                </Link>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
