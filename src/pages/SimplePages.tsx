import { useCallback, useEffect, useState, type FormEvent } from 'react'
import { useAuth } from '../auth/useAuth'
import { supabase } from '../lib/supabase'

type Resource = { id: string; title: string; url: string; created_at: string }

export function ResourcesPage() {
  const { user } = useAuth()
  const [resources, setResources] = useState<Resource[]>([])
  const [error, setError] = useState('')

  const load = useCallback(async () => {
    if (!supabase || !user) return
    const { data, error: loadError } = await supabase.from('resources').select('*').eq('user_id', user.id).order('created_at', { ascending: false })
    if (loadError) setError(loadError.message)
    setResources((data ?? []) as Resource[])
  }, [user])

  useEffect(() => {
    if (!supabase || !user) return
    let active = true
    void supabase
      .from('resources')
      .select('*')
      .eq('user_id', user.id)
      .order('created_at', { ascending: false })
      .then(({ data, error: loadError }) => {
        if (!active) return
        if (loadError) setError(loadError.message)
        setResources((data ?? []) as Resource[])
      })
    return () => { active = false }
  }, [user])

  async function add(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setError('')
    if (!supabase || !user) return
    const form = new FormData(event.currentTarget)
    const title = String(form.get('title') ?? '').trim()
    const url = String(form.get('url') ?? '').trim()
    if (!title || !url) { setError('Title and URL are required.') ; return }
    try {
      const parsed = new URL(url)
      if (!['http:', 'https:'].includes(parsed.protocol)) throw new Error()
    } catch {
      setError('Enter a valid HTTP or HTTPS URL.')
      return
    }
    const { error: insertError } = await supabase.from('resources').insert({ user_id: user.id, title, url })
    if (insertError) setError(insertError.message)
    else { event.currentTarget.reset(); await load() }
  }

  async function remove(id: string) {
    if (!supabase || !window.confirm('Remove this resource?')) return
    await supabase.from('resources').delete().eq('id', id)
    await load()
  }

  return (
    <div>
      <header className="page-header"><div><p className="eyebrow">Workspace</p><h1>Resources</h1></div></header>
      {error && <div className="alert error" role="alert">{error}</div>}
      <section className="form-panel">
        <h2>Save resource link</h2>
        <form onSubmit={add}>
          <label>Title<input name="title" required maxLength={160} /></label>
          <label>URL<input name="url" type="url" required placeholder="https://" /></label>
          <button className="primary-button" type="submit">Save resource</button>
        </form>
      </section>
      <section className="record-grid" aria-label="Resource list">
        {resources.map((item) => (
          <article key={item.id}>
            <h2>{item.title}</h2>
            <a href={item.url} target="_blank" rel="noreferrer">{item.url}</a>
            <button type="button" className="text-button danger" onClick={() => remove(item.id)}>Remove</button>
          </article>
        ))}
        {!resources.length && <div className="empty-inline">No resource links have been saved.</div>}
      </section>
    </div>
  )
}

export function SettingsPage() {
  const { user, profile, refreshProfile, signOut } = useAuth()
  const [draft, setDraft] = useState<{
    displayName?: string
    university?: string
    degreeProgram?: string
    currentSemesterNumber?: string
  }>({})
  const displayName = draft.displayName ?? profile?.display_name ?? ''
  const university = draft.university ?? profile?.university ?? ''
  const degreeProgram = draft.degreeProgram ?? profile?.degree_program ?? ''
  const currentSemesterNumber = draft.currentSemesterNumber
    ?? profile?.current_semester_number?.toString()
    ?? ''
  const [status, setStatus] = useState('')

  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setStatus('')
    if (!supabase || !user) {
      setStatus('Your session is unavailable. Please sign in again.')
      return
    }

    const semesterNumber = Number(currentSemesterNumber)
    if (
      !displayName.trim() ||
      !university.trim() ||
      !degreeProgram.trim() ||
      !Number.isInteger(semesterNumber) ||
      semesterNumber < 1
    ) {
      setStatus('Complete all required profile fields with a positive semester number.')
      return
    }

    const { data, error } = await supabase
      .from('profiles')
      .update({
        display_name: displayName.trim(),
        university: university.trim(),
        degree_program: degreeProgram.trim(),
        current_semester_number: semesterNumber,
      })
      .eq('id', user.id)
      .select('id')
      .maybeSingle()

    if (error) {
      setStatus(error.message)
      return
    }
    if (!data) {
      setStatus('Your profile could not be saved. Please retry.')
      return
    }

    await refreshProfile()
    setStatus('Profile saved.')
  }

  return (
    <div>
      <header className="page-header"><div><p className="eyebrow">Account</p><h1>Settings</h1></div></header>
      {status && <div className="alert" role="status">{status}</div>}
      <section className="form-panel">
        <h2>Profile</h2>
        <p className="muted">Signed in as {user?.email}</p>
        <form onSubmit={save}>
          <label>Full name<input value={displayName} onChange={(event) => setDraft((current) => ({ ...current, displayName: event.target.value }))} required maxLength={100} /></label>
          <label>University<input value={university} onChange={(event) => setDraft((current) => ({ ...current, university: event.target.value }))} required maxLength={200} /></label>
          <label>Degree or program<input value={degreeProgram} onChange={(event) => setDraft((current) => ({ ...current, degreeProgram: event.target.value }))} required maxLength={100} /></label>
          <label>
            Current semester number
            <input
              value={currentSemesterNumber}
              onChange={(event) => setDraft((current) => ({ ...current, currentSemesterNumber: event.target.value }))}
              type="number"
              min="1"
              step="1"
              required
            />
          </label>
          <button className="primary-button" type="submit">Save profile</button>
        </form>
      </section>
      <section className="danger-panel">
        <h2>Session</h2>
        <p>Sign out from this browser and clear the active Supabase session.</p>
        <button type="button" className="secondary-button" onClick={() => void signOut()}>Sign out</button>
      </section>
    </div>
  )
}
