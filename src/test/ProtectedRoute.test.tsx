import { render, screen } from '@testing-library/react'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { ProtectedRoute } from '../components/ProtectedRoute'

const mockedUseAuth = vi.hoisted(() => vi.fn())
vi.mock('../auth/useAuth', () => ({ useAuth: mockedUseAuth }))

describe('protected route', () => {
  beforeEach(() => mockedUseAuth.mockReset())

  it('redirects unauthenticated users to login', () => {
    mockedUseAuth.mockReturnValue({
      user: null,
      loading: false,
      configured: true,
      authError: null,
      profile: null,
      profileError: null,
      refreshProfile: vi.fn(),
    })

    render(
      <MemoryRouter initialEntries={['/dashboard']}>
        <Routes>
          <Route
            path="/dashboard"
            element={
              <ProtectedRoute>
                <div>Private dashboard</div>
              </ProtectedRoute>
            }
          />
          <Route path="/login" element={<div>Login page</div>} />
        </Routes>
      </MemoryRouter>,
    )

    expect(screen.getByText('Login page')).toBeInTheDocument()
  })

  it('sends authenticated users without completed onboarding to setup', () => {
    mockedUseAuth.mockReturnValue({
      user: { id: 'new-user' },
      loading: false,
      configured: true,
      authError: null,
      profile: {
        id: 'new-user',
        display_name: null,
        university: null,
        degree_program: null,
        current_semester_number: null,
        onboarding_completed: false,
      },
      profileError: null,
      refreshProfile: vi.fn(),
    })

    render(
      <MemoryRouter initialEntries={['/dashboard']}>
        <Routes>
          <Route path="/dashboard" element={<ProtectedRoute><p>Dashboard</p></ProtectedRoute>} />
          <Route path="/onboarding" element={<ProtectedRoute><p>Onboarding form</p></ProtectedRoute>} />
        </Routes>
      </MemoryRouter>,
    )

    expect(screen.getByText('Onboarding form')).toBeInTheDocument()
  })

  it('sends already-completed users away from onboarding to the dashboard', () => {
    mockedUseAuth.mockReturnValue({
      user: { id: 'existing-user' },
      loading: false,
      configured: true,
      authError: null,
      profile: {
        id: 'existing-user',
        display_name: 'Returning student',
        university: null,
        degree_program: null,
        current_semester_number: null,
        onboarding_completed: true,
      },
      profileError: null,
      refreshProfile: vi.fn(),
    })

    render(
      <MemoryRouter initialEntries={['/onboarding']}>
        <Routes>
          <Route path="/onboarding" element={<ProtectedRoute><p>Onboarding form</p></ProtectedRoute>} />
          <Route path="/dashboard" element={<p>Dashboard</p>} />
        </Routes>
      </MemoryRouter>,
    )

    expect(screen.getByText('Dashboard')).toBeInTheDocument()
  })
})
