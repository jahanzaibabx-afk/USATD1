import { useCallback, useEffect, useState, type FormEvent } from 'react'
import { useAuth } from '../auth/useAuth'
import { supabase } from '../lib/supabase'
import type { Semester } from '../types/models'

export function SemestersPage() {
  const { user } = useAuth()
  const [records, setRecords] = useState<Semester[]>([])
  const [error, setError] = useState('')

  const load = useCallback(async () => {
    if (!supabase || !user) return
    const { data, error: loadError } = await supabase.from('semesters').select('*').eq('user_id', user.id).order('start_date', { ascending: false })
    if (loadError) setError(loadError.message)
    setRecords((data ?? []) as Semester[])
  }, [user])

  useEffect(() => {
    if (!supabase || !user) return
    let active = true
    void supabase
      .from('semesters')
      .select('*')
      .eq('user_id', user.id)
      .order('start_date', { ascending: false })
      .then(({ data, error: loadError }) => {
        if (!active) return
        if (loadError) setError(loadError.message)
        setRecords((data ?? []) as Semester[])
      })
    return () => { active = false }
  }, [user])

  async function add(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setError('')
    if (!supabase || !user) return
    const form = new FormData(event.currentTarget)
    const name = String(form.get('name') ?? '').trim()
    const start_date = String(form.get('start_date') ?? '')
    const end_date = String(form.get('end_date') ?? '')
    if (!name || !start_date || !end_date) { setError('Name, start date and end date are required.') ; return }
    if (end_date < start_date) { setError('End date must be on or after start date.') ; return }
    const { error: insertError } = await supabase.from('semesters').insert({ user_id: user.id, name, start_date, end_date })
    if (insertError) setError(insertError.message)
    else { event.currentTarget.reset(); await load() }
  }

  async function remove(id: string) {
    if (!supabase) return
    if (!window.confirm('Delete this semester? This will also remove courses and assignments associated through the database rules.')) return
    const { error: deleteError } = await supabase.from('semesters').delete().eq('id', id)
    if (deleteError) setError(deleteError.message)
    else await load()
  }

  return (
    <div>
      <header className="page-header"><div><p className="eyebrow">Workspace</p><h1>Semesters</h1></div></header>
      {error && <div className="alert error" role="alert">{error}</div>}
      <section className="form-panel">
        <h2>Create semester</h2>
        <form onSubmit={add}>
          <label>Name<input name="name" required maxLength={100} /></label>
          <div className="form-grid">
            <label>Start date<input name="start_date" type="date" required /></label>
            <label>End date<input name="end_date" type="date" required /></label>
          </div>
          <button className="primary-button" type="submit">Create semester</button>
        </form>
      </section>
      {
        <section className="record-grid" aria-label="Semester list">
          {records.map((item) => (
            <article key={item.id}>
              <div><span className={`status ${item.status}`}>{item.status}</span><h2>{item.name}</h2></div>
              <p>{item.start_date} to {item.end_date}</p>
              <button className="text-button danger" type="button" onClick={() => remove(item.id)}>Delete</button>
            </article>
          ))}
          {!records.length && <div className="empty-inline">No semesters have been created.</div>}
        </section>
      }
    </div>
  )
}
