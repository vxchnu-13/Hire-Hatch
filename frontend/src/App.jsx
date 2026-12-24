import { useEffect, useState } from 'react'
import Landing from './Landing.jsx'
import Auth from './Auth.jsx'
import Workspace from './Workspace.jsx'
import { supabase } from './supabase.js'

export default function App() {
  const path = window.location.pathname
  const [session, setSession] = useState(undefined) // undefined = still checking

  useEffect(() => {
    if (!supabase) return setSession(null)
    supabase.auth.getSession().then(({ data }) => setSession(data.session))
    const { data } = supabase.auth.onAuthStateChange((_event, s) => setSession(s))
    return () => data.subscription.unsubscribe()
  }, [])

  if (path === '/') return <Landing />
  if (session === undefined) return null
  if (path === '/app') {
    if (!session) {
      window.location.replace('/login')
      return null
    }
    return <Workspace key={session.user.id} session={session} />
  }
  const mode = { '/signup': 'signup', '/forgot': 'forgot', '/reset': 'reset' }[path] ?? 'login'
  return <Auth mode={mode} session={session} />
}
