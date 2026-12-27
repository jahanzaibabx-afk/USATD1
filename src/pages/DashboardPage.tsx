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
  status,
}: {
  destination: string
  type: 'courses' | 'assignments' | 'tasks' | 'resources'
  title: string
  description: string
  status: string
}) {
  return (
    <Link className="workspace-card" to={destination}>
      <div className="workspace-card-topline">
        <span className={`workspace-card-icon-badge workspace-card-icon-badge--${type}`}>
          <WorkspaceIcon type={type} />
        </span>
        <span className="workspace-card-status">{status}</span>
      </div>
      <span className="workspace-card-label">Workspace</span>
      <h2>{title}</h2>
      <p>{description}</p>
    </Link>
  )
}

export function DashboardPage() {
  const { user, profile } = useAuth()
  const [semesters, setSemesters] = useState<Semester[]>([])
  const [upcoming, setUpcoming] = useState<Assignment[]>([])
  const [courseCount, setCourseCount] = useState(0)
  const [pendingCount, setPendingCount] = useState(0)
  const [overdueCount, setOverdueCount] = useState(0)
  const [loading, setLoading] = useState(Boolean(supabase && user))
  const [dashboardError, setDashboardError] = useState('')

  useEffect(() => {
    if (!supabase || !user) return

    let active = true
    const now = new Date().toISOString()

    async function loadDashboard() {
      setLoading(true)
      setDashboardError('')

      try {
        const [
          semesterResult,
          courseResult,
          pendingResult,
          overdueResult,
          upcomingResult,
        ] = await Promise.all([
          supabase!.from('semesters').select('*').eq('user_id', user!.id).order('start_date', { ascending: false }),
          supabase!.from('courses').select('id', { count: 'exact', head: true }).eq('user_id', user!.id),
          supabase!.from('assignments').select('id', { count: 'exact', head: true }).eq('user_id', user!.id).eq('status', 'pending'),
          supabase!.from('assignments').select('id', { count: 'exact', head: true }).eq('user_id', user!.id).eq('status', 'pending').lt('deadline', now),
          supabase!.from('assignments').select('*').eq('user_id', user!.id).eq('status', 'pending').gte('deadline', now).order('deadline', { ascending: true }).limit(5),
        ])

        if (!active) return

        const queryErrors = [
          semesterResult.error,
          courseResult.error,
          pendingResult.error,
          overdueResult.error,
          upcomingResult.error,
        ].filter(Boolean)

        if (semesterResult.error) setSemesters([])
        else setSemesters((semesterResult.data ?? []) as Semester[])

        if (courseResult.error) setCourseCount(0)
        else setCourseCount(courseResult.count ?? 0)

        if (pendingResult.error) setPendingCount(0)
        else setPendingCount(pendingResult.count ?? 0)

        if (overdueResult.error) setOverdueCount(0)
        else setOverdueCount(overdueResult.count ?? 0)

        if (upcomingResult.error) setUpcoming([])
        else setUpcoming((upcomingResult.data ?? []) as Assignment[])

        if (queryErrors.length > 0) {
          setDashboardError('Some dashboard data could not be loaded. Refresh the page to retry.')
        }
      } catch {
        if (active) {
          setDashboardError('The dashboard could not be loaded. Check your connection and refresh the page.')
        }
      } finally {
        if (active) setLoading(false)
      }
    }

    void loadDashboard()
    return () => {
      active = false
    }
  }, [user])

  if (loading) return <div className="route-state" role="status">Loading dashboard...</div>

  const activeSemester = semesters.find((item) => item.status === 'active') ?? semesters[0]

  return (
    <div className="dashboard-page">
      <header className="page-header">
        <div>
          <p className="eyebrow">Overview</p>
          <h1>Welcome{profile?.display_name ? `, ${profile.display_name}` : ''}</h1>
        </div>
      </header>

      {dashboardError && <div className="alert error dashboard-error" role="alert">{dashboardError}</div>}

      <section className="workspace-card-grid" aria-label="Primary workspaces">
        <WorkspaceCard
          destination="/courses"
          type="courses"
          title="Courses"
          description="Manage courses and their details."
          status={`${courseCount} ${courseCount === 1 ? 'course' : 'courses'}`}
        />
        <WorkspaceCard
          destination="/assignments"
          type="assignments"
          title="Assignments"
          description="Track deadlines and completion."
          status={`${pendingCount} pending`}
        />
        <WorkspaceCard
          destination="/tasks"
          type="tasks"
          title="Study Planner"
          description="Organize personal study tasks."
          status="Personal tasks"
        />
        <WorkspaceCard
          destination="/resources"
          type="resources"
          title="Notes & Resources"
          description="Save useful academic links."
          status="Resource library"
        />
      </section>

      {semesters.length === 0 && !dashboardError ? (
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
            <article><span>Pending work</span><strong>{pendingCount}</strong></article>
            <article><span>Overdue</span><strong>{overdueCount}</strong></article>
          </section>
          <section className="dashboard-section">
            <div className="section-heading"><h2>Upcoming deadlines</h2><Link to="/assignments">View all</Link></div>
            {upcoming.length ? (
              <div className="record-list">
                {upcoming.map((item) => (
                  <article key={item.id}>
                    <span>{item.title}</span>
                    <time dateTime={item.deadline}>{new Date(item.deadline).toLocaleString()}</time>
                  </article>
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
