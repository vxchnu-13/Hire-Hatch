import { useEffect, useState } from 'react'
import { API } from './config.js'
import { basics, clean, lists, merge, missing } from './profile.js'
import { supabase } from './supabase.js'

const box = 'mt-1 w-full rounded-lg border border-latte bg-paper px-3 py-2 font-normal'
const card = 'rounded-xl border border-latte bg-paper p-6'

export default function Details({ session }) {
  const id = session.user.id
  const [name, setName] = useState('')
  const [d, setD] = useState(clean())
  const [ready, setReady] = useState(false)
  const [busy, setBusy] = useState(false)
  const [message, setMessage] = useState('')

  useEffect(() => {
    supabase.from('profiles').select('full_name, details').eq('id', id).single().then(({ data, error }) => {
      if (error) {
        return setMessage(/details/.test(error.message) ? 'Run supabase/007_profile.sql in the Supabase SQL Editor, then reload.' : `Could not load your details: ${error.message}`)
      }
      setName(data.full_name || session.user.user_metadata?.full_name || '')
      setD({ ...clean(data.details), email: data.details?.email ?? session.user.email ?? '' })
      setReady(true)
    })
  }, [id, session])

  const set = (key, value) => { setMessage(''); setD((now) => ({ ...now, [key]: value })) }
  const setRow = (key, i, field, value) => set(key, d[key].map((row, n) => (n === i ? { ...row, [field]: value } : row)))

  async function fill() {
    setBusy(true)
    setMessage('Reading your resume…')
    try {
      const res = await fetch(`${API}/api/profile/parse`, { method: 'POST', headers: { Authorization: `Bearer ${session.access_token}` } })
      const data = await res.json()
      if (!res.ok) throw new Error(data.detail)
      setD((now) => merge(now, data.details))
      const count = (key) => data.details[key]?.length ?? 0
      setMessage(`Found in your resume: ${count('projects')} projects, ${count('experience')} experience, ${count('certifications')} certifications. Check the fields, then click Save details.`)
    } catch (err) {
      setMessage(err instanceof SyntaxError || err instanceof TypeError ? 'Backend is not running. Start it on port 8000.' : err.message)
    }
    setBusy(false)
  }

  async function save(e) {
    e.preventDefault()
    setBusy(true)
    setMessage('Saving…')
    const details = clean(d)
    const { error } = await supabase.from('profiles').update({ full_name: name.trim(), details }).eq('id', id).select('id').single()
    if (!error) setD(details)
    setMessage(error ? `Save failed: ${error.message}` : 'Details saved.')
    setBusy(false)
  }

  const left = missing(name, d)
  const done = left.total - left.names.length

  return (
    <form className="space-y-4" onSubmit={save}>
      <section className={card}>
        <h2 className="font-serif text-xl font-bold">Profile {Math.round((done / left.total) * 100)}% complete</h2>
        <progress className="mt-2 h-3 w-full accent-coffee" max={left.total} value={done} aria-label="Profile completeness" />
        {ready && left.names.length > 0 && <p className="mt-1 text-sm">Still needed: {left.names.join(', ')}</p>}
        <button type="button" className="mt-3 rounded-full bg-tint px-5 py-2 font-bold disabled:opacity-50" disabled={!ready || busy} onClick={fill}>Fill from my resume</button>
        {message && <p className="mt-2 text-sm" role="status">{message}</p>}
      </section>

      <fieldset disabled={!ready || busy} className="space-y-4">
        <section className={card}>
          <h2 className="font-serif text-xl font-bold">Basic information</h2>
          <div className="mt-3 grid gap-3 sm:grid-cols-2">
            <label className="text-sm font-bold">Full name *<input className={box} value={name} maxLength={80} onChange={(e) => { setMessage(''); setName(e.target.value) }} /></label>
            {basics.map(([key, label, type, required]) => (
              <label key={key} className="text-sm font-bold">{label}{required && ' *'}
                <input className={box} type={type} value={d[key]} maxLength={200} onChange={(e) => set(key, e.target.value)} />
              </label>
            ))}
          </div>
          <label className="mt-3 block text-sm font-bold">Skills * (separate with commas)
            <textarea className={box} rows={2} value={d.skills} maxLength={1500} onChange={(e) => set('skills', e.target.value)} />
          </label>
          <label className="mt-3 block text-sm font-bold">About you (2 or 3 lines)
            <textarea className={box} rows={3} value={d.summary} maxLength={800} onChange={(e) => set('summary', e.target.value)} />
          </label>
        </section>

        {lists.map(([key, title, add, required, fields]) => (
          <section key={key} className={card}>
            <h2 className="font-serif text-xl font-bold">{title}{required && ' *'}</h2>
            {d[key].map((row, i) => (
              <div key={i} className="mt-3 grid gap-3 border-b border-latte pb-3 sm:grid-cols-2">
                {fields.map(([field, label, type]) => (
                  <label key={field} className={`text-sm font-bold ${type === 'area' ? 'sm:col-span-2' : ''}`}>{label}
                    {type === 'area'
                      ? <textarea className={box} rows={3} value={row[field]} maxLength={1200} onChange={(e) => setRow(key, i, field, e.target.value)} />
                      : <input className={box} value={row[field]} maxLength={200} onChange={(e) => setRow(key, i, field, e.target.value)} />}
                  </label>
                ))}
                <button type="button" className="justify-self-start text-sm font-bold underline" onClick={() => set(key, d[key].filter((_, n) => n !== i))}>Remove</button>
              </div>
            ))}
            <button type="button" className="mt-3 rounded-full bg-tint px-4 py-1.5 text-sm font-bold" disabled={d[key].length >= 8}
              onClick={() => set(key, [...d[key], Object.fromEntries(fields.map(([f]) => [f, '']))])}>+ {add}</button>
          </section>
        ))}

        <div className="flex flex-wrap items-center gap-3">
          <button className="rounded-full bg-coffee px-6 py-2 font-bold text-cream disabled:opacity-50">Save details</button>
          {message && <p>{message}</p>}
        </div>
      </fieldset>
      {!ready && message && <p role="alert">{message}</p>}
    </form>
  )
}
