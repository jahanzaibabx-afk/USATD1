import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom'
import { AuthProvider } from './auth/AuthContext'
import { ThemeProvider } from './theme/ThemeContext'
import { AppShell } from './components/AppShell'
import { ProtectedRoute } from './components/ProtectedRoute'
import { PublicLayout } from './components/PublicLayout'
import { DashboardPage } from './pages/DashboardPage'
import { LandingPage } from './pages/LandingPage'
import {
  AboutPage,
  ContactPage,
  FeaturesPage,
  NotFoundPage,
  PolicyPage,
} from './pages/PublicPages'
import { SemestersPage } from './pages/SemestersPage'
import { CoursesPage } from './pages/CoursesPage'
import { AssignmentsPage } from './pages/AssignmentsPage'
import { TasksPage } from './pages/TasksPage'
import { OnboardingPage } from './pages/OnboardingPage'
import { ResourcesPage, SettingsPage } from './pages/SimplePages'

function App() {
  return (
    <ThemeProvider>
    <AuthProvider>
      <BrowserRouter>
        <Routes>
          <Route element={<PublicLayout />}>
            <Route index element={<LandingPage />} />
            <Route path="features" element={<FeaturesPage />} />
            <Route path="about" element={<AboutPage />} />
            <Route path="contact" element={<ContactPage />} />
            <Route path="privacy-policy" element={<PolicyPage kind="privacy" />} />
            <Route path="terms" element={<PolicyPage kind="terms" />} />
            <Route path="login" element={<Navigate to="/" replace />} />
          </Route>
          <Route
            path="onboarding"
            element={<ProtectedRoute><OnboardingPage /></ProtectedRoute>}
          />
          <Route element={<ProtectedRoute><AppShell /></ProtectedRoute>}>
            <Route path="dashboard" element={<DashboardPage />} />
            <Route path="semesters" element={<SemestersPage />} />
            <Route path="courses" element={<CoursesPage />} />
            <Route path="assignments" element={<AssignmentsPage />} />
            <Route path="tasks" element={<TasksPage />} />
            <Route path="resources" element={<ResourcesPage />} />
            <Route path="settings" element={<SettingsPage />} />
          </Route>
          <Route path="signup" element={<Navigate to="/" replace />} />
          <Route path="*" element={<PublicLayout />}>
            <Route path="*" element={<NotFoundPage />} />
          </Route>
        </Routes>
      </BrowserRouter>
    </AuthProvider>
    </ThemeProvider>
  )
}

export default App
