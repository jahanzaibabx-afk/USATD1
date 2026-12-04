import { useCallback, useEffect, useState, type FormEvent } from 'react'
import { useAuth } from '../auth/useAuth'
import { supabase } from '../lib/supabase'
import type { Assignment, Course } from '../types/models'

export function AssignmentsPage() {
  const { user } = useAuth()
  const [assignments, setAssignments] = useState<Assignment[]>([])
  const [courses, setCourses] = useState<Course[]>([])
  const [error, setError] = useState('')

  const load = useCallback(async () => {
    if (!supabase || !user) return
    const [assignmentResult, courseResult] = await Promise.all([
      supabase.from('assignments').select('*').eq('user_id', user.id).order('deadline'),
      supabase.from('courses').select('*').eq('user_id', user.id).order('name'),
    ])
    if (assignmentResult.error) setError(assignmentResult.error.message)
    setAssignments((assignmentResult.data ?? []) as Assignment[])
    setCourses((courseResult.data ?? []) as Course[])
  }, [user])

  useEffect(() => {
    if (!supabase || !user) return
    let active = true
    void Promise.all([
      supabase.from('assignments').select('*').eq('user_id', user.id).order('deadline'),
      supabase.from('courses').select('*').eq('user_id', user.id).order('name'),
    ]).then(([assignmentResult, courseResult]) => {
      if (!active) return
      if (assignmentResult.error) setError(assignmentResult.error.message)
      setAssignments((assignmentResult.data ?? []) as Assignment[])
      setCourses((courseResult.data ?? []) as Course[])
    })
    return () => { active = false }
  }, [user])

  async function add(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setError('')
    if (!supabase || !user) return
    const form = new FormData(event.currentTarget)
    const title = String(form.get('title') ?? '').trim()
    const deadline = String(form.get('deadline') ?? '')
    if (!title || !deadline) { setError('Title and deadline are required.') ; return }
    const { error: insertError } = await supabase.from('assignments').insert({
      user_id: user.id,
      course_id: String(form.get('course_id') ?? '') || null,
      title,
      description: String(form.get('description') ?? '').trim() || null,
      deadline,
      priority: String(form.get('priority') ?? 'medium'),
    })
    if (insertError) setError(insertError.message)
    else { event.currentTarget.reset(); await load() }
  }

  async function toggle(item: Assignment) {
    if (!supabase) return
    const status = item.status === 'completed' ? 'pending' : 'completed'
    const { error: updateError } = await supabase.from('assignments').update({ status }).eq('id', item.id)
    if (updateError) setError(updateError.message)
    else await load()
  }

  async function remove(id: string) {
    if (!supabase || !window.confirm('Delete this assignment?')) return
    const { error: deleteError } = await supabase.from('assignments').delete().eq('id', id)
    if (deleteError) setError(deleteError.message)
    else await load()
  }

  return (
    <div>
      <header className="page-header"><div><p className="eyebrow">Workspace</p><h1>Assignments</h1></div></header>
      {error && <div className="alert error" role="alert">{error}</div>}
      <section className="form-panel">
        <h2>Add assignment</h2>
        <form onSubmit={add}>
          <label>Title<input name="title" required maxLength={160} /></label>
          <label>Description<textarea name="description" maxLength={2000} /></label>
          <div className="form-grid">
            <label>Deadline<input name="deadline" type="datetime-local" required /></label>
            <label>Priority<select name="priority"><option value="low">Low</option><option value="medium" selected>Medium</option><option value="high">High</option></select></label>
          </div>
          <label>Course (optional)<select name="course_id"><option value="">No course</option>{courses.map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}</select></label>
          <button className="primary-button" type="submit">Add assignment</button>
        </form>
      </section>
      {
        <section className="record-list full-list" aria-label="Assignment list">
          {assignments.map((item) => {
            const overdue = item.status === 'pending' && new Date(item.deadline) < new Date()
            return (
              <article key={item.id}>
                <button className="completion-toggle" type="button" onClick={() => toggle(item)} aria-label={item.status === 'completed' ? `Mark ${item.title} pending` : `Mark ${item.title} completed`}>
                  {item.status === 'completed' ? 'Completed' : 'Pending'}
                </button>
                <div><h2>{item.title}</h2><p>{item.description || 'No description'}</p></div>
                <time className={overdue ? 'overdue' : ''} dateTime={item.deadline}>{new Date(item.deadline).toLocaleString()}</time>
                <button className="text-button danger" type="button" onClick={() => remove(item.id)}>Delete</button>
              </article>
            )
          })}
          {!assignments.length && <div className="empty-inline">No assignments have been added.</div>}
        </section>
      }
    </div>
  )
}
