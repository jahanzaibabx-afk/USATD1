import { createContext } from 'react'
import type { Session, User } from '@supabase/supabase-js'
import type { Profile } from '../types/models'

export type OnboardingProfileInput = {
  display_name: string
  university: string
  degree_program: string
  current_semester_number: number
}

export type AuthContextValue = {
  session: Session | null
  user: User | null
  loading: boolean
  configured: boolean
  authError: string | null
  profile: Profile | null
  profileError: string | null
  refreshProfile: () => Promise<void>
  completeOnboarding: (input: OnboardingProfileInput) => Promise<{ error: string | null }>
  signInWithGoogle: () => Promise<{ error: string | null }>
  signOut: () => Promise<{ error: string | null }>
}

export const AuthContext = createContext<AuthContextValue | undefined>(undefined)
