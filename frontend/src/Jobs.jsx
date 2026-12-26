import { API } from './config.js'
import { useEffect, useState } from 'react'
import Gmail from './Gmail.jsx'
import { supabase } from './supabase.js'

const pill = 'rounded-full bg-coffee px-4 py-1.5 text-sm font-bold text-cream disabled:opacity-50'
const light = 'rounded-full bg-tint px-4 py-1.5 text-sm font-bold'
const field = 'rounded-lg border border-latte bg-paper px-3 py-1.5'
const box = 'rounded-xl border border-latte bg-paper p-4'
const DAY = 864e5
const day = (d) => new Date(d).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })
const key = (d) => new Date(d).toLocaleDateString('en-CA') // local YYYY-MM-DD

function events(jobs) {
  return jobs.flatMap((j) => {
    const name = `${j.role} at ${j.company}`
    const list = []
    if (j.deadline && j.status === 'saved') list.push({ date: j.deadline, text: `Deadline: ${name}` })
    if (j.interview_at && j.status !== 'rejected') list.push({ date: key(j.interview_at), text: `Interview: ${name} at ${new Date(j.interview_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}` })
    if (j.applied_at && j.status === 'applied') list.push({ date: key(new Date(j.applied_at).getTime() + 7 * DAY), text: `Follow up: ${name}` })
    return list
  }).sort((a, b) => a.date.localeCompare(b.date))
}

function Job({ job, session, change, remove, fail }) {
  const [approved, setApproved] = useState(!!job.approved_at)
  const [proof, setProof] = useState(null)
  const [draft, setDraft] = useState('')
  const [busy, setBusy] = useState(false)
  const [sure, setSure] = useState(false)

  async function markApplied() {
    setBusy(true)
    const path = `${session.user.id}/${job.id}.${proof.name.split('.').pop().toLowerCase()}`
    const { error } = await supabase.storage.from('proofs').upload(path, proof, { upsert: true })
    if (error) fail(`Proof upload failed: ${error.message}`)
    else await change(job, { status: 'applied', approved_at: new Date().toISOString(), applied_at: new Date().toISOString(), proof_path: path })
    setBusy(false)
  }

  async function viewProof() {
    const { data, error } = await supabase.storage.from('proofs').createSignedUrl(job.proof_path, 60)
    if (error) return fail(error.message)
    const a = document.createElement('a')
    a.href = data.signedUrl
    a.target = '_blank'
    a.rel = 'noreferrer'
    a.click()
  }

  async function followUp() {
    setBusy(true)
    const res = await fetch(`${API}/api/followup`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${session.access_token}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({ company: job.company, role: job.role, applied_on: day(job.applied_at) }),
    }).catch(() => null)
    const data = await res?.json().catch(() => null)
    if (res?.ok) setDraft(data.draft)
    else fail(typeof data?.detail === 'string' ? data.detail : 'Draft failed. Is the backend running?')
    setBusy(false)
  }

  return (
    <div className={box}>
      <p className="font-bold">{job.role} · {job.company}</p>
      <p className="text-sm">
        {job.deadline && `Deadline ${day(job.deadline)}. `}{job.applied_at && `Applied ${day(job.applied_at)}. `}
        {/^https?:\/\//i.test(job.link) && <a className="underline" href={job.link} target="_blank" rel="noreferrer">Open job page</a>}
      </p>
      <div className="mt-2 flex flex-wrap items-center gap-3 text-sm">
        <label>Status <select className={field} value={job.status} onChange={(e) => change(job, { status: e.target.value })}>
          {['saved', 'applied', 'interview', 'offer', 'rejected'].map((s) => <option key={s} disabled={s === 'applied' && !job.applied_at}>{s}</option>)}
        </select></label>
        <label>Interview <input type="datetime-local" className={field} defaultValue={job.interview_at ? `${key(job.interview_at)}T${new Date(job.interview_at).toTimeString().slice(0, 5)}` : ''}
          onBlur={(e) => change(job, { interview_at: e.target.value ? new Date(e.target.value).toISOString() : null })} /></label>
      </div>
      {!job.applied_at && job.status === 'saved' && (
        <div className="mt-3 space-y-2 text-sm">
          <label className="block"><input type="checkbox" checked={approved} onChange={(e) => setApproved(e.target.checked)} /> I approve this application and I have submitted it on the job site.</label>
          <label className="block">Proof (screenshot or PDF) <input type="file" accept="image/*,.pdf" disabled={!approved} onChange={(e) => setProof(e.target.files[0])} /></label>
          <button className={pill} disabled={!approved || !proof || busy} onClick={markApplied}>Mark as applied</button>
        </div>
      )}
      <div className="mt-3 flex flex-wrap gap-2">
        {job.proof_path && <button className={light} onClick={viewProof}>View proof</button>}
        {job.applied_at && <button className={light} onClick={followUp} disabled={busy}>Draft follow-up</button>}
        <button className={light} onClick={() => (sure ? remove(job) : setSure(true))}>{sure ? 'Click again to delete' : 'Delete'}</button>
      </div>
      {draft && (
        <div className="mt-3">
          <textarea aria-label="Follow-up draft" className={`${field} h-48 w-full`} value={draft} onChange={(e) => setDraft(e.target.value)} />
          <button className={light} onClick={() => navigator.clipboard.writeText(draft)}>Copy</button>
          <span className="ml-2 text-sm">Nothing is sent. Check it, then send from your own email.</span>
        </div>
      )}
    </div>
  )
}

