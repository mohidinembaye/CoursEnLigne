import type { ComponentType } from 'react'
import { Navigate, Route, Routes, useParams } from 'react-router-dom'
import { ProtectedRoute } from '../components/ProtectedRoute'
import { AdminUsersPage } from '../pages/AdminUsersPage'
import { AdminUserDetailPage } from '../pages/AdminUserDetailPage'
import { AccountSessionsPage } from '../pages/AccountSessionsPage'
import { AuthFlowPage } from '../pages/AuthFlowPage'
import { CataloguePage } from '../pages/CataloguePage'
import { CourseDetailPage } from '../pages/CourseDetailPage'
import { HomePage } from '../pages/HomePage'
import { LearnerEnrollmentsPage } from '../pages/LearnerEnrollmentsPage'
import { LearnerCoursesPage } from '../pages/LearnerCoursesPage'
import { LiveManagePage } from '../pages/LiveManagePage'
import { LearnerLivesPage, LiveRoomPage } from '../pages/LiveRoomPage'
import { LoginPage } from '../pages/LoginPage'
import { ProfilePage } from '../pages/ProfilePage'
import { TeacherCourseEditorPage } from '../pages/TeacherCourseEditorPage'
import { TeacherEnrollmentsPage } from '../pages/TeacherEnrollmentsPage'
import { TeacherCoursesPage } from '../pages/TeacherCoursesPage'
import type { User } from '../types'

interface PageProps {
  user: User
  onLogout: () => Promise<void>
}

function resolvePage(space?: string, page?: string): ComponentType<PageProps> | null {
  if (space === 'learner' && page === 'courses') return LearnerCoursesPage
  if (space === 'teacher' && page === 'courses') return TeacherCoursesPage
  if (space === 'admin' && page === 'users') return AdminUsersPage
  if (space === 'account' && page === 'profile') return ProfilePage
  return null
}

interface ProjectRouteProps {
  user: User | null
  isLoading: boolean
  onLogout: () => Promise<void>
}

function ProjectRoute({ user, isLoading, onLogout }: ProjectRouteProps) {
  const { space, page } = useParams<{ space: string; page: string }>()
  const Page = resolvePage(space, page)

  if (!Page) return <Navigate to="/" replace />
  return (
    <ProtectedRoute user={user} isLoading={isLoading}>
      {(user) => <Page user={user} onLogout={onLogout} />}
    </ProtectedRoute>
  )
}

interface AppRoutesProps {
  user: User | null
  isLoading: boolean
  onLogin: (email: string, password: string) => Promise<{ destination: string }>
  onLogout: () => Promise<void>
}

function Guarded({ user, isLoading, onLogout, page }: ProjectRouteProps & { page: ComponentType<PageProps> }) {
  const Page = page
  return <ProtectedRoute user={user} isLoading={isLoading}>{(currentUser) => <Page user={currentUser} onLogout={onLogout} />}</ProtectedRoute>
}

export function AppRoutes({ user, isLoading, onLogin, onLogout }: AppRoutesProps) {
  return (
    <Routes>
      <Route path="/" element={<HomePage user={user} onLogout={onLogout} />} />
      <Route path="/catalogue" element={<CataloguePage />} />
      <Route path="/login" element={<LoginPage user={user} isLoading={isLoading} onLogin={onLogin} />} />
      <Route path="/auth/register" element={<AuthFlowPage flow="register" />} />
      <Route path="/register" element={<AuthFlowPage flow="register" />} />
      <Route path="/auth/forgot-password" element={<AuthFlowPage flow="forgot" />} />
      <Route path="/auth/reset-password" element={<AuthFlowPage flow="reset" />} />
      <Route path="/reset-password" element={<AuthFlowPage flow="reset" />} />
      <Route path="/auth/verify-email" element={<AuthFlowPage flow="verify" />} />
      <Route path="/verify-email" element={<AuthFlowPage flow="verify" />} />
      <Route path="/live/:slug" element={<LiveRoomPage user={user} />} />
      <Route path="/live/session/:liveSessionId" element={<LiveRoomPage user={user} />} />
      <Route path="/learner/courses/:courseId" element={<Guarded user={user} isLoading={isLoading} onLogout={onLogout} page={CourseDetailPage} />} />
      <Route path="/learner/enrollments" element={<Guarded user={user} isLoading={isLoading} onLogout={onLogout} page={LearnerEnrollmentsPage} />} />
      <Route path="/learner/lives" element={<Guarded user={user} isLoading={isLoading} onLogout={onLogout} page={LearnerLivesPage} />} />
      <Route path="/teacher/courses/new" element={<Guarded user={user} isLoading={isLoading} onLogout={onLogout} page={TeacherCourseEditorPage} />} />
      <Route path="/teacher/courses/:courseId/edit" element={<Guarded user={user} isLoading={isLoading} onLogout={onLogout} page={TeacherCourseEditorPage} />} />
      <Route path="/teacher/enrollments" element={<Guarded user={user} isLoading={isLoading} onLogout={onLogout} page={TeacherEnrollmentsPage} />} />
      <Route path="/teacher/lives" element={<Guarded user={user} isLoading={isLoading} onLogout={onLogout} page={LiveManagePage} />} />
      <Route path="/admin/users/:userId" element={<Guarded user={user} isLoading={isLoading} onLogout={onLogout} page={AdminUserDetailPage} />} />
      <Route path="/admin/lives" element={<Guarded user={user} isLoading={isLoading} onLogout={onLogout} page={LiveManagePage} />} />
      <Route path="/account/sessions" element={<Guarded user={user} isLoading={isLoading} onLogout={onLogout} page={AccountSessionsPage} />} />
      <Route
        path="/:space/:page"
        element={<ProjectRoute user={user} isLoading={isLoading} onLogout={onLogout} />}
      />
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  )
}
