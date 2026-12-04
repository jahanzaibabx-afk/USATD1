import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { MemoryRouter } from 'react-router-dom'
import { AuthProvider } from '../auth/AuthContext'
import { LandingPage } from '../pages/LandingPage'
import { ThemeProvider } from '../theme/ThemeContext'
import { useTheme } from '../theme/useTheme'
import { fireEvent, cleanup } from '@testing-library/react'
import { afterEach } from 'vitest'

afterEach(cleanup)

describe('landing page', () => {
  it('shows the USTAD1 identity and primary authentication actions', () => {
    render(
      <MemoryRouter>
        <AuthProvider>
          <LandingPage />
        </AuthProvider>
      </MemoryRouter>,
    )

    expect(screen.getByRole('heading', { name: 'USTAD1' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Continue with Google' })).toBeInTheDocument()
    expect(screen.queryByLabelText('Developer introduction')).not.toBeInTheDocument()
  })

  describe('theme preference', () => {
    it('persists a user-selected dark theme', () => {
      localStorage.clear()

      function ThemeHarness() {
        const { theme, toggleTheme } = useTheme()
        return (
          <button type="button" onClick={toggleTheme}>
            {theme}
          </button>
        )
      }

      render(
        <ThemeProvider>
          <ThemeHarness />
        </ThemeProvider>,
      )

      fireEvent.click(screen.getByRole('button', { name: 'light' }))
      expect(localStorage.getItem('ustad1-theme')).toBe('dark')
      expect(document.documentElement.dataset.theme).toBe('dark')
    })
  })
})
