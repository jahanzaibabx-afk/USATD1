import { Navigate, useLocation } from 'react-router-dom'
import { useAuth } from '../auth/useAuth'

export function ProtectedRoute({ children }: { children: React.ReactNode }) {
  const {
    user,
    loading,
    profile,
    profileError,
    refreshProfile,
  } = useAuth()
  const location = useLocation()
  const isOnboardingRoute = location.pathname === '/onboarding'

  // Wait for session restoration before deciding that a visitor is a guest.
  if (!user && loading) {
    return <div className="route-state" role="status">Loading your workspace...</div>
  }

  // Guest users can access workspace routes without authentication.
  if (!user) {
    if (isOnboardingRoute) {
      return <Navigate to="/dashboard" replace />
    }

    return children
  }

  // Workspace access does not depend on profile loading or onboarding completion.
  if (!isOnboardingRoute) {
    return children
  }

  // The onboarding route remains available only to authenticated users.
  if (loading) {
    return <div className="route-state" role="status">Loading your profile...</div>
  }

  if (profileError) {
    return (
      <div className="route-state">
        <div>
          <div className="alert error" role="alert">
            We could not load your profile: {profileError}
          </div>
          <button
            className="secondary-button"
            type="button"
            onClick={() => void refreshProfile()}
          >
            Retry
          </button>
        </div>
      </div>
    )
  }

  if (!profile) {
    return <div className="route-state" role="alert">Your profile is unavailable. Please retry.</div>
  }

  if (profile.onboarding_completed) {
    return <Navigate to="/dashboard" replace />
  }

  return children
}
