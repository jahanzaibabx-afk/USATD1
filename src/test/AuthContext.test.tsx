import { act, cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { AuthProvider } from '../auth/AuthContext'
import { useAuth } from '../auth/useAuth'

const mockedSupabase = vi.hoisted(() => ({
  auth: {
    getSession: vi.fn(),
    getUser: vi.fn(),
    onAuthStateChange: vi.fn(),
    signInWithOAuth: vi.fn(),
    signOut: vi.fn(),
  },
  from: vi.fn(),
}))

vi.mock('../lib/supabase', () => ({
  supabase: mockedSupabase,
  isSupabaseConfigured: true,
}))

function createProfileQuery(results: Array<{ data: unknown; error: { message: string } | null }>) {
  const query = {
    select: vi.fn(),
    eq: vi.fn(),
    maybeSingle: vi.fn(),
    update: vi.fn(),
    upsert: vi.fn(),
  }
  query.select.mockReturnValue(query)
  query.eq.mockReturnValue(query)
  query.update.mockReturnValue(query)
  query.upsert.mockReturnValue(query)
  query.maybeSingle.mockImplementation(() => Promise.resolve(
    results.shift() ?? { data: null, error: null },
  ))
  return query
}

const incompleteProfile = {
  id: 'student-1',
  display_name: null,
  university: null,
  degree_program: null,
  current_semester_number: null,
  onboarding_completed: false,
  created_at: '2026-01-01T00:00:00.000Z',
  updated_at: '2026-01-01T00:00:00.000Z',
}

function AuthSignInProbe() {
  const { signInWithGoogle } = useAuth()
  return (
    <button type="button" onClick={() => void signInWithGoogle()}>
      Start Google sign-in
    </button>
  )
}

function AuthStateProbe() {
  const { user, profile, loading, completeOnboarding } = useAuth()

  return (
    <div>
      <p data-testid="auth-state">
        {loading ? 'loading' : `${user?.id ?? 'signed-out'}:${profile?.onboarding_completed ? 'complete' : 'incomplete'}`}
      </p>
      <button
        type="button"
        onClick={() => {
          void completeOnboarding({
            display_name: 'Student One',
            university: 'Example University',
            degree_program: 'BS Computer Science',
            current_semester_number: 3,
          })
        }}
      >
        Save onboarding
      </button>
    </div>
  )
}

function configureAuthMocks() {
  const user = { id: 'student-1', email: 'student@example.test', user_metadata: {} }
  mockedSupabase.auth.getSession.mockResolvedValue({
    data: { session: { user } },
    error: null,
  })
  mockedSupabase.auth.getUser.mockResolvedValue({ data: { user }, error: null })
  mockedSupabase.auth.onAuthStateChange.mockReturnValue({
    data: { subscription: { unsubscribe: vi.fn() } },
  })
}

afterEach(cleanup)

beforeEach(() => {
  vi.resetAllMocks()
  localStorage.clear()
  sessionStorage.clear()
})

describe('AuthProvider Google OAuth theme', () => {
  it('stores a dark-theme marker before redirecting to Google', async () => {
    mockedSupabase.auth.getSession.mockResolvedValue({
      data: { session: null },
      error: null,
    })
    mockedSupabase.auth.onAuthStateChange.mockReturnValue({
      data: { subscription: { unsubscribe: vi.fn() } },
    })
    mockedSupabase.auth.signInWithOAuth.mockResolvedValue({ error: null })
    localStorage.setItem('ustad1-theme', 'light')

    render(
      <AuthProvider>
        <AuthSignInProbe />
      </AuthProvider>,
    )

    await act(async () => {
      fireEvent.click(screen.getByRole('button', { name: 'Start Google sign-in' }))
    })

    expect(mockedSupabase.auth.signInWithOAuth).toHaveBeenCalledWith({
      provider: 'google',
      options: { redirectTo: 'https://ustad1.vercel.app/dashboard' },
    })
    expect(sessionStorage.getItem('ustad1-force-dark-after-oauth')).toBe('1')
    expect(localStorage.getItem('ustad1-theme')).toBe('dark')
    expect(document.documentElement.dataset.theme).toBe('dark')
  })
})

describe('AuthProvider profile lifecycle', () => {
  it('restores a persisted session and loads its existing profile', async () => {
    configureAuthMocks()
    mockedSupabase.from.mockReturnValue(createProfileQuery([{ data: incompleteProfile, error: null }]))

    render(
      <AuthProvider>
        <AuthStateProbe />
      </AuthProvider>,
    )

    expect(await screen.findByText('student-1:incomplete')).toBeInTheDocument()
    expect(mockedSupabase.from).toHaveBeenCalledWith('profiles')
  })

  it('saves onboarding only for the authenticated profile and updates auth state', async () => {
    configureAuthMocks()
    const completedProfile = {
      ...incompleteProfile,
      display_name: 'Student One',
      university: 'Example University',
      degree_program: 'BS Computer Science',
      current_semester_number: 3,
      onboarding_completed: true,
    }
    const query = createProfileQuery([
      { data: incompleteProfile, error: null },
      { data: completedProfile, error: null },
    ])
    mockedSupabase.from.mockReturnValue(query)

    render(
      <AuthProvider>
        <AuthStateProbe />
      </AuthProvider>,
    )

    expect(await screen.findByText('student-1:incomplete')).toBeInTheDocument()
    await act(async () => {
      fireEvent.click(screen.getByRole('button', { name: 'Save onboarding' }))
    })

    expect(query.update).toHaveBeenCalledWith({
      display_name: 'Student One',
      university: 'Example University',
      degree_program: 'BS Computer Science',
      current_semester_number: 3,
      onboarding_completed: true,
    })
    expect(query.eq).toHaveBeenCalledWith('id', 'student-1')
    expect(await screen.findByText('student-1:complete')).toBeInTheDocument()
  })
})
