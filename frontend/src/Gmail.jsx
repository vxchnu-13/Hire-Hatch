import { useEffect, useState } from 'react'
import { readUpdates } from './gmail.js'

const SCOPE = 'https://www.googleapis.com/auth/gmail.readonly'
const clientId = import.meta.env.VITE_GOOGLE_CLIENT_ID
const pill = 'rounded-full bg-coffee px-4 py-1.5 text-sm font-bold text-cream disabled:opacity-50'
const light = 'rounded-full bg-tint px-4 py-1.5 text-sm font-bold'

export default function Gmail({ jobs, change }) {
  const [ready, setReady] = useState(!!window.google?.accounts)
  const [token, setToken] = useState('') // memory only, gone on reload
  const [mails, setMails] = useState(null)
  const [busy, setBusy] = useState(false)
  const [message, setMessage] = useState('')

  useEffect(() => {
    if (!clientId || ready) return
    const script = document.createElement('script')
    script.src = 'https://accounts.google.com/gsi/client'
    script.onload = () => setReady(true)
    script.onerror = () => setMessage('Could not load Google sign-in. Check your connection and reload.')
    document.head.appendChild(script)
  }, [ready])

  async function check(access) {
    setBusy(true)
    setMessage('')
    try {
      setMails(await readUpdates(access, jobs))
    } catch (e) {
      setMails(null)
      setMessage(e.message)
      if (e.message.includes('expired')) setToken('')
    }
    setBusy(false)
  }

  function connect() {
    window.google.accounts.oauth2.initTokenClient({
      client_id: clientId,
      scope: SCOPE,
      callback: (res) => {
        if (!res.access_token || !window.google.accounts.oauth2.hasGrantedAllScopes(res, SCOPE)) return setMessage('Gmail read access was not allowed.')
        setToken(res.access_token)
        check(res.access_token)
      },
      error_callback: () => setMessage('Google sign-in was closed or blocked.'),
    }).requestAccessToken()
  }

  function disconnect() {
    window.google.accounts.oauth2.revoke(token)
    setToken('')
    setMails(null)
  }

  return (
    <section className="space-y-2 rounded-xl border border-latte bg-paper p-4 text-sm">
      <p className="font-bold">Gmail updates (read-only)</p>
      {!clientId ? <p>Add VITE_GOOGLE_CLIENT_ID to .env and restart the frontend.</p> : (
        <>
          <p>Looks for mail from the last 60 days that mentions your tracked companies. Mail is read in your browser only.</p>
          <div className="flex gap-2">
            {token ? (
              <>
                <button className={pill} disabled={busy} onClick={() => check(token)}>{busy ? 'Checking…' : 'Check again'}</button>
                <button className={light} onClick={disconnect}>Disconnect</button>
              </>
            ) : <button className={pill} disabled={!ready || !jobs.length} onClick={connect}>Connect Gmail</button>}
          </div>
          {!jobs.length && <p>Add a job first.</p>}
        </>
      )}
      {message && <p role="alert">{message}</p>}
      {mails && !mails.length && <p>No matching mail found.</p>}
      {mails?.map((m) => (
        <div key={m.id} className="border-t border-latte pt-2 break-words">
          <p className="font-bold">{m.subject || '(no subject)'}</p>
          <p>{m.from} · {m.date}</p>
          <p>{m.snippet}</p>
          {m.status && m.jobs.map((j) => {
            const now = jobs.find((x) => x.id === j.id)
            if (!now || now.status === m.status) return null
            return <button key={j.id} className={`${light} mt-1 mr-2`} onClick={() => change(now, { status: m.status })}>Mark {now.role} at {now.company} as {m.status}</button>
          })}
        </div>
      ))}
    </section>
  )
}