export default function Jobs({ session, view }) {
  const [jobs, setJobs] = useState(null)
  const [counts, setCounts] = useState(null)
  const [month, setMonth] = useState(() => new Date(new Date().getFullYear(), new Date().getMonth(), 1))
  const [message, setMessage] = useState('')

  useEffect(() => {
    supabase.from('jobs').select('*').order('created_at', { ascending: false }).then(({ data, error }) => {
      if (error) setMessage(`Could not load jobs: ${error.message}`)
      setJobs(data ?? [])
    })
    if (view === 'Progress Dashboard') {
      Promise.all([
        supabase.from('resumes').select('id'),
        supabase.from('courses').select('completed_at'),
        supabase.from('chats').select('title'),
      ]).then(([r, c, m]) => setCounts({
        'Tailored resumes': r.data?.length ?? 0,
        'Courses completed': c.data?.filter((x) => x.completed_at).length ?? 0,
        'Mock interviews started': m.data?.filter((x) => x.title.startsWith('Mock interview: ')).length ?? 0,
      }))
    }
  }, [view])

  async function add(e) {
    e.preventDefault()
    const form = e.target
    const values = Object.fromEntries(new FormData(form))
    const { data, error } = await supabase.from('jobs').insert({ ...values, deadline: values.deadline || null }).select('*').single()
    if (error) return setMessage(`Could not add: ${error.message}`)
    setJobs((list) => [data, ...list])
    setMessage('')
    form.reset()
  }

  async function change(job, values) {
    const { data, error } = await supabase.from('jobs').update(values).eq('id', job.id).select('*').single()
    if (error) return setMessage(`Save failed: ${error.message}`)
    setJobs((list) => list.map((x) => (x.id === job.id ? data : x)))
    setMessage('')
  }

  async function remove(job) {
    const { error } = await supabase.from('jobs').delete().eq('id', job.id)
    if (error) return setMessage(`Delete failed: ${error.message}`)
    if (job.proof_path) await supabase.storage.from('proofs').remove([job.proof_path])
    setJobs((list) => list.filter((x) => x.id !== job.id))
  }

  const all = events(jobs ?? [])
  const today = key(new Date())
  const soon = key(Date.now() + 3 * DAY)
  const alerts = all.filter((e) => e.date <= soon && (e.date >= today || e.text.startsWith('Follow up')))
  const first = month.getDay()
  const length = new Date(month.getFullYear(), month.getMonth() + 1, 0).getDate()

  return (
    <main className="flex-1 overflow-auto p-4">
      <div className="mx-auto max-w-3xl space-y-4">
        <h1 className="font-serif text-2xl font-bold">{view}</h1>
        {message && <p role="alert">{message}</p>}
        {!jobs && <p>Loading…</p>}

        {view === 'Job Tracker' && jobs && (
          <>
            <form onSubmit={add} className={`${box} flex flex-wrap gap-2`}>
              <input name="company" required maxLength={100} placeholder="Company" aria-label="Company" className={field} />
              <input name="role" required maxLength={100} placeholder="Role" aria-label="Role" className={field} />
              <input name="link" type="url" placeholder="Job link (optional)" aria-label="Job link" className={field} />
              <label className="text-sm">Deadline <input name="deadline" type="date" className={field} /></label>
              <button className={pill}>Add job</button>
            </form>
            <Gmail jobs={jobs} change={change} />
            {jobs.map((j) => <Job key={j.id} job={j} session={session} change={change} remove={remove} fail={setMessage} />)}
          </>
        )}

        {view === 'Calendar' && (
          <>
            <div className="flex items-center gap-3">
              <button className={light} aria-label="Previous month" onClick={() => setMonth(new Date(month.getFullYear(), month.getMonth() - 1, 1))}>‹</button>
              <b>{month.toLocaleDateString('en-IN', { month: 'long', year: 'numeric' })}</b>
              <button className={light} aria-label="Next month" onClick={() => setMonth(new Date(month.getFullYear(), month.getMonth() + 1, 1))}>›</button>
            </div>
            <div className="grid grid-cols-7 gap-1 text-xs">
              {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map((d) => <b key={d}>{d}</b>)}
              {Array.from({ length: first }, (_, i) => <div key={`x${i}`} />)}
              {Array.from({ length }, (_, i) => {
                const date = key(new Date(month.getFullYear(), month.getMonth(), i + 1))
                return (
                  <div key={date} className={`min-h-16 min-w-0 rounded-lg border p-1 ${date === today ? 'border-coffee bg-tint' : 'border-latte bg-paper'}`}>
                    {i + 1}
                    {all.filter((e) => e.date === date).map((e) => <p key={e.text} className="mt-1 break-words rounded bg-coffee px-1 text-cream">{e.text}</p>)}
                  </div>
                )
              })}
            </div>
          </>
        )}

        {view === 'Notifications' && jobs && (
          alerts.length ? alerts.map((e) => <p key={e.date + e.text} className={box}><b>{e.date === today ? 'Today' : day(e.date)}</b> · {e.text}</p>)
            : <p>Nothing due in the next 3 days.</p>
        )}

        {view === 'Progress Dashboard' && jobs && (
          <div className="grid grid-cols-2 gap-3 md:grid-cols-3">
            {Object.entries({
              'Jobs tracked': jobs.length,
              Applied: jobs.filter((j) => j.applied_at).length,
              'At interview': jobs.filter((j) => j.status === 'interview').length,
              Offers: jobs.filter((j) => j.status === 'offer').length,
              ...counts,
            }).map(([label, n]) => <div key={label} className={box}><p className="text-3xl font-bold">{n}</p><p className="text-sm">{label}</p></div>)}
          </div>
        )}
      </div>
    </main>
  )
}
