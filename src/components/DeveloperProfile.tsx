export function DeveloperProfile() {
  return (
    <aside className="developer-profile" aria-label="Developer introduction">
      <div className="developer-portrait">
        <img
          className="developer-photo"
          src="/assets/developer-photo.png"
          alt="Jahanzaib Ahmad"
          width="210"
        />
        <p className="developer-role">Web Developer</p>
      </div>
      <div className="developer-details">
        <p className="developer-name">Jahanzaib Ahmad</p>
        <p className="developer-introduction">
          I build practical, accessible web products for students and small organizations.
        </p>
      </div>
      <a
        className="portfolio-button"
        href="https://jahanzaib-jamstack-developer.vercel.app"
        target="_blank"
        rel="noopener noreferrer"
      >
        <span>Visit My Portfolio</span>
        <svg viewBox="0 0 16 16" width="14" height="14" aria-hidden="true">
          <path d="M6 3H3v10h10v-3M9 3h4v4M13 3L7 9" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
        </svg>
      </a>
    </aside>
  )
}
