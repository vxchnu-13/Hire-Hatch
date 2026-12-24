import { useEffect, useState } from 'react'
import { download } from './download.js'
import { supabase } from './supabase.js'

export default function Resumes({ session }) {
  const [list, setList] = useState([])
  const [message, setMessage] = useState('Loading…')

  useEffect(() => {
    supabase.from('resumes').select('id, role, content, created_at').order('created_at', { ascending: false }).then(({ data, error }) => {
      if (error) return setMessage(`Could not load resumes: ${error.message}`)
      setList(data)
      setMessage(data.length ? '' : 'No tailored resumes yet. Use Match in chat, then Tailor my resume.')
    })
  }, [])

  async function save(r) {
    const { error } = await supabase.from('resumes').update({ content: r.content }).eq('id', r.id)
    setMessage(error ? `Save failed: ${error.message}` : 'Saved.')
    return !error
  }

  async function get(r, format) {
    if (!(await save(r))) return
    download(r.id, format, session.access_token).catch((e) => setMessage(e.message))
  }

  async function remove(r) {
    if (r.confirm !== true) return setList((l) => l.map((x) => (x.id === r.id ? { ...x, confirm: true } : x)))
    const { error } = await supabase.from('resumes').delete().eq('id', r.id)
    if (error) return setMessage(`Delete failed: ${error.message}`)
    setList((l) => l.filter((x) => x.id !== r.id))
  }

  const button = 'rounded-full bg-tint px-4 py-1.5 text-sm font-bold'
  return (
    <main className="flex-1 overflow-auto p-4">
      <div className="mx-auto max-w-3xl space-y-4">
        <h1 className="font-serif text-2xl font-bold">My Resumes</h1>
        {message && <p role="status">{message}</p>}
        {list.map((r) => (
          <details key={r.id} className="rounded-xl border border-latte bg-paper p-4">
            <summary className="cursor-pointer font-bold">{r.role} resume · {new Date(r.created_at).toLocaleDateString()}</summary>
            <textarea aria-label={`${r.role} resume text`} className="mt-3 h-80 w-full rounded-lg border border-latte p-3 text-sm" value={r.content}
              onChange={(e) => setList((l) => l.map((x) => (x.id === r.id ? { ...x, content: e.target.value } : x)))} />
            <div className="mt-2 flex flex-wrap gap-2">
              <button className={button} onClick={() => save(r)}>Save</button>
              <button className={button} onClick={() => get(r, 'pdf')}>Download PDF</button>
              <button className={button} onClick={() => get(r, 'docx')}>Download Word</button>
              <button className={button} onClick={() => remove(r)}>{r.confirm ? 'Click again to delete' : 'Delete'}</button>
            </div>
          </details>
        ))}
      </div>
    </main>
  )
}
