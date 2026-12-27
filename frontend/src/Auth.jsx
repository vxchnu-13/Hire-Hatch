import Logo from './Logo.jsx'
import Icon from './Icon.jsx'
import { useState } from 'react'
import './auth.css'
import { supabase } from './supabase.js'

const copy = {
  login: { title: 'Log in', sub: 'Pick up from your last step.', button: 'Log in', hero: ['Good to see you.', 'Your next step', 'is ready.'] },
  signup: { title: 'Sign up', sub: 'Take your first step.', button: 'Sign up', hero: ['Welcome.', 'Your first step', 'starts here.'] },
  forgot: { title: 'Forgot password', sub: 'We will email you a reset link.', button: 'Send reset link', hero: ['No problem.', 'Let’s get you', 'back in.'] },
  reset: { title: 'New password', sub: 'Use at least 8 characters.', button: 'Save password', hero: ['Almost there.', 'Choose a new', 'password.'] },
}

const orbits = [
  ['My Resumes', 'Mock Interview', 'My Learnings'],
  ['Job Tracker', 'My Certificates', 'Communication Test', 'Calendar'],
]

export default function Auth({ mode, session }) {
  const c = copy[mode]
  const [message, setMessage] = useState('')
  const [busy, setBusy] = useState(false)
  const [show, setShow] = useState(false)

  // the card tilts towards the cursor and a light follows it
  function move(e) {
    const el = e.currentTarget
    const x = e.clientX / window.innerWidth, y = e.clientY / window.innerHeight
    el.style.setProperty('--x', `${x * 100}%`)
    el.style.setProperty('--y', `${y * 100}%`)
    el.style.setProperty('--tx', `${(x - 0.5) * 8}deg`)
    el.style.setProperty('--ty', `${(0.5 - y) * 8}deg`)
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
    <div className="auth" onPointerMove={move}>
      {orbits.map((names, ring) => (
        <div key={ring} aria-hidden="true" className={`orbit o${ring + 1}`}>
          {names.map((name, i) => (
            <span key={name} style={{ rotate: `${(360 / names.length) * i}deg` }}>
              <i style={{ rotate: `${-(360 / names.length) * i}deg` }}><b><Icon name={name} size={22} /></b></i>
            </span>
          ))}
        </div>
      ))}
      <div aria-hidden="true" className="decor">
        <span className="blob one" /><span className="blob two" />
        <p className="toast t1"><Icon name="Calendar" />Interview on Friday</p>
        <p className="toast t2"><Icon name="Badges" />New badge earned</p>
        <p className="toast t3"><Icon name="My Resumes" />Resume tailored</p>
        <p className="toast t4"><Icon name="Communication Test" />Speaking practice</p>
        <div className="stairs-deco"><i /><i /><i /><i /></div>
      </div>
      <a className="logo brand" href="/"><Logo />HireHatch</a>

      <main className="auth-main">
        <h1 key={mode}>
          {c.hero.map((line, i) => <span key={line} style={{ animationDelay: `${i * 0.15}s` }} className={i === c.hero.length - 1 ? 'accent' : ''}>{line} </span>)}
        </h1>
        <form className="panel" onSubmit={submit}>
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
              {mode === 'signup' && <label><input name="name" required placeholder=" " autoComplete="name" /><span>Name</span><em /></label>}
              {mode !== 'reset' && <label><input name="email" type="email" required placeholder=" " autoComplete="email" /><span>Email</span><em /></label>}
              {mode !== 'forgot' && (
                <label>
                  <input name="password" type={show ? 'text' : 'password'} required placeholder=" "
                    minLength={mode === 'login' ? undefined : 8}
                    autoComplete={mode === 'login' ? 'current-password' : 'new-password'} />
                  <span>Password</span><em />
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
