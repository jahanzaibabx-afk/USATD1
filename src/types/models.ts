export type Profile = {
  id: string
  display_name: string | null
  university: string | null
  degree_program: string | null
  current_semester_number: number | null
  onboarding_completed: boolean
  created_at: string
  updated_at: string
}

export type Semester = {
  id: string
  user_id: string
  name: string
  start_date: string
  end_date: string
  status: 'active' | 'completed' | 'archived'
  created_at: string
  updated_at: string
}

export type Course = {
  id: string
  user_id: string
  semester_id: string
  name: string
  code: string | null
  instructor: string | null
  color: string
  created_at: string
  updated_at: string
}

export type Assignment = {
  id: string
  user_id: string
  course_id: string | null
  title: string
  description: string | null
  deadline: string
  priority: 'low' | 'medium' | 'high'
  status: 'pending' | 'completed'
  created_at: string
  updated_at: string
}

export type Task = {
  id: string
  user_id: string
  title: string
  notes: string | null
  due_date: string | null
  status: 'pending' | 'completed'
  created_at: string
  updated_at: string
}
