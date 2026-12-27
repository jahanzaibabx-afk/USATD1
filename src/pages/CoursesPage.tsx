import { useCallback, useEffect, useState, type FormEvent } from 'react'
import { useAuth } from '../auth/useAuth'
import {
  createGuestRecord,
  readGuestRecords,
  writeGuestRecords,
} from '../lib/guestWorkspace'
import { supabase } from '../lib/supabase'
import type { Assignment, Course, Semester } from '../types/models'

function isValidDateOnly(value: unknown): value is string {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false
  const timestamp = Date.parse(value + 'T00:00:00.000Z')
  return (
    Number.isFinite(timestamp) &&
    new Date(timestamp).toISOString().slice(0, 10) === value
  )
}

function isGuestSemester(value: unknown): value is Semester {
  if (!value || typeof value !== 'object') return false
  const item = value as Record<string, unknown>
  return (
    typeof item.id === 'string' &&
    typeof item.user_id === 'string' &&
    typeof item.name === 'string' &&
    isValidDateOnly(item.start_date) &&
    isValidDateOnly(item.end_date) &&
    ['active', 'completed', 'archived'].includes(String(item.status)) &&
    typeof item.created_at === 'string' &&
    Number.isFinite(Date.parse(item.created_at)) &&
    typeof item.updated_at === 'string' &&
    Number.isFinite(Date.parse(item.updated_at))
  )
}

function isGuestCourse(value: unknown): value is Course {
  if (!value || typeof value !== 'object') return false
  const item = value as Record<string, unknown>
  return (
    typeof item.id === 'string' &&
    typeof item.user_id === 'string' &&
    typeof item.semester_id === 'string' &&
    typeof item.name === 'string' &&
    (item.code === null || typeof item.code === 'string') &&
    (item.instructor === null || typeof item.instructor === 'string') &&
    typeof item.color === 'string' &&
    typeof item.created_at === 'string' &&
    Number.isFinite(Date.parse(item.created_at)) &&
    typeof item.updated_at === 'string' &&
    Number.isFinite(Date.parse(item.updated_at))
  )
}

function isGuestAssignment(value: unknown): value is Assignment {
  if (!value || typeof value !== 'object') return false
  const item = value as Record<string, unknown>
  return (
    typeof item.id === 'string' &&
    typeof item.user_id === 'string' &&
    (item.course_id === null || typeof item.course_id === 'string') &&
    typeof item.title === 'string' &&
    (item.description === null || typeof item.description === 'string') &&
    typeof item.deadline === 'string' &&
    Number.isFinite(Date.parse(item.deadline)) &&
    ['low', 'medium', 'high'].includes(String(item.priority)) &&
    ['pending', 'completed'].includes(String(item.status)) &&
    typeof item.created_at === 'string' &&
    Number.isFinite(Date.parse(item.created_at)) &&
    typeof item.updated_at === 'string' &&
    Number.isFinite(Date.parse(item.updated_at))
  )
}

export function CoursesPage() {
  const { user } = useAuth()
  const [courses, setCourses] = useState<Course[]>([])
  const [semesters, setSemesters] = useState<Semester[]>([])
  const [error, setError] = useState('')

  const load = useCallback(async () => {
    if (!user) {
      const guestCourses = readGuestRecords('courses').filter(isGuestCourse)
      const guestSemesters = readGuestRecords('semesters').filter(isGuestSemester)

      setCourses(guestCourses.sort((a, b) => a.name.localeCompare(b.name)))
      setSemesters(
        guestSemesters.sort(
          (a, b) => Date.parse(b.start_date) - Date.parse(a.start_date),
        ),
      )
      return
    }

    if (!supabase) return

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
    if (!user) {
      void load()
      return
    }

    if (!supabase) return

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
  }, [user, load])

  async function add(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setError('')
    const form = new FormData(event.currentTarget)
    const name = String(form.get('name') ?? '').trim()
    const semester_id = String(form.get('semester_id') ?? '')
    const code = String(form.get('code') ?? '').trim() || null
    const instructor = String(form.get('instructor') ?? '').trim() || null

    if (!name || !semester_id) {
      setError('Course name and semester are required.')
      return
    }

    if (!user) {
      const guestSemesters = readGuestRecords('semesters').filter(isGuestSemester)

      if (!guestSemesters.some((item) => item.id === semester_id)) {
        setError('Select a valid semester before adding this course.')
        return
      }

      const currentCourses = readGuestRecords('courses').filter(isGuestCourse)
      const newCourse = createGuestRecord<Course>({
        semester_id,
        name,
        code,
        instructor,
        color: '#64748b',
      })
      const nextCourses = [...currentCourses, newCourse]

      if (!writeGuestRecords('courses', nextCourses)) {
        setError('The course could not be saved in this browser. Check available storage and try again.')
        return
      }

      setCourses(nextCourses.sort((a, b) => a.name.localeCompare(b.name)))
      event.currentTarget.reset()
      return
    }

    if (!supabase) return

    const { error: insertError } = await supabase.from('courses').insert({
      user_id: user.id,
      semester_id,
      name,
      code,
      instructor,
    })

    if (insertError) setError(insertError.message)
    else {
      event.currentTarget.reset()
      await load()
    }
  }

  async function remove(id: string) {
    if (!window.confirm('Delete this course and its related assignments?')) return

    if (!user) {
      const previousCourses = readGuestRecords('courses').filter(isGuestCourse)
      const previousAssignments = readGuestRecords('assignments').filter(isGuestAssignment)

      const nextCourses = previousCourses.filter((item) => item.id !== id)
      const nextAssignments = previousAssignments.filter((item) => item.course_id !== id)

      if (!writeGuestRecords('assignments', nextAssignments)) {
        setError('The course could not be deleted because browser storage could not be updated.')
        return
      }

      if (!writeGuestRecords('courses', nextCourses)) {
        const rolledBack = writeGuestRecords('assignments', previousAssignments)
        setError(
          rolledBack
            ? 'The course could not be deleted because browser storage could not be updated. No changes were kept.'
            : 'Storage failed and rollback was unsuccessful. Reload the page and check your workspace data.',
        )
        return
      }

      setCourses(nextCourses)
      return
    }

    if (!supabase) return

    const { error: deleteError } = await supabase
      .from('courses')
      .delete()
      .eq('id', id)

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
