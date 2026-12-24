import { useEffect, useState } from 'react'
import { supabase } from './supabase.js'

export default function Profile({ session }) {
  const id = session.user.id
  const [text, setText] = useState('')
  const [file, setFile] = useState(null)
  const [path, setPath] = useState(null)
  const [ready, setReady] = useState(false)
  const [busy, setBusy] = useState(false)
  const [message, setMessage] = useState('')

  useEffect(() => {
    supabase.from('profiles').select('resume_text, resume_path').eq('id', id).single().then(({ data, error }) => {
      if (error) return setMessage(`Could not load your profile: ${error.message}`)
      setText(data.resume_text)
      setPath(data.resume_path)
      setReady(true)
    })
  }, [id])

  async function upload(e) {
    const picked = e.target.files[0]
    e.target.value = ''
    if (!picked) return
    setBusy(true)
    setMessage('Reading your resume…')
    const body = new FormData()
    body.append('file', picked)
    try {
      const res = await fetch('/api/resume/extract', { method: 'POST', headers: { Authorization: `Bearer ${session.access_token}` }, body })
      const data = await res.json()
      if (!res.ok) throw new Error(data.detail)
      setText(data.text)
      setFile(picked)
      setMessage('Check the text, fix any mistakes, then save.')
    } catch (err) {
      setMessage(err instanceof SyntaxError || err instanceof TypeError ? 'Backend is not running. Start it on port 8000.' : err.message)
    }
    setBusy(false)
  }

  async function save() {
    setBusy(true)
    setMessage('Saving…')
    let next = path
    if (file) {
      next = `${id}/resume.${file.name.split('.').pop().toLowerCase()}`
      const { error } = await supabase.storage.from('resumes').upload(next, file, { upsert: true })
      if (error) {
        setBusy(false)
        return setMessage(`File upload failed: ${error.message}`)
      }
    }
    const { error } = await supabase.from('profiles').update({ resume_text: text, resume_path: next }).eq('id', id).select('id').single()
    if (error) setMessage(`Save failed: ${error.message}`)
    else {
      if (path && path !== next) await supabase.storage.from('resumes').remove([path])
      setPath(next)
      setFile(null)
      setMessage('Saved to your profile.')
    }
    setBusy(false)
  }

  return (
    <div className="min-h-dvh">
      <header className="flex items-center justify-between gap-3 bg-coffee px-6 py-3 text-cream">
        <b>HireHatch</b>
        <span className="ml-auto truncate text-sm">{session.user.email}</span>
        <button className="rounded-full border border-cream px-4 py-1 text-sm" onClick={() => supabase.auth.signOut().then(() => window.location.assign('/'))}>Log out</button>
      </header>
      <main className="mx-auto max-w-3xl p-4">
        <section className="rounded-xl border border-latte bg-paper p-6">
          <h1 className="font-serif text-2xl font-bold">Profile</h1>
          <p className="mt-1">Upload your resume as PDF or DOCX (up to 5 MB).</p>
          <label className="mt-4 inline-block cursor-pointer rounded-full bg-tint px-5 py-2 font-bold focus-within:outline-2">
            Choose resume
            <input type="file" accept=".pdf,.docx" className="sr-only" onChange={upload} disabled={!ready || busy} />
          </label>
          {path && <span className="ml-3 text-sm">A resume file is saved.</span>}
          <label className="mt-4 block font-bold">Resume text
            <textarea className="mt-2 h-80 w-full rounded-lg border border-latte p-3 font-normal" value={text} onChange={(e) => setText(e.target.value)} disabled={!ready || busy} />
          </label>
          <button className="mt-3 rounded-full bg-coffee px-6 py-2 font-bold text-cream disabled:opacity-50" onClick={save} disabled={!ready || busy || !text.trim()}>Save to profile</button>
          {message && <p className="mt-3" role="status">{message}</p>}
        </section>
      </main>
    </div>
  )
}
