import { Outlet } from 'react-router-dom'
import { BRAND_NAME } from '../lib/brand'
import { U1Logo } from './U1Logo'
import { useTheme } from '../theme/useTheme'

export function PublicLayout() {
  const { theme, toggleTheme } = useTheme()
  return (
    <div className="public-shell">
      <header className="public-header">
        <div className="brand" aria-label={`${BRAND_NAME} home`}>
          <U1Logo size={40} />
          <span>{BRAND_NAME}</span>
        </div>
        <button
          className="theme-toggle"
          type="button"
          onClick={toggleTheme}
          aria-label={`Switch to ${theme === 'light' ? 'dark' : 'light'} mode`}
          aria-pressed={theme === 'dark'}
        >
          {theme === 'light' ? 'Dark mode' : 'Light mode'}
        </button>
      </header>
      <main><Outlet /></main>
    </div>
  )
}
