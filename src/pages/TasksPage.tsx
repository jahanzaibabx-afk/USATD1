import { useCallback, useEffect, useState, type FormEvent } from 'react'
import { useAuth } from '../auth/useAuth'
import { supabase } from '../lib/supabase'
import type { Task } from '../types/models'

export function TasksPage() {
  const { user } = useAuth()
  const [tasks, setTasks] = useState<Task[]>([])
  const [error, setError] = useState('')

  const load = useCallback(async () => {
    if (!supabase || !user) return
    const { data, error: loadError } = await supabase.from('tasks').select('*').eq('user_id', user.id).order('created_at', { ascending: false })
    if (loadError) setError(loadError.message)
    setTasks((data ?? []) as Task[])
  }, [user])

  useEffect(() => {
    if (!supabase || !user) return
    let active = true
    void supabase
      .from('tasks')
      .select('*')
      .eq('user_id', user.id)
      .order('created_at', { ascending: false })
      .then(({ data, error: loadError }) => {
        if (!active) return
        if (loadError) setError(loadError.message)
        setTasks((data ?? []) as Task[])
      })
    return () => { active = false }
  }, [user])

  async function add(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!supabase || !user) return
    const form = new FormData(event.currentTarget)
    const title = String(form.get('title') ?? '').trim()
    if (!title) { setError('Task title is required.') ; return }
    const { error: insertError } = await supabase.from('tasks').insert({
      user_id: user.id,
      title,
      notes: String(form.get('notes') ?? '').trim() || null,
      due_date: String(form.get('due_date') ?? '') || null,
    })
    if (insertError) setError(insertError.message)
    else { event.currentTarget.reset(); await load() }
  }

  async function toggle(item: Task) {
    if (!supabase) return
    const status = item.status === 'completed' ? 'pending' : 'completed'
    await supabase.from('tasks').update({ status }).eq('id', item.id)
    await load()
  }

  async function remove(id: string) {
    if (!supabase || !window.confirm('Delete this task?')) return
    await supabase.from('tasks').delete().eq('id', id)
    await load()
  }

  return (
    <div>
      <header className="page-header"><div><p className="eyebrow">Workspace</p><h1>Study Tasks</h1></div></header>
      {error && <div className="alert error" role="alert">{error}</div>}
      <section className="form-panel">
        <h2>Add study task</h2>
        <form onSubmit={add}>
          <label>Title<input name="title" required maxLength={160} /></label>
          <label>Notes<textarea name="notes" maxLength={2000} /></label>
          <label>Due date<input name="due_date" type="date" /></label>
          <button className="primary-button" type="submit">Add task</button>
        </form>
      </section>
      <section className="record-list full-list" aria-label="Task list">
        {tasks.map((item) => (
          <article key={item.id}>
            <button type="button" className="completion-toggle" onClick={() => toggle(item)}>{item.status === 'completed' ? 'Completed' : 'Pending'}</button>
            <div><h2>{item.title}</h2><p>{item.notes || 'No notes'}</p></div>
            {item.due_date && <time dateTime={item.due_date}>{item.due_date}</time>}
            <button type="button" className="text-button danger" onClick={() => remove(item.id)}>Delete</button>
          </article>
        ))}
        {!tasks.length && <div className="empty-inline">No study tasks have been added.</div>}
      </section>
    </div>
  )
}
