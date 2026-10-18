import {
  createContext,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from 'react'
import type { Session } from '@supabase/supabase-js'
import { supabase } from '../lib/supabase'

type UserProfile = {
  id: string
  full_name: string
  role: 'patient' | 'admin'
}

type AuthContextType = {
  session: Session | null
  profile: UserProfile | null
  loading: boolean
  refreshProfile: () => Promise<void>
  signOut: () => Promise<void>
}

const AuthContext = createContext<AuthContextType | undefined>(undefined)

export function AuthProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<Session | null>(null)
  const [profile, setProfile] = useState<UserProfile | null>(null)
  const [loading, setLoading] = useState(true)

  async function loadProfile(userId: string) {
    const { data, error } = await supabase
      .from('profiles')
      .select('id, full_name, role')
      .eq('id', userId)
      .maybeSingle()

    if (error) {
      console.error('Could not load user profile:', error.message)
      setProfile(null)
      return
    }

    if (data && (data.role === 'patient' || data.role === 'admin')) {
      setProfile(data as UserProfile)
    } else {
      setProfile(null)
    }
  }

  async function refreshProfile() {
    const { data } = await supabase.auth.getSession()

    if (data.session) {
      await loadProfile(data.session.user.id)
    } else {
      setProfile(null)
    }
  }

  useEffect(() => {
    let active = true

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, nextSession) => {
      if (!active) return

      setSession(nextSession)

      if (!nextSession) {
        setProfile(null)
        setLoading(false)
        return
      }

      // Defer database access until after the auth callback finishes.
      setTimeout(() => {
        if (active) {
          void loadProfile(nextSession.user.id).finally(() => {
            if (active) setLoading(false)
          })
        }
      }, 0)
    })

    supabase.auth.getSession().then(({ data, error }) => {
      if (!active) return

      if (error) {
        console.error('Could not restore session:', error.message)
        setSession(null)
        setProfile(null)
        setLoading(false)
        return
      }

      setSession(data.session)

      if (data.session) {
        void loadProfile(data.session.user.id).finally(() => {
          if (active) setLoading(false)
        })
      } else {
        setLoading(false)
      }
    })

    return () => {
      active = false
      subscription.unsubscribe()
    }
  }, [])

  async function signOut() {
    const { error } = await supabase.auth.signOut()

    if (error) throw error

    setSession(null)
    setProfile(null)
  }

  return (
    <AuthContext.Provider
      value={{ session, profile, loading, refreshProfile, signOut }}
    >
      {children}
    </AuthContext.Provider>
  )
}
// eslint-disable-next-line react-refresh/only-export-components
export function useAuth() {  
  const context = useContext(AuthContext)

  if (!context) {
    throw new Error('useAuth must be used inside AuthProvider')
  }

  return context
}
