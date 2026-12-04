import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { useAuth } from '../auth/useAuth'
import { DeveloperProfile } from '../components/DeveloperProfile'
import { supabase } from '../lib/supabase'
import type { Assignment, Semester } from '../types/models'

function WorkspaceIcon({ type }: { type: 'courses' | 'assignments' | 'tasks' | 'resources' }) {
  const paths = {
    courses: 'M4 5h16v14H4zM8 5v14M4 9h16',
    assignments: 'M6 3h12v18H6zM9 7h6M9 11h6M9 15h4',
    tasks: 'M4 5h16M4 12h16M4 19h16M7 3v4M7 10v4M7 17v4',
    resources: 'M5 4h14v16H5zM8 8h8M8 12h8M8 16h5',
  }
  return (
    <svg className="workspace-card-icon" viewBox="0 0 24 24" width="22" height="22" aria-hidden="true">
      <path d={paths[type]} fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
    </svg>
  )
}

function WorkspaceCard({
  destination,
  type,
  title,
  description,
}: {
  destination: string
  type: 'courses' | 'assignments' | 'tasks' | 'resources'
  title: string
  description: string
}) {
  const content = (
    <>
      <WorkspaceIcon type={type} />
      <span className="workspace-card-label">Workspace</span>
      <h2>{title}</h2>
      <p>{description}</p>
    </>
  )

  return <Link className="workspace-card" to={destination}>{content}</Link>
}

export function DashboardPage() {
  const { user, profile } = useAuth()
  const [semesters, setSemesters] = useState<Semester[]>([])
  const [assignments, setAssignments] = useState<Assignment[]>([])
  const [courseCount, setCourseCount] = useState(0)
  const [nowTime, setNowTime] = useState(0)
  const [loading, setLoading] = useState(Boolean(supabase && user))

  useEffect(() => {
    if (!supabase || !user) return
    Promise.all([
      supabase.from('semesters').select('*').eq('user_id', user.id).order('start_date', { ascending: false }),
      supabase.from('courses').select('id', { count: 'exact', head: true }).eq('user_id', user.id),
      supabase.from('assignments').select('*').eq('user_id', user.id).order('deadline', { ascending: true }).limit(20),
    ]).then(([semesterResult, courseResult, assignmentResult]) => {
      setNowTime(Date.now())
      setSemesters((semesterResult.data ?? []) as Semester[])
      setCourseCount(courseResult.count ?? 0)
      setAssignments((assignmentResult.data ?? []) as Assignment[])
      setLoading(false)
    })
  }, [user])

  if (loading) return <div className="route-state" role="status">Loading dashboard...</div>

  const pending = assignments.filter((item) => item.status === 'pending')
  const overdue = pending.filter((item) => Date.parse(item.deadline) < nowTime)
  const upcoming = pending.filter((item) => Date.parse(item.deadline) >= nowTime).slice(0, 5)
  const activeSemester = semesters.find((item) => item.status === 'active') ?? semesters[0]

  return (
    <div className="dashboard-page">
      <header className="page-header">
        <div>
          <p className="eyebrow">Overview</p>
          <h1>Welcome{profile?.display_name ? `, ${profile.display_name}` : ''}</h1>
        </div>
      </header>
      <section className="workspace-card-grid" aria-label="Primary workspaces">
        <WorkspaceCard destination="/courses" type="courses" title="Courses" description="Manage courses and their details." />
        <WorkspaceCard destination="/assignments" type="assignments" title="Assignments" description="Track deadlines and completion." />
        <WorkspaceCard destination="/tasks" type="tasks" title="Study Planner" description="Organize personal study tasks." />
        <WorkspaceCard destination="/resources" type="resources" title="Notes & Resources" description="Save useful academic links." />
      </section>
      {semesters.length === 0 ? (
        <section className="empty-state">
          <h2>Set up your academic workspace</h2>
          <p>Create your first semester, then add courses and coursework.</p>
          <Link className="primary-button" to="/semesters">Create a semester</Link>
        </section>
      ) : (
        <>
          <section className="metric-grid" aria-label="Academic summary">
            <article><span>Active semester</span><strong>{activeSemester?.name ?? 'None'}</strong></article>
            <article><span>Courses</span><strong>{courseCount}</strong></article>
            <article><span>Pending work</span><strong>{pending.length}</strong></article>
            <article><span>Overdue</span><strong>{overdue.length}</strong></article>
          </section>
          <section className="dashboard-section">
            <div className="section-heading"><h2>Upcoming deadlines</h2><Link to="/assignments">View all</Link></div>
            {upcoming.length ? (
              <div className="record-list">
                {upcoming.map((item) => (
                  <article key={item.id}><span>{item.title}</span><time dateTime={item.deadline}>{new Date(item.deadline).toLocaleString()}</time></article>
                ))}
              </div>
            ) : <p className="muted">No upcoming pending deadlines.</p>}
          </section>
        </>
      )}
      <div className="dashboard-developer-section">
        <DeveloperProfile />
      </div>
    </div>
  )
}
