import { useState } from 'react'
import { Navigate } from 'react-router-dom'
import { useAuth } from '../auth/useAuth'
import { BRAND_NAME } from '../lib/brand'
import { WorkspacePreview } from '../components/WorkspacePreview'

export function LandingPage() {
  const {
    signInWithGoogle,
    configured,
    loading,
    user,
    profile,
    authError,
    profileError,
    refreshProfile,
  } = useAuth()
  const [isStarting, setIsStarting] = useState(false)
  const [error, setError] = useState('')

  // Never render the landing page while the initial session or profile is loading.
  if (loading) {
    return <div className="route-state" role="status">Restoring your session...</div>
  }

  // Authenticated users must never see the public landing or sign-in page.
  if (user) {
    if (profile && !profileError) {
      return (
        <Navigate
          to={profile.onboarding_completed ? '/dashboard' : '/onboarding'}
          replace
        />
      )
    }

    if (profileError) {
      return (
        <div className="route-state">
          <div>
            <div className="alert error" role="alert">
              We could not load your profile. Please retry.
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

    return <div className="route-state" role="status">Loading your profile...</div>
  }

  async function handleSignIn() {
    if (isStarting || !configured || user) return
    setError('')
    setIsStarting(true)
    try {
      const result = await signInWithGoogle()
      if (result.error) {
        setError('Google sign-in could not be started. Please try again.')
        setIsStarting(false)
      }
    } catch {
      setError('Google sign-in could not be started. Please try again.')
      setIsStarting(false)
    }
  }

  return (
    <section className="entry-screen">
      <div className="entry-main">
        <h1>{BRAND_NAME}</h1>
        <p className="entry-introduction">
          A private workspace to organize your semesters, courses, assignments and study tasks.
        </p>
        <button
          type="button"
          className="google-button"
          onClick={handleSignIn}
          disabled={!configured || isStarting || loading || Boolean(user)}
          aria-busy={isStarting}
        >
          {isStarting ? (
            <span className="auth-spinner" aria-hidden="true" />
          ) : (
            <svg className="google-mark" viewBox="0 0 18 18" aria-hidden="true">
              <path fill="#4285F4" d="M17.64 9.2c0-.63-.06-1.23-.16-1.8H9v3.4h4.84a4.14 4.14 0 01-1.8 2.72v2.27h2.91c1.7-1.57 2.69-3.88 2.69-6.59z"/>
              <path fill="#34A853" d="M9 18c2.43 0 4.47-.8 5.96-2.16l-2.91-2.27c-.8.54-1.84.86-3.05.86-2.34 0-4.33-1.58-5.04-3.71H.96v2.34A9 9 0 009 18z"/>
              <path fill="#FBBC05" d="M3.96 10.72A5.4 5.4 0 013.68 9c0-.6.1-1.18.28-1.72V4.94H.96A9 9 0 000 9c0 1.45.35 2.82.96 4.06l3-2.34z"/>
              <path fill="#EA4335" d="M9 3.58c1.32 0 2.5.45 3.44 1.35l2.58-2.58A8.65 8.65 0 009 0 9 9 0 00.96 4.94l3 2.34C4.67 5.16 6.66 3.58 9 3.58z"/>
            </svg>
          )}
          <span>{isStarting ? 'Connecting to Google…' : 'Continue with Google'}</span>
        </button>
        {error && <p className="auth-error" role="alert">{error}</p>}
        {authError && !loading && (
          <p className="auth-error" role="alert">
            We could not restore your sign-in session. Try signing in again.
          </p>
        )}
        {profileError && !loading && (
          <p className="auth-error" role="alert">
            We could not load your profile. Refresh the page and try again.
          </p>
        )}
        {!configured && (
          <p className="configuration-note" role="status">
            Google sign-in is awaiting Supabase environment configuration.
          </p>
        )}
      </div>
      <WorkspacePreview />
    </section>
  )
}
