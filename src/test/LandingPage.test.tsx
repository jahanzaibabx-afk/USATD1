import { act, cleanup, fireEvent, render, screen } from '@testing-library/react'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { DashboardPage } from '../pages/DashboardPage'
import { LandingPage } from '../pages/LandingPage'

const mockedUseAuth = vi.hoisted(() => vi.fn())
vi.mock('../auth/useAuth', () => ({ useAuth: mockedUseAuth }))

afterEach(cleanup)

describe('landing page authentication states', () => {
  beforeEach(() => {
    mockedUseAuth.mockReset()
  })

  it('prevents repeat OAuth clicks and shows a safe retry message after failure', async () => {
    let finishSignIn!: (result: { error: string | null }) => void
    const signInWithGoogle = vi.fn(() => new Promise<{ error: string | null }>((resolve) => {
      finishSignIn = resolve
    }))
    mockedUseAuth.mockReturnValue({
      signInWithGoogle,
      configured: true,
      loading: false,
      user: null,
      profile: null,
      authError: null,
      profileError: null,
    })

    render(
      <MemoryRouter>
        <LandingPage />
      </MemoryRouter>,
    )

    const button = screen.getByRole('button', { name: 'Continue with Google' })
    fireEvent.click(button)
    fireEvent.click(button)

    expect(signInWithGoogle).toHaveBeenCalledTimes(1)
    expect(button).toBeDisabled()

    await act(async () => {
      finishSignIn({ error: 'private provider diagnostic' })
    })

    expect(screen.getByRole('alert')).toHaveTextContent(
      'Google sign-in could not be started. Please try again.',
    )
    expect(screen.queryByText('private provider diagnostic')).not.toBeInTheDocument()
  })

  it('announces session restoration while authentication is loading', () => {
    mockedUseAuth.mockReturnValue({
      signInWithGoogle: vi.fn(),
      configured: true,
      loading: true,
      user: null,
      profile: null,
      authError: null,
      profileError: null,
    })

    render(
      <MemoryRouter>
        <LandingPage />
      </MemoryRouter>,
    )

    expect(screen.getByRole('status')).toHaveTextContent('Restoring your session')
    expect(screen.queryByRole('button', { name: 'Continue with Google' })).not.toBeInTheDocument()
  })

  it('shows a non-interactive academic preview without developer profile on the landing page', () => {
    mockedUseAuth.mockReturnValue({
      signInWithGoogle: vi.fn(),
      configured: false,
      loading: false,
      user: null,
      profile: null,
      authError: null,
      profileError: null,
    })

    render(
      <MemoryRouter>
        <LandingPage />
      </MemoryRouter>,
    )

    const preview = screen.getByRole('complementary', { name: 'Illustrative academic workspace preview' })
    expect(preview).toHaveTextContent('Semesters')
    expect(preview).toHaveTextContent('Courses')
    expect(preview).toHaveTextContent('Assignments')
    expect(preview).toHaveTextContent('Study tasks')
    const marks = Array.from(preview.querySelectorAll('.academic-preview-mark'))
    expect(marks[0]).toHaveClass('academic-preview-mark--sky')
    expect(marks[1]).toHaveClass('academic-preview-mark--yellow')
    expect(marks[2]).toHaveClass('academic-preview-mark--pink')
    expect(marks[3]).toHaveClass('academic-preview-mark--green')
    expect(preview.querySelectorAll('button, a, input')).toHaveLength(0)
    expect(screen.queryByLabelText('Developer introduction')).not.toBeInTheDocument()
  })

  it('sends an existing authenticated user to the dashboard', async () => {
    mockedUseAuth.mockReturnValue({
      signInWithGoogle: vi.fn(),
      configured: true,
      loading: false,
      user: { id: 'existing-user' },
      profile: { onboarding_completed: true },
      authError: null,
      profileError: null,
    })

    render(
      <MemoryRouter initialEntries={['/']}>
        <Routes>
          <Route path="/" element={<LandingPage />} />
          <Route path="/dashboard" element={<p>Dashboard workspace</p>} />
        </Routes>
      </MemoryRouter>,
    )

    expect(await screen.findByText('Dashboard workspace')).toBeInTheDocument()
  })

  it('sends an authenticated user with an incomplete profile to onboarding', async () => {
    mockedUseAuth.mockReturnValue({
      signInWithGoogle: vi.fn(),
      configured: true,
      loading: false,
      user: { id: 'new-user' },
      profile: { onboarding_completed: false },
      authError: null,
      profileError: null,
    })

    render(
      <MemoryRouter initialEntries={['/']}>
        <Routes>
          <Route path="/" element={<LandingPage />} />
          <Route path="/onboarding" element={<p>Onboarding form</p>} />
        </Routes>
      </MemoryRouter>,
    )

    expect(await screen.findByText('Onboarding form')).toBeInTheDocument()
  })

  it('places the developer profile after the dashboard workspace content', () => {
    mockedUseAuth.mockReturnValue({
      signInWithGoogle: vi.fn(),
      configured: true,
      loading: false,
      user: null,
    })

    render(
      <MemoryRouter>
        <DashboardPage />
      </MemoryRouter>,
    )

    expect(screen.getByRole('heading', { name: 'Welcome' })).toBeInTheDocument()
    expect(screen.getByRole('complementary', { name: 'Developer introduction' })).toBeInTheDocument()
    expect(screen.getByText('Web Developer')).toBeInTheDocument()
    expect(screen.getByRole('link', { name: /Visit My Portfolio/ })).toHaveAttribute(
      'href',
      'https://jahanzaib-jamstack-developer.vercel.app',
    )
  })

})
