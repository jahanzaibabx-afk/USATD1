const sections = [
  { name: 'Semesters', tone: 'sky' },
  { name: 'Courses', tone: 'yellow' },
  { name: 'Assignments', tone: 'pink' },
  { name: 'Study tasks', tone: 'green' },
]

export function WorkspacePreview() {
  return (
    <aside className="academic-preview" aria-label="Illustrative academic workspace preview">
      <header className="academic-preview-header">
        <div>
          <p>Workspace preview</p>
          <h2>Academic overview</h2>
        </div>
        <span className="academic-preview-label">Illustrative</span>
      </header>
      <div className="academic-preview-grid">
        {sections.map(({ name, tone }) => (
          <div className="academic-preview-card" key={name}>
            <span className={`academic-preview-mark academic-preview-mark--${tone}`} aria-hidden="true" />
            <h3>{name}</h3>
            <div className="academic-preview-lines" aria-hidden="true">
              <span />
              <span />
            </div>
          </div>
        ))}
      </div>
      <p className="academic-preview-note">Illustrative layout only — no student data.</p>
    </aside>
  )
}
