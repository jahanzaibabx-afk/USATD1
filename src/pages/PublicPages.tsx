import { Link, useLocation } from 'react-router-dom'
import { useState } from 'react'
import { useAuth } from '../auth/useAuth'
import { BRAND_NAME } from '../lib/brand'

export function LoginPage() {
  const { signInWithGoogle, configured } = useAuth()
  const location = useLocation()
  const routeState = location.state as { error?: string } | null
  const [error, setError] = useState(routeState?.error ?? '')

  async function handleSignIn() {
    setError('')
    const result = await signInWithGoogle()
    if (result.error) setError(result.error)
  }

  return (
    <section className="auth-page">
      <div className="auth-card">
        <p className="eyebrow">{BRAND_NAME}</p>
        <h1>Welcome</h1>
        <p>Continue with Google to access your private academic workspace.</p>
        {error && <div className="alert error" role="alert">{error}</div>}
        <button type="button" className="primary-button full" onClick={handleSignIn} disabled={!configured}>
          Continue with Google
        </button>
        {!configured && <p className="configuration-note">Sign-in is blocked until Supabase configuration is supplied.</p>}
      </div>
    </section>
  )
}

export function FeaturesPage() {
  return (
    <section className="content-page">
      <p className="eyebrow">Features</p>
      <h1>Build a clear view of your academic work</h1>
      <div className="feature-grid">
        <article><h2>Personal semesters</h2><p>Create and manage the academic periods that apply to you.</p></article>
        <article><h2>Course organization</h2><p>Associate courses with semesters and keep their details together.</p></article>
        <article><h2>Assignment tracking</h2><p>Record deadlines, priorities and completion status.</p></article>
        <article><h2>Study tasks</h2><p>Separate personal study work from formal coursework.</p></article>
      </div>
    </section>
  )
}

export function AboutPage() {
  return (
    <section className="content-page">
      <p className="eyebrow">About</p>
      <h1>About USTAD1</h1>
      <p>USTAD1 is an academic management workspace for university students who need a private, practical view of semesters, courses and deadlines.</p>
      <p>No predefined university, degree or semester structure is imposed on users.</p>
    </section>
  )
}

export function ContactPage() {
  return (
    <section className="content-page">
      <p className="eyebrow">Contact</p>
      <h1>Contact</h1>
      <p>A public support address has not been configured. No support contact has been invented.</p>
    </section>
  )
}

export function PolicyPage({ kind }: { kind: 'privacy' | 'terms' }) {
  const isPrivacy = kind === 'privacy'
  return (
    <section className="content-page legal">
      <p className="eyebrow">Legal</p>
      <h1>{isPrivacy ? 'Privacy Policy' : 'Terms of Use'}</h1>
      {isPrivacy ? (
        <>
          <p>USTAD1 uses Supabase authentication and stores account data needed to provide the academic workspace.</p>
          <p>Google OAuth data is processed according to the configured authentication provider and the user’s consent.</p>
          <p>Before production use, review the final privacy terms with appropriate legal advice.</p>
        </>
      ) : (
        <>
          <p>Use USTAD1 responsibly and only for lawful academic organization.</p>
          <p>Account data and features are provided as configured and may evolve.</p>
          <p>Before production use, review the final terms with appropriate legal advice.</p>
        </>
      )}
    </section>
  )
}

export function NotFoundPage() {
  return (
    <section className="content-page not-found">
      <p className="eyebrow">404</p>
      <h1>Page not found</h1>
      <p>The requested page does not exist.</p>
      <Link className="primary-button" to="/">Return home</Link>
    </section>
  )
}
