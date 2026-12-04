import { render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { describe, expect, it, vi } from 'vitest'
import { DashboardPage } from '../pages/DashboardPage'

vi.mock('../auth/useAuth', () => ({
  useAuth: () => ({ user: { id: 'test-user' } }),
}))

vi.mock('../lib/supabase', () => ({
  supabase: null,
}))

describe('dashboard primary workspaces', () => {
  it('shows the four required workspace cards with working destinations', () => {
    render(
      <MemoryRouter>
        <DashboardPage />
      </MemoryRouter>,
    )

    expect(screen.getByRole('link', { name: /Courses/ })).toHaveAttribute('href', '/courses')
    expect(screen.getByRole('link', { name: /Assignments/ })).toHaveAttribute('href', '/assignments')
    expect(screen.getByRole('link', { name: /Study Planner/ })).toHaveAttribute('href', '/tasks')
    expect(screen.getByRole('link', { name: /Notes & Resources/ })).toHaveAttribute('href', '/resources')
  })
})
