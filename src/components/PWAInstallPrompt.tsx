import { useEffect, useState } from 'react'

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed'; platform: string }>
}

declare global {
  interface WindowEventMap {
    beforeinstallprompt: BeforeInstallPromptEvent
    appinstalled: Event
  }
}

export function PWAInstallPrompt() {
  const [installEvent, setInstallEvent] = useState<BeforeInstallPromptEvent | null>(null)
  const [isInstalled, setIsInstalled] = useState(false)
  const [isIOS, setIsIOS] = useState(false)
  const [dismissed, setDismissed] = useState(false)

  useEffect(() => {
    const standalone = window.matchMedia('(display-mode: standalone)').matches
      || (navigator as Navigator & { standalone?: boolean }).standalone === true
    setIsInstalled(standalone)
    setIsIOS(/iphone|ipad|ipod/i.test(navigator.userAgent) && !standalone)

    const handleBeforeInstall = (event: BeforeInstallPromptEvent) => {
      event.preventDefault()
      setInstallEvent(event)
    }
    const handleInstalled = () => {
      setIsInstalled(true)
      setInstallEvent(null)
    }

    window.addEventListener('beforeinstallprompt', handleBeforeInstall)
    window.addEventListener('appinstalled', handleInstalled)
    return () => {
      window.removeEventListener('beforeinstallprompt', handleBeforeInstall)
      window.removeEventListener('appinstalled', handleInstalled)
    }
  }, [])

  async function handleInstall() {
    if (!installEvent) return
    await installEvent.prompt()
    const choice = await installEvent.userChoice
    if (choice.outcome === 'accepted') setIsInstalled(true)
    setInstallEvent(null)
  }

  if (isInstalled || dismissed || (!installEvent && !isIOS)) return null

  return (
    <aside className="pwa-install-prompt" aria-label="Install USTAD1">
      <div className="pwa-install-copy">
        <strong>Install USTAD1</strong>
        <span>
          {isIOS
            ? 'Open the Share menu, then choose Add to Home Screen.'
            : 'Add USTAD1 to your Home Screen for app-style access.'}
        </span>
      </div>
      {installEvent && (
        <button type="button" className="pwa-install-button" onClick={handleInstall}>
          Install
        </button>
      )}
      <button
        type="button"
        className="pwa-install-dismiss"
        onClick={() => setDismissed(true)}
        aria-label="Dismiss install message"
      >
        ×
      </button>
    </aside>
  )
}
