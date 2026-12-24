import { useEffect, useState } from 'react'
import Landing from './Landing.jsx'
import Auth from './Auth.jsx'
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
    return (
      <main className="p-10">
        <p>Signed in as {session.user.email}</p>
        <button
          className="mt-4 rounded-full bg-coffee px-5 py-2 text-cream"
          onClick={() => supabase.auth.signOut().then(() => window.location.assign('/'))}
        >
          Log out
        </button>
      </main>
    )
  }
  const mode = { '/signup': 'signup', '/forgot': 'forgot', '/reset': 'reset' }[path] ?? 'login'
  return <Auth mode={mode} session={session} />
}
