import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import type { Session } from '@supabase/supabase-js'
import { isSupabaseConfigured, supabase } from '../lib/supabase'
import type { Profile } from '../types/models'
import {
  AuthContext,
  type AuthContextValue,
  type OnboardingProfileInput,
} from './AuthContextState'

function errorMessage(error: unknown, fallback: string) {
  return error instanceof Error ? error.message : fallback
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<Session | null>(null)
  const [sessionLoading, setSessionLoading] = useState(Boolean(supabase))
  const [profileLoading, setProfileLoading] = useState(false)
  const [authError, setAuthError] = useState<string | null>(null)
  const [profileError, setProfileError] = useState<string | null>(null)
  const [profile, setProfile] = useState<Profile | null>(null)
  const profileRequestId = useRef(0)
  const sessionUserId = useRef<string | null>(null)

  useEffect(() => {
    if (!supabase) {
      return
    }

    let active = true
    let authEventVersion = 0

    const { data } = supabase.auth.onAuthStateChange((_event, nextSession) => {
      authEventVersion += 1
      const nextUserId = nextSession?.user.id ?? null
      if (sessionUserId.current !== nextUserId) {
        profileRequestId.current += 1
        setProfile(null)
        setProfileError(null)
        setProfileLoading(Boolean(nextUserId))
      }
      sessionUserId.current = nextUserId
      setSession(nextSession)
      setAuthError(null)
      setSessionLoading(false)
    })

    void supabase.auth.getSession().then(({ data: sessionData, error }) => {
      if (!active) return
      if (authEventVersion === 0) {
        if (error) {
          setAuthError(error.message)
          sessionUserId.current = null
          profileRequestId.current += 1
          setSession(null)
          setProfile(null)
          setProfileError(null)
          setProfileLoading(false)
        } else {
          setAuthError(null)
          const nextUserId = sessionData.session?.user.id ?? null
          sessionUserId.current = nextUserId
          profileRequestId.current += 1
          setSession(sessionData.session)
          setProfile(null)
          setProfileError(null)
          setProfileLoading(Boolean(nextUserId))
        }
      }
      setSessionLoading(false)
    }).catch((error: unknown) => {
      if (!active) return
      if (authEventVersion === 0) {
        setAuthError(errorMessage(error, 'Unable to restore the Supabase session.'))
        sessionUserId.current = null
        profileRequestId.current += 1
        setSession(null)
        setProfile(null)
        setProfileError(null)
        setProfileLoading(false)
      }
      setSessionLoading(false)
    })

    return () => {
      active = false
      data.subscription.unsubscribe()
    }
  }, [])

  const fetchProfile = useCallback(async (userId: string): Promise<Profile> => {
    if (!supabase) throw new Error('Supabase authentication is not configured.')
    let result = await supabase.from('profiles').select('*').eq('id', userId).maybeSingle()
    if (result.error) throw new Error(result.error.message)

    if (!result.data) {
      const { error } = await supabase.from('profiles').upsert(
        { id: userId },
        { onConflict: 'id', ignoreDuplicates: true },
      )
      if (error) throw new Error(error.message)
      result = await supabase.from('profiles').select('*').eq('id', userId).maybeSingle()
      if (result.error) throw new Error(result.error.message)
    }

    if (!result.data) throw new Error('Your profile could not be initialized. Please retry.')
    return result.data as Profile
  }, [])

  useEffect(() => {
    const userId = session?.user.id
    if (!supabase || !userId) return

    const requestId = ++profileRequestId.current
    let active = true
    void fetchProfile(userId).then((loadedProfile) => {
      if (active && requestId === profileRequestId.current) setProfile(loadedProfile)
    }).catch((error: unknown) => {
      if (active && requestId === profileRequestId.current) {
        setProfileError(errorMessage(error, 'Unable to load your profile. Please retry.'))
      }
    }).finally(() => {
      if (active && requestId === profileRequestId.current) setProfileLoading(false)
    })

    return () => {
      active = false
    }
  }, [fetchProfile, session?.user.id])

  const userId = session?.user.id
  const refreshProfile = useCallback(async () => {
    if (!supabase || !userId) return
    const requestId = ++profileRequestId.current
    setProfile(null)
    setProfileError(null)
    setProfileLoading(true)
    try {
      const loadedProfile = await fetchProfile(userId)
      if (requestId === profileRequestId.current) setProfile(loadedProfile)
    } catch (error: unknown) {
      if (requestId === profileRequestId.current) {
        setProfileError(errorMessage(error, 'Unable to load your profile. Please retry.'))
      }
    } finally {
      if (requestId === profileRequestId.current) setProfileLoading(false)
    }
  }, [fetchProfile, userId])

  const completeOnboarding = useCallback(async (
    input: OnboardingProfileInput,
  ): Promise<{ error: string | null }> => {
    const userId = session?.user.id
    const values = {
      display_name: input.display_name.trim(),
      university: input.university.trim(),
      degree_program: input.degree_program.trim(),
      current_semester_number: input.current_semester_number,
      onboarding_completed: true,
    }

    if (
      !values.display_name ||
      !values.university ||
      !values.degree_program ||
      !Number.isInteger(values.current_semester_number) ||
      values.current_semester_number < 1
    ) {
      return { error: 'Complete all required profile fields before continuing.' }
    }
    if (!supabase || !userId) return { error: 'Your session has expired. Please sign in again.' }

    try {
      const { data, error } = await supabase
        .from('profiles')
        .update(values)
        .eq('id', userId)
        .select('*')
        .maybeSingle()

      if (error) return { error: error.message }
      if (!data) return { error: 'Your profile could not be saved. Please retry.' }

      const savedProfile = data as Profile
      if (!savedProfile.onboarding_completed) {
        return { error: 'Your profile was saved, but onboarding completion was not confirmed. Please retry.' }
      }

      setProfile(savedProfile)
      setProfileError(null)
      return { error: null }
    } catch (error: unknown) {
      return { error: errorMessage(error, 'Unable to save your profile. Please retry.') }
    }
  }, [session?.user.id])

  const value = useMemo<AuthContextValue>(() => ({
    session,
    user: session?.user ?? null,
    loading: sessionLoading
      || profileLoading
      || Boolean(session?.user && !profile && !profileError),
    configured: isSupabaseConfigured,
    authError,
    profile,
    profileError,
    refreshProfile,
    completeOnboarding,
    signInWithGoogle: async () => {
      if (!supabase) return { error: 'Supabase authentication is not configured.' }
      const redirectTo = `${window.location.origin}/dashboard`
      const { error } = await supabase.auth.signInWithOAuth({
        provider: 'google',
        options: { redirectTo },
      })
      return { error: error?.message ?? null }
    },
    signOut: async () => {
      if (!supabase) return { error: 'Supabase authentication is not configured.' }
      const { error } = await supabase.auth.signOut()
      if (!error) {
        sessionUserId.current = null
        profileRequestId.current += 1
        setSession(null)
        setProfile(null)
        setProfileError(null)
        setProfileLoading(false)
      }
      return { error: error?.message ?? null }
    },
  }), [
    session,
    sessionLoading,
    profileLoading,
    authError,
    profile,
    profileError,
    refreshProfile,
    completeOnboarding,
  ])

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}
