import { useCallback, useEffect, useState, type FormEvent } from 'react'
import { useAuth } from '../auth/useAuth'
import {
  createGuestRecord,
  readGuestRecords,
  writeGuestRecords,
} from '../lib/guestWorkspace'
import { supabase } from '../lib/supabase'
import type { Assignment, Course } from '../types/models'

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null
}

function isValidDate(value: unknown): value is string {
  return typeof value === 'string' && Number.isFinite(Date.parse(value))
}

function isGuestCourse(value: unknown): value is Course {
  if (!isRecord(value)) return false

  return (
    typeof value.id === 'string' &&
    typeof value.user_id === 'string' &&
    typeof value.semester_id === 'string' &&
    typeof value.name === 'string' &&
    (value.code === null || typeof value.code === 'string') &&
    (value.instructor === null || typeof value.instructor === 'string') &&
    typeof value.color === 'string' &&
    isValidDate(value.created_at) &&
    isValidDate(value.updated_at)
  )
}

function isGuestAssignment(value: unknown): value is Assignment {
  if (!isRecord(value)) return false

  return (
    typeof value.id === 'string' &&
    typeof value.user_id === 'string' &&
    (value.course_id === null || typeof value.course_id === 'string') &&
    typeof value.title === 'string' &&
    (value.description === null || typeof value.description === 'string') &&
    isValidDate(value.deadline) &&
    (value.priority === 'low' || value.priority === 'medium' || value.priority === 'high') &&
    (value.status === 'pending' || value.status === 'completed') &&
    isValidDate(value.created_at) &&
    isValidDate(value.updated_at)
  )
}

function isAssignmentPriority(value: string): value is Assignment['priority'] {
  return value === 'low' || value === 'medium' || value === 'high'
}

export function AssignmentsPage() {
  const { user } = useAuth()
  const [assignments, setAssignments] = useState<Assignment[]>([])
  const [courses, setCourses] = useState<Course[]>([])
  const [error, setError] = useState('')

  const load = useCallback(async () => {
    if (!user) {
      const guestAssignments = readGuestRecords('assignments')
        .filter(isGuestAssignment)
        .sort((a, b) => Date.parse(a.deadline) - Date.parse(b.deadline))
      const guestCourses = readGuestRecords('courses')
        .filter(isGuestCourse)
        .sort((a, b) => a.name.localeCompare(b.name))

      setAssignments(guestAssignments)
      setCourses(guestCourses)
      return
    }

    if (!supabase) return

    const [assignmentResult, courseResult] = await Promise.all([
      supabase.from('assignments').select('*').eq('user_id', user.id).order('deadline'),
      supabase.from('courses').select('*').eq('user_id', user.id).order('name'),
    ])

    if (assignmentResult.error) setError(assignmentResult.error.message)
    setAssignments((assignmentResult.data ?? []) as Assignment[])
    setCourses((courseResult.data ?? []) as Course[])
  }, [user])

  useEffect(() => {
    if (!user) {
      void load()
      return
    }

    if (!supabase) return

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
  }, [user, load])

  async function add(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setError('')

    const formElement = event.currentTarget
    const form = new FormData(formElement)
    const title = String(form.get('title') ?? '').trim()
    const deadline = String(form.get('deadline') ?? '')
    const courseId = String(form.get('course_id') ?? '') || null
    const description = String(form.get('description') ?? '').trim() || null
    const priority = String(form.get('priority') ?? 'medium')

    if (!title || !deadline) {
      setError('Title and deadline are required.')
      return
    }

    if (!user) {
      if (!isValidDate(deadline) || !isAssignmentPriority(priority)) {
        setError('Enter a valid deadline and priority.')
        return
      }

      if (courseId && !courses.some((course) => course.id === courseId)) {
        setError('Select a valid course.')
        return
      }

      const assignment = createGuestRecord<Assignment>({
        course_id: courseId,
        title,
        description,
        deadline: new Date(deadline).toISOString(),
        priority,
        status: 'pending',
      })

      const records = readGuestRecords('assignments').filter(isGuestAssignment)
      const updatedRecords = [...records, assignment]

      if (!writeGuestRecords('assignments', updatedRecords)) {
        setError('Assignment could not be saved on this device.')
        return
      }

      setAssignments(
        updatedRecords.sort((a, b) => Date.parse(a.deadline) - Date.parse(b.deadline)),
      )
      formElement.reset()
      return
    }

    if (!supabase) return

    const { error: insertError } = await supabase.from('assignments').insert({
      user_id: user.id,
      course_id: courseId,
      title,
      description,
      deadline,
      priority,
    })

    if (insertError) setError(insertError.message)
    else {
      formElement.reset()
      await load()
    }
  }

  async function toggle(item: Assignment) {
    const status: Assignment['status'] = item.status === 'completed' ? 'pending' : 'completed'

    if (!user) {
      const records = readGuestRecords('assignments').filter(isGuestAssignment)
      const updatedRecords = records.map((record) =>
        record.id === item.id
          ? { ...record, status, updated_at: new Date().toISOString() }
          : record,
      )

      if (!writeGuestRecords('assignments', updatedRecords)) {
        setError('Assignment could not be updated on this device.')
        return
      }

      setAssignments(
        updatedRecords.sort((a, b) => Date.parse(a.deadline) - Date.parse(b.deadline)),
      )
      return
    }

    if (!supabase) return

    const { error: updateError } = await supabase
      .from('assignments')
      .update({ status })
      .eq('id', item.id)

    if (updateError) setError(updateError.message)
    else await load()
  }

  async function remove(id: string) {
    if (!window.confirm('Delete this assignment?')) return

    if (!user) {
      const records = readGuestRecords('assignments').filter(isGuestAssignment)
      const updatedRecords = records.filter((record) => record.id !== id)

      if (!writeGuestRecords('assignments', updatedRecords)) {
        setError('Assignment could not be deleted from this device.')
        return
      }

      setAssignments(updatedRecords)
      return
    }

    if (!supabase) return

    const { error: deleteError } = await supabase
      .from('assignments')
      .delete()
      .eq('id', id)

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
