import { useCallback, useEffect, useState, type FormEvent } from 'react'
import { useAuth } from '../auth/useAuth'
import {
  createGuestRecord,
  readGuestRecords,
  writeGuestRecords,
} from '../lib/guestWorkspace'
import { supabase } from '../lib/supabase'
import type { Task } from '../types/models'

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null
}

function isValidDate(value: unknown): value is string {
  return typeof value === 'string' && Number.isFinite(Date.parse(value))
}

function isValidDateOnly(value: unknown): value is string {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false

  const date = new Date(`${value}T00:00:00.000Z`)
  return Number.isFinite(date.getTime()) && date.toISOString().slice(0, 10) === value
}

function isGuestTask(value: unknown): value is Task {
  if (!isRecord(value)) return false

  return (
    typeof value.id === 'string' &&
    typeof value.user_id === 'string' &&
    typeof value.title === 'string' &&
    (value.notes === null || typeof value.notes === 'string') &&
    (value.due_date === null || isValidDateOnly(value.due_date)) &&
    (value.status === 'pending' || value.status === 'completed') &&
    isValidDate(value.created_at) &&
    isValidDate(value.updated_at)
  )
}

export function TasksPage() {
  const { user } = useAuth()
  const [tasks, setTasks] = useState<Task[]>([])
  const [error, setError] = useState('')

  const load = useCallback(async () => {
    if (!user) {
      const guestTasks = readGuestRecords('tasks')
        .filter(isGuestTask)
        .sort((a, b) => Date.parse(b.created_at) - Date.parse(a.created_at))

      setTasks(guestTasks)
      return
    }

    if (!supabase) return

    const { data, error: loadError } = await supabase
      .from('tasks')
      .select('*')
      .eq('user_id', user.id)
      .order('created_at', { ascending: false })

    if (loadError) setError(loadError.message)
    setTasks((data ?? []) as Task[])
  }, [user])

  useEffect(() => {
    if (!user) {
      void load()
      return
    }

    if (!supabase) return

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
  }, [user, load])

  async function add(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setError('')

    const formElement = event.currentTarget
    const form = new FormData(formElement)
    const title = String(form.get('title') ?? '').trim()
    const notes = String(form.get('notes') ?? '').trim() || null
    const dueDate = String(form.get('due_date') ?? '') || null

    if (!title) {
      setError('Task title is required.')
      return
    }

    if (!user) {
      if (dueDate && !isValidDateOnly(dueDate)) {
        setError('Enter a valid due date.')
        return
      }

      const task = createGuestRecord<Task>({
        title,
        notes,
        due_date: dueDate,
        status: 'pending',
      })

      const records = readGuestRecords('tasks').filter(isGuestTask)
      const updatedRecords = [...records, task]

      if (!writeGuestRecords('tasks', updatedRecords)) {
        setError('Task could not be saved on this device.')
        return
      }

      setTasks(
        updatedRecords.sort((a, b) => Date.parse(b.created_at) - Date.parse(a.created_at)),
      )
      formElement.reset()
      return
    }

    if (!supabase) return

    const { error: insertError } = await supabase.from('tasks').insert({
      user_id: user.id,
      title,
      notes,
      due_date: dueDate,
    })

    if (insertError) setError(insertError.message)
    else {
      formElement.reset()
      await load()
    }
  }

  async function toggle(item: Task) {
    const status: Task['status'] = item.status === 'completed' ? 'pending' : 'completed'

    if (!user) {
      const records = readGuestRecords('tasks').filter(isGuestTask)
      const updatedRecords = records.map((record) =>
        record.id === item.id
          ? { ...record, status, updated_at: new Date().toISOString() }
          : record,
      )

      if (!writeGuestRecords('tasks', updatedRecords)) {
        setError('Task could not be updated on this device.')
        return
      }

      setTasks(
        updatedRecords.sort((a, b) => Date.parse(b.created_at) - Date.parse(a.created_at)),
      )
      return
    }

    if (!supabase) return

    const { error: updateError } = await supabase
      .from('tasks')
      .update({ status })
      .eq('id', item.id)

    if (updateError) setError(updateError.message)
    else await load()
  }

  async function remove(id: string) {
    if (!window.confirm('Delete this task?')) return

    if (!user) {
      const records = readGuestRecords('tasks').filter(isGuestTask)
      const updatedRecords = records.filter((record) => record.id !== id)

      if (!writeGuestRecords('tasks', updatedRecords)) {
        setError('Task could not be deleted from this device.')
        return
      }

      setTasks(updatedRecords)
      return
    }

    if (!supabase) return

    const { error: deleteError } = await supabase
      .from('tasks')
      .delete()
      .eq('id', id)

    if (deleteError) setError(deleteError.message)
    else await load()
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
