import { useState } from 'react'
import './auth.css'
import AuthArt from './AuthArt.jsx'
import Icon from './Icon.jsx'
import Logo from './Logo.jsx'
import { supabase } from './supabase.js'

// shown only once the Google provider is switched on in Supabase
const googleOn = import.meta.env.VITE_GOOGLE_LOGIN === '1'

const copy = {
  login: { title: 'Log in to your account', sub: 'Welcome back! Pick up from your last step.', button: 'Log in' },
  signup: { title: 'Create your account', sub: 'Welcome! Take your first step.', button: 'Sign up' },
  forgot: { title: 'Forgot password', sub: 'We will email you a reset link.', button: 'Send reset link' },
  reset: { title: 'New password', sub: 'Use at least 8 characters.', button: 'Save password' },
}

export default function Auth({ mode, session }) {
  const c = copy[mode]
  const [message, setMessage] = useState('')
  const [busy, setBusy] = useState(false)
  const [show, setShow] = useState(false)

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

  async function google() {
    if (!supabase) return setMessage('Supabase keys are missing. Check .env and restart npm run dev.')
    const { error } = await supabase.auth.signInWithOAuth({ provider: 'google', options: { redirectTo: `${location.origin}/app` } })
    if (error) setMessage(error.message)
  }

  const expired = mode === 'reset' && !session

  return (
    <div className="auth">
      <div className="frame">
        <div className="art-side"><AuthArt /></div>

        <main className="form-side">
          <form className="panel" onSubmit={submit} key={mode}>
            <a className="logo brand" href="/"><Logo />HireHatch</a>
            <h1>{c.title}</h1>
            <p className="sub">{c.sub}</p>
            {expired ? (
              <p role="alert">This reset link is invalid or expired. <a href="/forgot"><b>Get a new one</b></a></p>
            ) : (
              <>
                {mode === 'signup' && <label>Name<input name="name" required placeholder="Your name" autoComplete="name" /></label>}
                {mode !== 'reset' && <label>Email<input name="email" type="email" required placeholder="you@example.com" autoComplete="email" /></label>}
                {mode !== 'forgot' && (
                  <div className="pass">
                    <label>Password
                      <input name="password" type={show ? 'text' : 'password'} required placeholder="Enter your password"
                        minLength={mode === 'login' ? undefined : 8}
                        autoComplete={mode === 'login' ? 'current-password' : 'new-password'} />
                    </label>
                    <button type="button" className="peek" aria-label={show ? 'Hide password' : 'Show password'} aria-pressed={show} onClick={() => setShow(!show)}>
                      <Icon name={show ? 'Hide' : 'Show'} />
                    </button>
                  </div>
                )}
                {mode === 'login' && <a className="forgot" href="/forgot">Forgot password?</a>}
                <button className="submit" disabled={busy}>{busy ? 'Please wait…' : c.button}</button>
                {googleOn && (mode === 'login' || mode === 'signup') && (
                  <button type="button" className="google" onClick={google}><b aria-hidden="true">G</b>Continue with Google</button>
                )}
              </>
            )}
            {message && <p role="status">{message}</p>}
            <p className="switch">
              {mode === 'login' && <>Don’t have an account? <a href="/signup">Sign up</a></>}
              {mode === 'signup' && <>Have an account? <a href="/login">Log in</a></>}
              {(mode === 'forgot' || mode === 'reset') && <a href="/login">Back to log in</a>}
            </p>
          </form>
        </main>
      </div>
    </div>
  )
}
