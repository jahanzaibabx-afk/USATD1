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

export function SemestersPage() {
  const { user } = useAuth()
  const [records, setRecords] = useState<Semester[]>([])
  const [error, setError] = useState('')

  const load = useCallback(async () => {
    if (!user) {
      const guestRecords = readGuestRecords('semesters').filter(isGuestSemester)
      setRecords(
        guestRecords.sort(
          (a, b) => Date.parse(b.start_date) - Date.parse(a.start_date),
        ),
      )
      return
    }

    if (!supabase) return

    const { data, error: loadError } = await supabase
      .from('semesters')
      .select('*')
      .eq('user_id', user.id)
      .order('start_date', { ascending: false })

    if (loadError) setError(loadError.message)
    setRecords((data ?? []) as Semester[])
  }, [user])

  useEffect(() => {
    if (!user) {
      void load()
      return
    }

    if (!supabase) return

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
  }, [user, load])

  async function add(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setError('')
    const form = new FormData(event.currentTarget)
    const name = String(form.get('name') ?? '').trim()
    const start_date = String(form.get('start_date') ?? '')
    const end_date = String(form.get('end_date') ?? '')

    if (!name || !start_date || !end_date) {
      setError('Name, start date and end date are required.')
      return
    }

    if (
      !isValidDateOnly(start_date) ||
      !isValidDateOnly(end_date) ||
      end_date < start_date
    ) {
      setError('Enter valid dates. End date must be on or after start date.')
      return
    }

    if (!user) {
      const currentRecords = readGuestRecords('semesters').filter(isGuestSemester)
      const newRecord = createGuestRecord<Semester>({
        name,
        start_date,
        end_date,
        status: 'active',
      })
      const nextRecords = [...currentRecords, newRecord]

      if (!writeGuestRecords('semesters', nextRecords)) {
        setError('The semester could not be saved in this browser. Check available storage and try again.')
        return
      }

      setRecords(
        nextRecords.sort(
          (a, b) => Date.parse(b.start_date) - Date.parse(a.start_date),
        ),
      )
      event.currentTarget.reset()
      return
    }

    if (!supabase) return

    const { error: insertError } = await supabase
      .from('semesters')
      .insert({ user_id: user.id, name, start_date, end_date })

    if (insertError) setError(insertError.message)
    else {
      event.currentTarget.reset()
      await load()
    }
  }

  async function remove(id: string) {
    if (!window.confirm('Delete this semester? This will also remove courses and assignments associated through the database rules.')) return

    if (!user) {
      const previousSemesters = readGuestRecords('semesters').filter(isGuestSemester)
      const previousCourses = readGuestRecords('courses').filter(isGuestCourse)
      const previousAssignments = readGuestRecords('assignments').filter(isGuestAssignment)

      const removedCourseIds = new Set(
        previousCourses
          .filter((item) => item.semester_id === id)
          .map((item) => item.id),
      )

      const nextSemesters = previousSemesters.filter((item) => item.id !== id)
      const nextCourses = previousCourses.filter((item) => item.semester_id !== id)
      const nextAssignments = previousAssignments.filter(
        (item) => !item.course_id || !removedCourseIds.has(item.course_id),
      )

      if (!writeGuestRecords('courses', nextCourses)) {
        setError('The semester could not be deleted because browser storage could not be updated.')
        return
      }

      if (!writeGuestRecords('assignments', nextAssignments)) {
        const rolledBack = writeGuestRecords('courses', previousCourses)
        setError(
          rolledBack
            ? 'The semester could not be deleted because browser storage could not be updated. No changes were kept.'
            : 'Storage failed and rollback was unsuccessful. Reload the page and check your workspace data.',
        )
        return
      }

      if (!writeGuestRecords('semesters', nextSemesters)) {
        const assignmentsRolledBack = writeGuestRecords('assignments', previousAssignments)
        const coursesRolledBack = writeGuestRecords('courses', previousCourses)
        setError(
          assignmentsRolledBack && coursesRolledBack
            ? 'The semester could not be deleted because browser storage could not be updated. No changes were kept.'
            : 'Storage failed and rollback was unsuccessful. Reload the page and check your workspace data.',
        )
        return
      }

      setRecords(nextSemesters)
      return
    }

    if (!supabase) return

    const { error: deleteError } = await supabase
      .from('semesters')
      .delete()
      .eq('id', id)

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
