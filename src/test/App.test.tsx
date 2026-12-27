import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { MemoryRouter } from 'react-router-dom'
import { AuthProvider } from '../auth/AuthContext'
import { LandingPage } from '../pages/LandingPage'
import { ThemeProvider } from '../theme/ThemeContext'
import { useTheme } from '../theme/useTheme'
import { fireEvent, cleanup } from '@testing-library/react'
import { afterEach } from 'vitest'

afterEach(() => {
  cleanup()
  window.history.replaceState({}, '', '/')
})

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
    function ThemeHarness() {
      const { theme, toggleTheme } = useTheme()
      return (
        <button type="button" onClick={toggleTheme}>
          {theme}
        </button>
      )
    }

    it('forces the sign-in entry to dark when an old light preference exists', () => {
      localStorage.setItem('ustad1-theme', 'light')

      render(
        <ThemeProvider>
          <ThemeHarness />
        </ThemeProvider>,
      )

      expect(screen.getByRole('button', { name: 'dark' })).toBeInTheDocument()
      expect(localStorage.getItem('ustad1-theme')).toBe('dark')
      expect(document.documentElement.dataset.theme).toBe('dark')
    })

    it('consumes the OAuth return marker and restores dark mode on the dashboard route', () => {
      window.history.replaceState({}, '', '/dashboard')
      localStorage.setItem('ustad1-theme', 'light')
      sessionStorage.setItem('ustad1-force-dark-after-oauth', '1')

      render(
        <ThemeProvider>
          <ThemeHarness />
        </ThemeProvider>,
      )

      expect(screen.getByRole('button', { name: 'dark' })).toBeInTheDocument()
      expect(sessionStorage.getItem('ustad1-force-dark-after-oauth')).toBeNull()
      expect(localStorage.getItem('ustad1-theme')).toBe('dark')
      expect(document.documentElement.dataset.theme).toBe('dark')
    })

    it('persists a user-selected theme change', () => {
      localStorage.clear()

      render(
        <ThemeProvider>
          <ThemeHarness />
        </ThemeProvider>,
      )

      fireEvent.click(screen.getByRole('button', { name: 'dark' }))
      expect(screen.getByRole('button', { name: 'light' })).toBeInTheDocument()
      expect(localStorage.getItem('ustad1-theme')).toBe('light')

      fireEvent.click(screen.getByRole('button', { name: 'light' }))
      expect(screen.getByRole('button', { name: 'dark' })).toBeInTheDocument()
      expect(localStorage.getItem('ustad1-theme')).toBe('dark')
      expect(document.documentElement.dataset.theme).toBe('dark')
    })
  })
})
