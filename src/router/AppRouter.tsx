import { lazy, Suspense } from 'react'
import { Navigate, Route, Routes } from 'react-router-dom'
import type { ReactNode } from 'react'
import { useAuth } from '../context/AuthContext'
import AdminLayout from '../components/layout/AdminLayout'

/* ── Lazy-load every page → each becomes its own JS chunk ── */
const DashboardPage           = lazy(() => import('../pages/DashboardPage'))
const DailyDosePage           = lazy(() => import('../pages/DailyDosePage'))
const DailyDosePreviewPage    = lazy(() => import('../pages/DailyDosePreviewPage'))
const LoungePage              = lazy(() => import('../pages/LoungePage'))
const StoriesPage             = lazy(() => import('../pages/StoriesPage'))
const StoryDetailPage         = lazy(() => import('../pages/StoryDetailPage'))
const CreateEditStoryPage     = lazy(() => import('../pages/CreateEditStoryPage'))
const SubscriptionsPage       = lazy(() => import('../pages/SubscriptionsPage'))
const StudyMaterialPage       = lazy(() => import('../pages/StudyMaterialPage'))
const StudyMaterialDetailPage = lazy(() => import('../pages/StudyMaterialDetailPage'))
const StudyMaterialEditPage   = lazy(() => import('../pages/StudyMaterialEditPage'))
const QuestionBankPage        = lazy(() => import('../pages/QuestionBankPage'))
const QuestionBankEditPage    = lazy(() => import('../pages/QuestionBankEditPage'))
const AdminsPage              = lazy(() => import('../pages/AdminsPage'))
const SupportPage             = lazy(() => import('../pages/SupportPage'))
const LoginPage               = lazy(() => import('../pages/LoginPage'))
const ForgotPasswordPage      = lazy(() => import('../pages/ForgotPasswordPage'))
const ResetPasswordPage       = lazy(() => import('../pages/ResetPasswordPage'))
const SettingsPage            = lazy(() => import('../pages/SettingsPage'))
const UsersPage               = lazy(() => import('../pages/UsersPage'))

/* ── Shared loading fallback ── */
function PageLoader() {
  return (
    <div className="flex h-[400px] items-center justify-center">
      <svg className="h-8 w-8 animate-spin text-[#ef62a4]" viewBox="0 0 24 24" fill="none">
        <circle cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="3" strokeDasharray="32" strokeDashoffset="12" />
      </svg>
    </div>
  )
}

/* ── Protected route: redirect to /login if not authenticated ── */
function ProtectedRoute({ children }: { children: ReactNode }) {
  const { isAuthenticated, isLoading } = useAuth()

  if (isLoading) {
    return (
      <div className="flex min-h-screen items-center justify-center">
        <svg className="h-8 w-8 animate-spin text-[#ef62a4]" viewBox="0 0 24 24" fill="none">
          <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
          <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v8H4z" />
        </svg>
      </div>
    )
  }

  if (!isAuthenticated) {
    return <Navigate to="/login" replace />
  }

  return <>{children}</>
}

function ProtectedLayout({ children }: { children: ReactNode }) {
  return (
    <ProtectedRoute>
      <AdminLayout>
        <Suspense fallback={<PageLoader />}>
          {children}
        </Suspense>
      </AdminLayout>
    </ProtectedRoute>
  )
}

export default function AppRouter() {
  return (
    <Routes>
      <Route path="/" element={<Navigate to="/login" replace />} />
      <Route path="/login" element={
        <Suspense fallback={<PageLoader />}><LoginPage /></Suspense>
      } />
      <Route path="/forgot-password" element={
        <Suspense fallback={<PageLoader />}><ForgotPasswordPage /></Suspense>
      } />
      <Route path="/reset-password" element={
        <Suspense fallback={<PageLoader />}><ResetPasswordPage /></Suspense>
      } />

      <Route path="/dashboard" element={<ProtectedLayout><DashboardPage /></ProtectedLayout>} />

      <Route path="/users"          element={<ProtectedLayout><UsersPage /></ProtectedLayout>} />
      <Route path="/users/:segment" element={<ProtectedLayout><UsersPage /></ProtectedLayout>} />

      <Route path="/daily-dose"         element={<ProtectedLayout><DailyDosePage /></ProtectedLayout>} />
      <Route path="/daily-dose/preview" element={<ProtectedLayout><DailyDosePreviewPage /></ProtectedLayout>} />

      <Route path="/lounge" element={<ProtectedLayout><LoungePage /></ProtectedLayout>} />

      <Route path="/stories"            element={<ProtectedLayout><StoriesPage /></ProtectedLayout>} />
      <Route path="/stories/:id"        element={<ProtectedLayout><StoryDetailPage /></ProtectedLayout>} />
      <Route path="/stories/create"     element={<ProtectedLayout><CreateEditStoryPage /></ProtectedLayout>} />
      <Route path="/stories/edit/:id"   element={<ProtectedLayout><CreateEditStoryPage /></ProtectedLayout>} />

      <Route path="/subscriptions" element={<ProtectedLayout><SubscriptionsPage /></ProtectedLayout>} />

      <Route path="/study-material" element={<ProtectedLayout><StudyMaterialPage /></ProtectedLayout>} />
      {/* create must come BEFORE :topicId so "create" isn't matched as a topicId */}
      <Route path="/study-material/:categoryId/create"        element={<ProtectedLayout><StudyMaterialEditPage /></ProtectedLayout>} />
      <Route path="/study-material/:categoryId/:topicId/edit" element={<ProtectedLayout><StudyMaterialEditPage /></ProtectedLayout>} />
      <Route path="/study-material/:categoryId/:topicId"      element={<ProtectedLayout><StudyMaterialDetailPage /></ProtectedLayout>} />

      <Route path="/question-bank/q/:questionId" element={<ProtectedLayout><QuestionBankEditPage /></ProtectedLayout>} />
      <Route path="/question-bank" element={<ProtectedLayout><QuestionBankPage /></ProtectedLayout>} />
      <Route path="/admins"        element={<ProtectedLayout><AdminsPage /></ProtectedLayout>} />
      <Route path="/support"       element={<ProtectedLayout><SupportPage /></ProtectedLayout>} />
      <Route path="/settings"      element={<ProtectedLayout><SettingsPage /></ProtectedLayout>} />

      <Route path="*" element={<Navigate to="/login" replace />} />
    </Routes>
  )
}
