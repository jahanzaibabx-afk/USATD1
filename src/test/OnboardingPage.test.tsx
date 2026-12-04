import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { OnboardingPage } from '../pages/OnboardingPage'

const mockedUseAuth = vi.hoisted(() => vi.fn())
vi.mock('../auth/useAuth', () => ({ useAuth: mockedUseAuth }))

const profile = {
  id: 'student-1',
  display_name: null,
  university: null,
  degree_program: null,
  current_semester_number: null,
  onboarding_completed: false,
}

function renderOnboarding() {
  return render(
    <MemoryRouter initialEntries={['/onboarding']}>
      <Routes>
        <Route path="/onboarding" element={<OnboardingPage />} />
        <Route path="/dashboard" element={<p>Dashboard workspace</p>} />
      </Routes>
    </MemoryRouter>,
  )
}

function completeAcademicDetails() {
  fireEvent.click(screen.getByRole('button', { name: 'Continue' }))
  fireEvent.change(screen.getByLabelText('University'), { target: { value: 'Example University' } })
  fireEvent.change(screen.getByLabelText('Degree program'), {
    target: { value: 'BS Computer Science' },
  })
  fireEvent.change(screen.getByLabelText('Current semester number'), { target: { value: '3' } })
  fireEvent.click(screen.getByRole('button', { name: 'Continue' }))
}

afterEach(cleanup)

beforeEach(() => {
  mockedUseAuth.mockReset()
})

describe('onboarding flow', () => {
  it('validates required fields, reviews details, and navigates only after a successful save', async () => {
    const completeOnboarding = vi.fn().mockResolvedValue({ error: null })
    mockedUseAuth.mockReturnValue({
      user: {
        id: 'student-1',
        email: 'student@example.test',
        user_metadata: {},
      },
      profile,
      completeOnboarding,
    })
    renderOnboarding()

    fireEvent.click(screen.getByRole('button', { name: 'Continue' }))
    expect(screen.getByRole('alert')).toHaveTextContent('Enter your full name.')

    fireEvent.change(screen.getByLabelText('Full name'), { target: { value: 'Student One' } })
    completeAcademicDetails()
    expect(screen.getByRole('heading', { name: 'Review your profile' })).toBeInTheDocument()
    expect(screen.getByText('Example University')).toBeInTheDocument()

    fireEvent.click(screen.getByRole('button', { name: 'Complete setup' }))

    expect(await screen.findByText('Dashboard workspace')).toBeInTheDocument()
    expect(completeOnboarding).toHaveBeenCalledWith({
      display_name: 'Student One',
      university: 'Example University',
      degree_program: 'BS Computer Science',
      current_semester_number: 3,
    })
  })

  it('keeps the user on review and reports a save failure', async () => {
    const completeOnboarding = vi.fn().mockResolvedValue({ error: 'Profile update was rejected.' })
    mockedUseAuth.mockReturnValue({
      user: {
        id: 'student-1',
        email: 'student@example.test',
        user_metadata: { full_name: 'Student One' },
      },
      profile,
      completeOnboarding,
    })
    renderOnboarding()

    completeAcademicDetails()
    fireEvent.click(screen.getByRole('button', { name: 'Complete setup' }))

    expect(await screen.findByRole('alert')).toHaveTextContent('Profile update was rejected.')
    expect(screen.queryByText('Dashboard workspace')).not.toBeInTheDocument()
  })

  it('requires a value when Other is selected', () => {
    mockedUseAuth.mockReturnValue({
      user: { id: 'student-1', email: 'student@example.test', user_metadata: {} },
      profile,
      completeOnboarding: vi.fn(),
    })
    renderOnboarding()

    fireEvent.change(screen.getByLabelText('Full name'), { target: { value: 'Student One' } })
    fireEvent.click(screen.getByRole('button', { name: 'Continue' }))
    fireEvent.change(screen.getByLabelText('University'), { target: { value: 'Example University' } })
    fireEvent.change(screen.getByLabelText('Degree program'), { target: { value: 'other' } })
    fireEvent.change(screen.getByLabelText('Current semester number'), { target: { value: '2' } })
    fireEvent.click(screen.getByRole('button', { name: 'Continue' }))

    expect(screen.getByRole('alert')).toHaveTextContent('Enter your degree program.')
  })
})
