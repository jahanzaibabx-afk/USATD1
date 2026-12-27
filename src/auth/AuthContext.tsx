import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import type { Session } from '@supabase/supabase-js'
import { isSupabaseConfigured, supabase } from '../lib/supabase'
import type { Profile } from '../types/models'

const APP_ORIGIN = 'https://ustad1.vercel.app'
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

  const synchronizeSession = useCallback(async () => {
    if (!supabase) return null
    const { data, error } = await supabase.auth.getSession()
    if (error) throw new Error(error.message)

    const currentSession = data.session
    const currentUserId = currentSession?.user.id ?? null

    if (sessionUserId.current !== currentUserId) {
      profileRequestId.current += 1
      sessionUserId.current = currentUserId
      setSession(currentSession)
      setProfile(null)
      setProfileError(null)
      setProfileLoading(Boolean(currentUserId))
    }

    return currentSession
  }, [])

  useEffect(() => {
    if (!supabase) return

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

  const fetchProfile = useCallback(async (expectedUserId: string): Promise<Profile | null> => {
    if (!supabase) throw new Error('Supabase authentication is not configured.')

    // Ask Auth for the user represented by its current access token. Do not
    // issue a PostgREST request using a potentially stale React state user id.
    const { data: authData, error: authLookupError } = await supabase.auth.getUser()
    if (authLookupError) throw new Error(authLookupError.message)

    const authenticatedUserId = authData.user?.id ?? null
    if (!authenticatedUserId) {
      const currentSession = await synchronizeSession()
      if (!currentSession) return null
      throw new Error('Your sign-in session could not be verified. Please retry.')
    }

    if (authenticatedUserId !== expectedUserId) {
      // The OAuth/session event changed accounts while a previous profile
      // request was queued. Synchronize React with the current browser session
      // and let the effect for that account issue a fresh profile request.
      const currentSession = await synchronizeSession()
      if (!currentSession) return null
      if (currentSession.user.id !== authenticatedUserId) {
        throw new Error('Your sign-in session is changing. Please retry in a moment.')
      }
      return null
    }

    const { data, error } = await supabase
      .from('profiles')
      .select('*')
      .eq('id', authenticatedUserId)
      .maybeSingle()

    if (error) {
      // If the account changed while PostgREST was sending the request, sync
      // the session rather than surfacing an RLS error for the previous user.
      const currentSession = await synchronizeSession()
      if (currentSession && currentSession.user.id !== authenticatedUserId) return null
      throw new Error(error.message)
    }

    if (!data) {
      // A database trigger creates profiles on auth.users INSERT. Do not try
      // to bypass that lifecycle with a client-side upsert under RLS.
      throw new Error('Your account is signed in, but its profile record is missing. Please contact support.')
    }

    if (data.id !== authenticatedUserId) {
      throw new Error('The loaded profile does not match the signed-in account. Please retry.')
    }

    return data as Profile
  }, [synchronizeSession])

  useEffect(() => {
    const userId = session?.user.id
    if (!supabase || !userId) return

    const requestId = ++profileRequestId.current
    let active = true
    void fetchProfile(userId).then((loadedProfile) => {
      if (active && requestId === profileRequestId.current && loadedProfile) {
        setProfile(loadedProfile)
        setProfileError(null)
      }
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
      if (requestId === profileRequestId.current && loadedProfile) {
        setProfile(loadedProfile)
      }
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
    const expectedUserId = session?.user.id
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
    if (!supabase || !expectedUserId) {
      return { error: 'Your session has expired. Please sign in again.' }
    }

    try {
      const { data: authData, error: authLookupError } = await supabase.auth.getUser()
      if (authLookupError) return { error: authLookupError.message }
      if (authData.user?.id !== expectedUserId) {
        await synchronizeSession()
        return { error: 'Your sign-in session changed. Please retry saving your profile.' }
      }

      const { data, error } = await supabase
        .from('profiles')
        .update(values)
        .eq('id', authData.user.id)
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
  }, [session?.user.id, synchronizeSession])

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

      // Keep the OAuth callback dark before the browser leaves this page.
      try {
        window.sessionStorage.setItem('ustad1-force-dark-after-oauth', '1')
        window.localStorage.setItem('ustad1-theme', 'dark')
        document.documentElement.dataset.theme = 'dark'
        document.querySelector('meta[name="theme-color"]')?.setAttribute('content', '#111111')
      } catch {
        // The HTML bootstrap also falls back to dark when storage is unavailable.
      }

      const clearOAuthThemeMarker = () => {
        try {
          window.sessionStorage.removeItem('ustad1-force-dark-after-oauth')
        } catch {
          // Ignore unavailable session storage.
        }
      }

      const redirectTo = `${APP_ORIGIN}/dashboard`
      try {
        const { error } = await supabase.auth.signInWithOAuth({
          provider: 'google',
          options: { redirectTo },
        })
        if (error) clearOAuthThemeMarker()
        return { error: error?.message ?? null }
      } catch (error) {
        clearOAuthThemeMarker()
        throw error
      }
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
