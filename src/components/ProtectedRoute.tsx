import { Navigate, useLocation } from 'react-router-dom'
import { useAuth } from '../auth/useAuth'

export function ProtectedRoute({ children }: { children: React.ReactNode }) {
  const {
    user,
    loading,
    configured,
    authError,
    profile,
    profileError,
    refreshProfile,
  } = useAuth()
  const location = useLocation()

  if (loading) return <div className="route-state" role="status">Loading your workspace...</div>
  if (!configured) return <Navigate to="/login" state={{ error: 'Authentication is not configured yet.' }} replace />
  if (!user) return <Navigate to="/login" state={{ from: location }} replace />
  if (authError) {
    return (
      <div className="route-state">
        <div className="alert error" role="alert">
          We could not restore your sign-in session. Return to sign in and try again.
        </div>
      </div>
    )
  }
  if (profileError) {
    return (
      <div className="route-state">
        <div>
          <div className="alert error" role="alert">We could not load your profile: {profileError}</div>
          <button className="secondary-button" type="button" onClick={() => void refreshProfile()}>
            Retry
          </button>
        </div>
      </div>
    )
  }
  if (!profile) {
    return <div className="route-state" role="alert">Your profile is unavailable. Please retry.</div>
  }

  const isOnboardingRoute = location.pathname === '/onboarding'
  if (!profile.onboarding_completed && !isOnboardingRoute) {
    return <Navigate to="/onboarding" replace />
  }
  if (profile.onboarding_completed && isOnboardingRoute) {
    return <Navigate to="/dashboard" replace />
  }

  return children
}
