
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from 'react'
import { supabase } from '../lib/supabase'

const AuthContext = createContext(null)

export function AuthProvider({ children }) {
  const [student, setStudent] = useState(null)
  const [loading, setLoading] = useState(true)

  const loadStudent = useCallback(async (user) => {
    if (!user) {
      setStudent(null)
      return
    }

    const { data: profile, error } = await supabase
      .from('profiles')
      .select('*')
      .eq('id', user.id)
      .maybeSingle()

    if (error) throw error

    const metadata = user.user_metadata || {}

    setStudent({
      id: user.id,
      studentId: user.id,
      email: user.email,
      fullName: profile?.full_name || metadata.full_name || '',
      name: profile?.full_name || metadata.full_name || '',
      usn: profile?.usn || metadata.usn || '',
      phone: profile?.phone || metadata.phone || '',
      department: profile?.department || metadata.department || '',
      semester: profile?.semester || metadata.semester || '',
      role: profile?.role || 'student',
    })
  }, [])

  useEffect(() => {
    let mounted = true

    const initialize = async () => {
      const { data: { session } } = await supabase.auth.getSession()

      if (mounted) {
        try {
          await loadStudent(session?.user || null)
        } catch (error) {
          console.error('Could not load profile:', error.message)
          setStudent(null)
        }
        setLoading(false)
      }
    }

    initialize()

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, session) => {
      if (mounted) {
        setTimeout(() => {
          if (mounted) {
            loadStudent(session?.user || null).catch((error) => {
              console.error('Could not load profile:', error.message)
              setStudent(null)
            })
          }
        }, 0)
      }
    })

    return () => {
      mounted = false
      subscription.unsubscribe()
    }
  }, [loadStudent])

  const login = useCallback(async (email, password) => {
    const { data, error } = await supabase.auth.signInWithPassword({
      email,
      password,
    })

    if (error) return { ok: false, message: error.message }

    await loadStudent(data.user)
    return { ok: true, student: data.user }
  }, [loadStudent])

  const register = useCallback(async (details) => {
    const { data, error } = await supabase.auth.signUp({
      email: details.email,
      password: details.password,
      options: {
        data: {
          full_name: details.fullName,
          phone: details.phone,
          usn: details.usn,
          department: details.department,
          semester: String(details.semester || ''),
        },
      },
    })

    if (error) return { ok: false, message: error.message }

    if (data.user && data.session) {
      await loadStudent(data.user)
    }

    return {
      ok: true,
      needsConfirmation: !data.session,
    }
  }, [loadStudent])

  const logout = useCallback(async () => {
    const { error } = await supabase.auth.signOut()
    if (error) throw error
    setStudent(null)
  }, [])

  const value = useMemo(() => ({
    student,
    isAuthenticated: !!student,
    loading,
    login,
    register,
    logout,
  }), [student, loading, login, register, logout])

  return (
    <AuthContext.Provider value={value}>
      {children}
    </AuthContext.Provider>
  )
}

export const useAuth = () => {
  const ctx = useContext(AuthContext)

  if (!ctx) {
    throw new Error('useAuth must be used inside <AuthProvider>')
  }

  return ctx
}
