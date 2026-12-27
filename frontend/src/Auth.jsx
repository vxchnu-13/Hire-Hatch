import Logo from './Logo.jsx'
import Chick from './Chick.jsx'
import { useState } from 'react'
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
  const [focus, setFocus] = useState('')
  const [show, setShow] = useState(false)
  const [filled, setFilled] = useState({ progress: 0, look: 0 })

  // how close the form is to valid, for the mascot
  function track(e) {
    const inputs = [...e.currentTarget.querySelectorAll('input')]
    setFilled({
      progress: inputs.filter((i) => i.value && i.checkValidity()).length / inputs.length,
      look: e.target.name === 'password' ? 0 : e.target.value.length,
    })
  }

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
    <div className="auth">
      <aside className="auth-side">
        {[[12, 90, 0], [30, 40, 5], [55, 130, 2], [74, 60, 8], [88, 100, 4]].map(([left, size, delay]) => (
          <span key={left} aria-hidden="true" className="bubble" style={{ left: `${left}%`, width: size, height: size, animationDelay: `${delay}s` }} />
        ))}
        <a className="logo brand" href="/"><Logo />HireHatch</a>
        <Chick look={focus === 'email' || focus === 'name' ? filled.look + 1 : 0} hiding={focus === 'password' && !show} progress={filled.progress} />
        <h1>{c.hero.map((l) => <span key={l}>{l} </span>)}</h1>
      </aside>

      <main className="auth-main">
        <form className="panel" onSubmit={submit} onInput={track} onFocus={(e) => setFocus(e.target.name ?? '')} onBlur={() => setFocus('')}>
          {(mode === 'login' || mode === 'signup') && (
            <nav className="tabs">
              <a href="/login" aria-current={mode === 'login' ? 'page' : undefined}>Log in</a>
              <a href="/signup" aria-current={mode === 'signup' ? 'page' : undefined}>Sign up</a>
            </nav>
          )}
          <h2>{c.title}</h2>
          <p>{c.sub}</p>
          {expired ? (
            <p role="alert">This reset link is invalid or expired. <a href="/forgot"><b>Get a new one</b></a></p>
          ) : (
            <>
              {mode === 'signup' && <label><input name="name" required placeholder=" " autoComplete="name" /><span>Name</span></label>}
              {mode !== 'reset' && <label><input name="email" type="email" required placeholder=" " autoComplete="email" /><span>Email</span></label>}
              {mode !== 'forgot' && (
                <label>
                  <input name="password" type={show ? 'text' : 'password'} required placeholder=" "
                    minLength={mode === 'login' ? undefined : 8}
                    autoComplete={mode === 'login' ? 'current-password' : 'new-password'} />
                  <span>Password</span>
                  <button type="button" className="peek" aria-pressed={show} onClick={() => setShow(!show)}>{show ? 'Hide' : 'Show'}</button>
                </label>
              )}
              {mode === 'login' && <a className="forgot" href="/forgot">Forgot password?</a>}
              <button className="submit" disabled={busy}>{busy ? 'Please wait…' : c.button}</button>
            </>
          )}
          {message && <p role="status">{message}</p>}
          {(mode === 'forgot' || mode === 'reset') && <div className="switch"><a href="/login">Back to log in</a></div>}
        </form>
      </main>
    </div>
  )
}
