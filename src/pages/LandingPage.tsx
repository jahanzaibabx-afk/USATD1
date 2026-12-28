import { useState } from 'react'
import { Link } from 'react-router-dom'
import { useAuth } from '../auth/useAuth'

export function LandingPage() {
  const { signInWithGoogle, configured } = useAuth()
  const [error, setError] = useState('')
  const [signingIn, setSigningIn] = useState(false)

  async function handleSignIn() {
    if (signingIn || !configured) return

    setSigningIn(true)
    setError('')

    try {
      const result = await signInWithGoogle()

      if (result.error) {
        setError(result.error)
        setSigningIn(false)
      }
    } catch {
      setError('Google sign-in could not be started. Please try again.')
      setSigningIn(false)
    }
  }

  return (
    <>
      <section className="hero-section">
        <div>
          <p className="eyebrow">USTAD1 · YOUR ACADEMIC WORKSPACE</p>

          <h1>Organize your academic life with USTAD1.</h1>

          <p className="hero-copy">
            USTAD1 is an academic workspace designed for university
            students to organize semesters, courses, assignments,
            study tasks and useful academic resources in one place.
          </p>

          <div className="hero-actions">
            <Link className="primary-button" to="/dashboard">
              Open Guest Workspace
            </Link>

            <button
              className="secondary-button"
              type="button"
              onClick={() => void handleSignIn()}
              disabled={!configured || signingIn}
            >
              {signingIn ? 'Connecting...' : 'Continue with Google'}
            </button>
          </div>

          {error && (
            <p className="auth-error" role="alert">
              {error}
            </p>
          )}

          <p className="configuration-note">
            Guest Mode works without signing in. Google sign-in is
            optional for users who want an authenticated workspace.
          </p>

          <p className="muted">
            Built by Jahanzaib Ahmad.
          </p>
        </div>

        <div className="academic-preview">
          <div className="academic-preview-header">
            <div>
              <p>ACADEMIC WORKSPACE</p>
              <h2>Everything organized.</h2>
            </div>
            <span className="academic-preview-label">USTAD1</span>
          </div>

          <div className="academic-preview-grid">
            <article className="academic-preview-card">
              <span className="academic-preview-mark academic-preview-mark--sky" />
              <h3>Semesters</h3>
              <div className="academic-preview-lines">
                <span /><span />
              </div>
            </article>

            <article className="academic-preview-card">
              <span className="academic-preview-mark academic-preview-mark--yellow" />
              <h3>Courses</h3>
              <div className="academic-preview-lines">
                <span /><span />
              </div>
            </article>

            <article className="academic-preview-card">
              <span className="academic-preview-mark academic-preview-mark--pink" />
              <h3>Assignments</h3>
              <div className="academic-preview-lines">
                <span /><span />
              </div>
            </article>

            <article className="academic-preview-card">
              <span className="academic-preview-mark academic-preview-mark--green" />
              <h3>Study Tasks</h3>
              <div className="academic-preview-lines">
                <span /><span />
              </div>
            </article>
          </div>

          <p className="academic-preview-note">
            Your academic activities, in one workspace.
          </p>
        </div>
      </section>

      <section className="feature-strip">
        <article>
          <h2>Academic organization</h2>
          <p>Manage semesters and courses.</p>
        </article>

        <article>
          <h2>Assignment tracking</h2>
          <p>Keep deadlines and coursework organized.</p>
        </article>

        <article>
          <h2>Study planning</h2>
          <p>Organize personal study tasks and resources.</p>
        </article>
      </section>

      <section className="content-page">
        <p className="eyebrow">ABOUT USTAD1</p>
        <h2>Designed for university students.</h2>
        <p>
          USTAD1 helps students maintain a structured view of their
          academic activities. It provides Guest Mode with
          browser-based storage and optional Google authentication.
        </p>
        <p>
          <Link to="/about">Learn more about USTAD1</Link>
          {' · '}
          <Link to="/features">Explore features</Link>
        </p>
      </section>
    </>
  )
}
