import { useLayoutEffect } from 'react'
import { Outlet, useLocation } from 'react-router-dom'
import { BRAND_NAME } from '../lib/brand'
import { useTheme } from '../theme/useTheme'
import { U1Logo } from './U1Logo'

export function PublicLayout() {
  const location = useLocation()
  const { setTheme } = useTheme()

  useLayoutEffect(() => {
    if (['/', '/login', '/signup'].includes(location.pathname)) {
      setTheme('dark')
    }
  }, [location.pathname, setTheme])

  return (
    <div className="public-shell">
      <header className="public-header">
        <div className="brand" aria-label={`${BRAND_NAME} home`}>
          <U1Logo size={40} />
          <span>{BRAND_NAME}</span>
        </div>
      </header>
      <main><Outlet /></main>
    </div>
  )
}
