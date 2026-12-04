import { useCallback, useEffect, useState, type FormEvent } from 'react'
import { useAuth } from '../auth/useAuth'
import { supabase } from '../lib/supabase'
import type { Course, Semester } from '../types/models'

export function CoursesPage() {
  const { user } = useAuth()
  const [courses, setCourses] = useState<Course[]>([])
  const [semesters, setSemesters] = useState<Semester[]>([])
  const [error, setError] = useState('')

  const load = useCallback(async () => {
    if (!supabase || !user) return
    const [courseResult, semesterResult] = await Promise.all([
      supabase.from('courses').select('*').eq('user_id', user.id).order('name'),
      supabase.from('semesters').select('*').eq('user_id', user.id).order('start_date', { ascending: false }),
    ])
    if (courseResult.error) setError(courseResult.error.message)
    if (semesterResult.error) setError(semesterResult.error.message)
    setCourses((courseResult.data ?? []) as Course[])
    setSemesters((semesterResult.data ?? []) as Semester[])
  }, [user])

  useEffect(() => {
    if (!supabase || !user) return
    let active = true
    void Promise.all([
      supabase.from('courses').select('*').eq('user_id', user.id).order('name'),
      supabase.from('semesters').select('*').eq('user_id', user.id).order('start_date', { ascending: false }),
    ]).then(([courseResult, semesterResult]) => {
      if (!active) return
      if (courseResult.error) setError(courseResult.error.message)
      if (semesterResult.error) setError(semesterResult.error.message)
      setCourses((courseResult.data ?? []) as Course[])
      setSemesters((semesterResult.data ?? []) as Semester[])
    })
    return () => { active = false }
  }, [user])

  async function add(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setError('')
    if (!supabase || !user) return
    const form = new FormData(event.currentTarget)
    const name = String(form.get('name') ?? '').trim()
    const semester_id = String(form.get('semester_id') ?? '')
    if (!name || !semester_id) { setError('Course name and semester are required.') ; return }
    const { error: insertError } = await supabase.from('courses').insert({
      user_id: user.id,
      semester_id,
      name,
      code: String(form.get('code') ?? '').trim() || null,
      instructor: String(form.get('instructor') ?? '').trim() || null,
    })
    if (insertError) setError(insertError.message)
    else { event.currentTarget.reset(); await load() }
  }

  async function remove(id: string) {
    if (!supabase || !window.confirm('Delete this course and its related assignments?')) return
    const { error: deleteError } = await supabase.from('courses').delete().eq('id', id)
    if (deleteError) setError(deleteError.message)
    else await load()
  }

  return (
    <div>
      <header className="page-header"><div><p className="eyebrow">Workspace</p><h1>Courses</h1></div></header>
      {error && <div className="alert error" role="alert">{error}</div>}
      <section className="form-panel">
        <h2>Add course</h2>
        {semesters.length ? (
          <form onSubmit={add}>
            <div className="form-grid">
              <label>Name<input name="name" required maxLength={100} /></label>
              <label>Course code<input name="code" maxLength={30} /></label>
            </div>
            <div className="form-grid">
              <label>Instructor<input name="instructor" maxLength={100} /></label>
              <label>Semester<select name="semester_id" required><option value="">Select semester</option>{semesters.map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}</select></label>
            </div>
            <button className="primary-button" type="submit">Add course</button>
          </form>
        ) : <p>Create a semester before adding a course.</p>}
      </section>
      {
        <section className="record-grid" aria-label="Course list">
          {courses.map((item) => (
            <article key={item.id}>
              <h2>{item.name}</h2>
              {item.code && <p><strong>{item.code}</strong></p>}
              {item.instructor && <p>{item.instructor}</p>}
              <button className="text-button danger" type="button" onClick={() => remove(item.id)}>Delete</button>
            </article>
          ))}
          {!courses.length && <div className="empty-inline">No courses have been added.</div>}
        </section>
      }
    </div>
  )
}
