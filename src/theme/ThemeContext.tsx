import { useEffect, useState, type ReactNode } from 'react'
import { ThemeContext, type Theme } from './ThemeContextState'

function initialTheme(): Theme {
  const authEntry = ['/', '/login', '/signup'].includes(window.location.pathname)

  try {
    const oauthReturn = sessionStorage.getItem('ustad1-force-dark-after-oauth') === '1'
    if (oauthReturn) sessionStorage.removeItem('ustad1-force-dark-after-oauth')

    if (authEntry || oauthReturn) {
      localStorage.setItem('ustad1-theme', 'dark')
      return 'dark'
    }

    const saved = localStorage.getItem('ustad1-theme')
    if (saved === 'light' || saved === 'dark') return saved
  } catch {
    // Storage may be unavailable in restricted browser contexts.
  }

  return 'dark'
}

export function ThemeProvider({ children }: { children: ReactNode }) {
  const [theme, setTheme] = useState<Theme>(initialTheme)

  useEffect(() => {
    document.documentElement.dataset.theme = theme
    document.querySelector('meta[name="theme-color"]')?.setAttribute(
      'content',
      theme === 'dark' ? '#111111' : '#f5f3ef',
    )

    try {
      localStorage.setItem('ustad1-theme', theme)
    } catch {
      // The selected theme still applies for the current page session.
    }
  }, [theme])

  const value = {
    theme,
    setTheme,
    toggleTheme: () => setTheme((current) => current === 'light' ? 'dark' : 'light'),
  }

  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>
}
