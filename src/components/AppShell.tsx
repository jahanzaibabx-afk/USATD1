import { useState } from 'react'
import { NavLink, Outlet, useNavigate } from 'react-router-dom'
import { useAuth } from '../auth/useAuth'
import { BRAND_NAME } from '../lib/brand'
import { useTheme } from '../theme/useTheme'
import { U1Logo } from './U1Logo'

const links = [
  ['Overview', '/dashboard'],
  ['Semesters', '/semesters'],
  ['Courses', '/courses'],
  ['Assignments', '/assignments'],
  ['Study Tasks', '/tasks'],
  ['Resources', '/resources'],
  ['Settings', '/settings'],
]

export function AppShell() {
  const [open, setOpen] = useState(false)
  const [signOutError, setSignOutError] = useState('')
  const [signInError, setSignInError] = useState('')
  const [signingOut, setSigningOut] = useState(false)
  const [signingIn, setSigningIn] = useState(false)
  const { user, signOut, signInWithGoogle, configured } = useAuth()
  const { theme, toggleTheme } = useTheme()
  const navigate = useNavigate()

  async function handleSignOut() {
    if (signingOut) return
    setSigningOut(true)
    setSignOutError('')
    const result = await signOut()
    if (result.error) {
      setSignOutError('Sign out failed. Please try again.')
      setSigningOut(false)
      return
    }
    navigate('/', { replace: true })
  }

  async function handleSignIn() {
    if (signingIn || !configured) return

    setSigningIn(true)
    setSignInError('')

    try {
      const result = await signInWithGoogle()

      if (result.error) {
        setSignInError('Google sign-in could not be started. Please try again.')
        setSigningIn(false)
      }
    } catch {
      setSignInError('Google sign-in could not be started. Please try again.')
      setSigningIn(false)
    }
  }

  return (
    <div className="app-shell">
      <aside className={open ? 'sidebar open' : 'sidebar'}>
        <button className="sidebar-close" type="button" onClick={() => setOpen(false)} aria-label="Close navigation">×</button>
        <NavLink className="brand app-brand" to="/dashboard">
          <U1Logo size={36} />
          <span>{BRAND_NAME}</span>
        </NavLink>
        <nav aria-label="Workspace navigation">
          {links.map(([label, href]) => (
            <NavLink key={href} to={href} onClick={() => setOpen(false)}>
              {label}
            </NavLink>
          ))}
        </nav>
        <div className="sidebar-account">
          {user ? (
            <>
              <span>{user?.email ?? 'Authenticated user'}</span>
              {signOutError && <span className="auth-error" role="alert">{signOutError}</span>}
              <button type="button" onClick={handleSignOut} disabled={signingOut}>
                {signingOut ? 'Signing out…' : 'Sign out'}
              </button>
            </>
          ) : (
            <>
              <span>Guest Mode · Data saved on this device</span>
              {signInError && <span className="auth-error" role="alert">{signInError}</span>}
              <button
                type="button"
                onClick={() => void handleSignIn()}
                disabled={!configured || signingIn}
              >
                {signingIn ? 'Connecting to Google…' : 'Continue with Google'}
              </button>
              {!configured && (
                <span>Google sign-in is not configured.</span>
              )}
            </>
          )}
        </div>
      </aside>
      {open && <button className="sidebar-backdrop" type="button" aria-label="Close navigation" onClick={() => setOpen(false)} />}
      <div className="app-main">
        <header className="app-topbar">
          <button className="menu-button" style={{ color: '#000000' }} type="button" onClick={() => setOpen(true)} aria-expanded={open} aria-label="Open navigation">
            <span className="menu-button-label">Menu</span>
          </button>
          <span>Academic workspace</span>
          <button className="theme-toggle app-theme-toggle" type="button" onClick={toggleTheme} aria-label={`Use ${theme === 'light' ? 'dark' : 'light'} theme`}>
            {theme === 'light' ? 'Dark' : 'Light'}
          </button>
        </header>
        <main className="app-content"><Outlet /></main>
        <nav className="mobile-bottom-nav" aria-label="Mobile navigation">
          <NavLink to="/dashboard" end>
            <span>Overview</span>
          </NavLink>
          <NavLink to="/courses">
            <span>Courses</span>
          </NavLink>
          <NavLink to="/assignments">
            <span>Assignments</span>
          </NavLink>
          <NavLink to="/tasks">
            <span>Study Tasks</span>
          </NavLink>
        </nav>
      </div>
    </div>
  )
}
