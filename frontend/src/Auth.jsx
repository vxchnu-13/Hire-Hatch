import Logo from './Logo.jsx'
import { useState } from 'react'
import './landing.css'
import './auth.css'
import { supabase } from './supabase.js'

const copy = {
  login: { title: 'Log in', sub: 'Pick up from your last step.', button: 'Log in', hero: ['Good to see you.', 'Your next step', 'is ready.'] },
  signup: { title: 'Sign up', sub: 'Take your first step.', button: 'Sign up', hero: ['Welcome.', 'Your first step', 'starts here.'] },
  forgot: { title: 'Forgot password', sub: 'We will email you a reset link.', button: 'Send reset link', hero: ['No problem.', 'Let’s get you', 'back in.'] },
  reset: { title: 'New password', sub: 'Use at least 8 characters.', button: 'Save password', hero: ['Almost there.', 'Choose a new', 'password.'] },
}

export default function Auth({ mode, session }) {
  const c = copy[mode]
  const [message, setMessage] = useState('')
  const [busy, setBusy] = useState(false)

  async function submit(e) {
    e.preventDefault()
    if (!supabase) return setMessage('Supabase keys are missing. Check .env and restart npm run dev.')
    const { name, email, password } = Object.fromEntries(new FormData(e.target))
    setBusy(true)
    setMessage('')
    const run = {
      login: () => supabase.auth.signInWithPassword({ email, password }),
      signup: () => supabase.auth.signUp({ email, password, options: { data: { full_name: name }, emailRedirectTo: `${location.origin}/app` } }),
      forgot: () => supabase.auth.resetPasswordForEmail(email, { redirectTo: `${location.origin}/reset` }),
      reset: () => supabase.auth.updateUser({ password }),
    }[mode]
    try {
      const { data, error } = await run()
      if (error) setMessage(error.message)
      else if (mode === 'login' || data?.session) location.assign('/app')
      else if (mode === 'signup') setMessage('Check your email to confirm your account.')
      else if (mode === 'forgot') setMessage('If that account exists, a reset link is on its way.')
      else setMessage('Password saved. You can continue to HireHatch.')
    } catch {
      setMessage('Could not reach the server. Check your connection and try again.')
    }
    setBusy(false)
  }

  const expired = mode === 'reset' && !session

  return (
    <div className="landing auth">
      <div className="stage">
        <a className="logo brand" href="/"><Logo />HireHatch</a>
        <h1>{c.hero.map((l) => <span key={l}>{l} </span>)}</h1>
        <div className="papers" aria-hidden="true">
          {['a', 'b', 'c'].map((p) => (
            <div key={p} className={p}>{[62, 98, 78, 94, 58, 82].map((w, i) => <i key={i} style={{ width: `${w}%` }} />)}</div>
          ))}
        </div>

        <form className="panel" onSubmit={submit}>
          <h2>{c.title}</h2>
          <p>{c.sub}</p>
          {expired ? (
            <p role="alert">This reset link is invalid or expired. <a href="/forgot"><b>Get a new one</b></a></p>
          ) : (
            <>
              {mode === 'signup' && <label>Name<input name="name" required placeholder="Your name" autoComplete="name" /></label>}
              {mode !== 'reset' && <label>Email<input name="email" type="email" required placeholder="you@example.com" autoComplete="email" /></label>}
              {mode !== 'forgot' && (
                <label>Password
                  <input name="password" type="password" required placeholder="Enter your password"
                    minLength={mode === 'login' ? undefined : 8}
                    autoComplete={mode === 'login' ? 'current-password' : 'new-password'} />
                </label>
              )}
              {mode === 'login' && <a className="forgot" href="/forgot">Forgot password?</a>}
              <button className="pill" disabled={busy}>{busy ? 'Please wait…' : c.button}</button>
            </>
          )}
          {message && <p role="status">{message}</p>}
          <div className="switch">
            {mode === 'login' && <>New here? <a href="/signup">Sign up</a></>}
            {mode === 'signup' && <>Have an account? <a href="/login">Log in</a></>}
            {(mode === 'forgot' || mode === 'reset') && <a href="/login">Back to log in</a>}
          </div>
        </form>
      </div>
    </div>
  )
}
