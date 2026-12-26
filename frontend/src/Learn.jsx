import { API } from './config.js'
import { useEffect, useState } from 'react'
import { supabase } from './supabase.js'

const pill = 'rounded-full bg-coffee px-5 py-2 text-sm font-bold text-cream disabled:opacity-50'
const box = 'rounded-xl border border-latte bg-paper p-4'
const day = (d) => new Date(d).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })

async function post(path, token, body) {
  const res = await fetch(API + path, { method: 'POST', headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' }, body: JSON.stringify(body) })
  if (!res.ok) {
    const data = await res.json().catch(() => null)
    throw new Error(typeof data?.detail === 'string' ? data.detail : 'Request failed. Is the backend running?')
  }
  return res
}

function CourseView({ course, onDone }) {
  const { roadmap, lessons, quiz, project } = course.content
  const [picked, setPicked] = useState({})
  const [work, setWork] = useState(course.project)
  const [score, setScore] = useState(course.score)
  const [checked, setChecked] = useState(false)
  const [message, setMessage] = useState('')
  const passed = score >= 60

  async function update(values) {
    const { error } = await supabase.from('courses').update(values).eq('id', course.id)
    if (error) return setMessage(`Save failed: ${error.message}`)
    onDone({ ...course, ...values })
  }

  function grade() {
    const right = quiz.filter((q, i) => picked[i] === q.answer).length
    const result = Math.round((100 * right) / quiz.length)
    setChecked(true)
    setScore(result)
    update({ score: result })
  }

  return (
    <div className="space-y-4">
      <div className={box}><b>Roadmap</b><ol className="ml-5 list-decimal">{roadmap.map((s, i) => <li key={i}>{s}</li>)}</ol></div>
      {lessons.map((l, i) => (
        <details key={i} className={box} open={i === 0}>
          <summary className="cursor-pointer font-bold">Lesson {i + 1}: {l.title}</summary>
          <p className="mt-2 whitespace-pre-wrap">{l.body}</p>
        </details>
      ))}
      <div className={box}>
        <b>Quiz (60% to pass)</b>
        {quiz.map((q, i) => (
          <fieldset key={i} className="mt-3">
            <legend className="font-bold">{i + 1}. {q.q}</legend>
            {q.options.map((o, j) => (
              <label key={j} className="block">
                <input type="radio" name={`${course.id}-${i}`} checked={picked[i] === j} onChange={() => { setPicked({ ...picked, [i]: j }); setChecked(false) }} /> {o}
                {checked && picked[i] === j && (j === q.answer ? ' ✓' : ' ✗')}
              </label>
            ))}
          </fieldset>
        ))}
        <button className={`${pill} mt-3`} onClick={grade} disabled={Object.keys(picked).length < quiz.length}>Check answers</button>
        {score !== null && <p className="mt-2">Score: {score}% {passed ? '(passed)' : '(try again)'}</p>}
      </div>
      <div className={box}>
        <b>Mini project</b>
        <p>{project}</p>
        <textarea aria-label="Your mini project" className="mt-2 h-24 w-full rounded-lg border border-latte p-2" placeholder="Paste your GitHub link or describe what you built (at least 30 characters)" value={work} maxLength={4000} onChange={(e) => setWork(e.target.value)} />
        <button className={`${pill} mt-2`} disabled={!passed || work.trim().length < 30 || !!course.completed_at}
          onClick={() => update({ project: work.trim(), completed_at: new Date().toISOString() })}>
          {course.completed_at ? 'Course completed' : 'Submit and finish'}
        </button>
        {course.completed_at && <p className="mt-2">Your certificate and badge are ready.</p>}
      </div>
      {message && <p role="alert">{message}</p>}
    </div>
  )
}

export default function Learn({ session, view, skill: wanted }) {
  const [courses, setCourses] = useState(null)
  const [open, setOpen] = useState(null)
  const [skill, setSkill] = useState(wanted)
  const [language, setLanguage] = useState('Tanglish')
  const [busy, setBusy] = useState(false)
  const [message, setMessage] = useState('')

  useEffect(() => {
    supabase.from('courses').select('*').order('created_at', { ascending: false }).then(({ data, error }) => {
      if (error) setMessage(`Could not load courses: ${error.message}`)
      setCourses(data ?? [])
    })
  }, [])

  async function create(e) {
    e.preventDefault()
    setBusy(true)
    setMessage('Preparing your course…')
    try {
      const content = await (await post('/api/course', session.access_token, { skill: skill.trim(), language })).json()
      const { data, error } = await supabase.from('courses').insert({ skill: skill.trim(), language, content }).select('*').single()
      if (error) throw new Error(error.message)
      setCourses((list) => [data, ...list])
      setOpen(data.id)
      setSkill('')
      setMessage('')
    } catch (err) {
      setMessage(err.message)
    }
    setBusy(false)
  }

  async function certificate(c) {
    try {
      const { data } = await supabase.from('profiles').select('full_name').eq('id', session.user.id).single()
      const name = data?.full_name || session.user.email.split('@')[0]
      const res = await post('/api/certificate', session.access_token, { name, skill: c.skill, date: day(c.completed_at), score: c.score })
      const a = document.createElement('a')
      a.href = URL.createObjectURL(await res.blob())
      a.download = `${c.skill.replace(/[^\p{L}\p{N} _-]/gu, '') || 'course'} certificate.pdf`
      a.click()
      URL.revokeObjectURL(a.href)
    } catch (err) {
      setMessage(err.message)
    }
  }

  const done = (courses ?? []).filter((c) => c.completed_at)
  const current = courses?.find((c) => c.id === open)

  return (
    <main className="flex-1 overflow-auto p-4">
      <div className="mx-auto max-w-3xl space-y-4">
        <h1 className="font-serif text-2xl font-bold">{view}</h1>
        {message && <p role="status">{message}</p>}
        {!courses && <p>Loading…</p>}

        {view === 'My Learnings' && (
          <>
            <form onSubmit={create} className="flex flex-wrap gap-2">
              <input aria-label="Skill" required maxLength={60} placeholder="Skill, e.g. Docker" className="rounded-full border border-latte bg-paper px-4 py-2" value={skill} onChange={(e) => setSkill(e.target.value)} />
              <select aria-label="Language" className="rounded-full border border-latte bg-paper px-3 py-2" value={language} onChange={(e) => setLanguage(e.target.value)}>
                {['Tanglish', 'English', 'Tamil', 'Hindi'].map((l) => <option key={l}>{l}</option>)}
              </select>
              <button className={pill} disabled={busy || !courses || !skill.trim()}>Start course</button>
            </form>
            <div className="flex flex-wrap gap-2">
              {courses?.map((c) => (
                <button key={c.id} onClick={() => setOpen(c.id)} className={`rounded-full px-4 py-1.5 text-sm font-bold ${open === c.id ? 'bg-latte' : 'bg-tint'}`}>
                  {c.skill} ({c.language}){c.completed_at && ' ✓'}
                </button>
              ))}
            </div>
            {current && <CourseView key={current.id} course={current} onDone={(c) => setCourses((list) => list.map((x) => (x.id === c.id ? c : x)))} />}
          </>
        )}

        {view !== 'My Learnings' && courses && !done.length && <p>Nothing yet. Finish a course in My Learnings.</p>}
        {view === 'My Certificates' && done.map((c) => (
          <div key={c.id} className={`${box} flex flex-wrap items-center justify-between gap-2`}>
            <span><b>{c.skill}</b> · {day(c.completed_at)} · {c.score}%</span>
            <button className={pill} onClick={() => certificate(c)}>Download PDF</button>
          </div>
        ))}
        {view === 'Badges' && (
          <div className="flex flex-wrap gap-4">
            {done.map((c) => (
              <div key={c.id} className="w-36 rounded-xl bg-coffee p-4 text-center text-cream">
                <div className="text-3xl" aria-hidden="true">★</div><b>{c.skill}</b><p className="text-xs">{day(c.completed_at)}</p>
              </div>
            ))}
          </div>
        )}
      </div>
    </main>
  )
}
