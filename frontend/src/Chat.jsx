import { API } from './config.js'
import { useEffect, useRef, useState } from 'react'
import Body, { MATCH, RESUME, plain } from './Card.jsx'
import { download } from './download.js'
import Home from './Home.jsx'
import { wantsResume } from './intent.js'
import Voice, { finished } from './Voice.jsx'
import { supabase } from './supabase.js'

const INTERVIEW = 'Mock interview: '
const isInterview = (chat, history) => chat?.title.startsWith(INTERVIEW) && !finished(history)
const Speech = window.SpeechRecognition || window.webkitSpeechRecognition

async function api(path, token, options) {
  const res = await fetch(API + path, { ...options, headers: { Authorization: `Bearer ${token}`, ...options.headers } })
  const data = await res.json().catch(() => null)
  if (!res.ok || !data) throw new Error(typeof data?.detail === 'string' ? data.detail : 'Request failed. Is the backend running, and is the message short enough?')
  return data
}

function check({ data, error }) {
  if (error) throw new Error(error.message)
  return data
}

export default function Chat({ session, view, onView, onLearn }) {
  const [learned, setLearned] = useState([])
  const [chats, setChats] = useState([])
  const [current, setCurrent] = useState(null)
  const [messages, setMessages] = useState([])
  const [search, setSearch] = useState('')
  const [draft, setDraft] = useState('')
  const [attached, setAttached] = useState(null)
  const [busy, setBusy] = useState(false)
  const [listening, setListening] = useState(false)
  const [error, setError] = useState('')
  const [role, setRole] = useState('')
  const [voice, setVoice] = useState(false)
  const [talking, setTalking] = useState(null)
  const [menu, setMenu] = useState(null) // { id, sure }
  const [note, setNote] = useState('')
  const end = useRef(null)
  const mic = useRef(null)

  useEffect(() => {
    supabase.from('chats').select('id, title, created_at').order('created_at', { ascending: false })
      .then(({ data, error }) => (error ? setError(`Could not load chats: ${error.message}`) : setChats(data)))
    return () => {
      mic.current?.abort()
      window.speechSynthesis?.cancel()
    }
  }, [])
  useEffect(() => {
    end.current?.scrollIntoView({ block: 'end' })
  }, [messages, busy])

  // "Communication Test" in the menu opens the voice screen right away
  useEffect(() => {
    if (view !== 'Communication Test') return
    setTalking({ title: 'Communication test' })
    onView('Chat')
  }, [view, onView])

  // skills with a finished course, shown on match cards; reloaded on return from My Learnings
  useEffect(() => {
    supabase.from('courses').select('skill').not('completed_at', 'is', null).then(({ data }) => {
      if (data) setLearned(data.map((c) => c.skill.toLowerCase()))
    })
  }, [view])

  async function open(chat) {
    setCurrent(chat)
    setMessages([])
    setError('')
    if (!chat) return
    setBusy(true)
    try {
      setMessages(check(await supabase.from('messages').select('role, content').eq('chat_id', chat.id).order('id')))
    } catch (e) {
      setError(e.message)
    }
    setBusy(false)
  }

  async function reply(chat, history) {
    setBusy(true)
    setError('')
    try {
      const interview = isInterview(chat, history)
      const data = await api(interview ? '/api/interview' : '/api/chat', session.access_token, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ role: interview ? chat.title.slice(INTERVIEW.length) : undefined, messages: history.slice(-20).map(({ role, content }) => ({ role, content: plain(content).slice(0, 20000) })) }),
      })
      const answer = { role: 'assistant', content: data.reply }
      check(await supabase.from('messages').insert({ chat_id: chat.id, ...answer }))
      setMessages([...history, answer])
      if (voice && window.speechSynthesis) {
        window.speechSynthesis.cancel()
        window.speechSynthesis.speak(new SpeechSynthesisUtterance(data.reply.replaceAll('*', '')))
      }
    } catch (e) {
      setError(e.message)
    }
    setBusy(false)
  }

  async function match(chat, history, jd) {
    setBusy(true)
    setError('')
    try {
      const data = await api('/api/match', session.access_token, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ jd }),
      })
      const answer = { role: 'assistant', content: MATCH + JSON.stringify({ ...data, jd }) }
      check(await supabase.from('messages').insert({ chat_id: chat.id, ...answer }))
      setMessages([...history, answer])
    } catch (e) {
      setError(e.message)
    }
    setBusy(false)
  }

  async function tailor({ role, jd }) {
    setBusy(true)
    setError('')
    try {
      const data = await api('/api/tailor', session.access_token, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ jd }),
      })
      const saved = check(await supabase.from('resumes').insert({ role, content: data.content }).select('id').single())
      const answer = { role: 'assistant', content: RESUME + JSON.stringify({ id: saved.id, role, left: data.left_out }) }
      check(await supabase.from('messages').insert({ chat_id: current.id, ...answer }))
      setMessages((list) => [...list, answer])
    } catch (e) {
      setError(e.message)
    }
    setBusy(false)
  }

  // built from the saved profile on the server; contact details never pass through the AI
  async function buildResume(chat) {
    try {
      const data = await api('/api/resume/build', session.access_token, { method: 'POST', headers: {} })
      const saved = check(await supabase.from('resumes').insert({ role: data.role, content: data.content }).select('id').single())
      const answer = { role: 'assistant', content: RESUME + JSON.stringify({ id: saved.id, role: data.role }) }
      check(await supabase.from('messages').insert({ chat_id: chat.id, ...answer }))
      setMessages((list) => [...list, answer])
    } catch (e) {
      setError(e.message)
    }
    setBusy(false)
  }

  async function interview(name, jd, gaps = []) {
    const target = name.trim().slice(0, 40)
    if (busy || target.length < 2) return
    setBusy(true)
    setError('')
    try {
      const chat = check(await supabase.from('chats').insert({ title: INTERVIEW + target }).select('id, title, created_at').single())
      const message = { role: 'user', content: `Start my mock interview for ${target}.${gaps.length ? `\nSkills in the job post that are not on my resume: ${gaps.join(', ')}` : ''}${jd ? `\nJob post:\n${jd}` : ''}` }
      check(await supabase.from('messages').insert({ chat_id: chat.id, ...message }))
      setChats((list) => [chat, ...list])
      setCurrent(chat)
      setMessages([message])
      setRole('')
      onView('Chat')
      await reply(chat, [message])
    } catch (err) {
      setError(err.message)
      setBusy(false)
    }
  }

  async function send(e, matching) {
    e.preventDefault()
    const typed = draft.trim()
    if (busy || (!typed && !attached)) return
    const jd = (attached?.text || typed).slice(0, 15000)
    if (matching && jd.length < 40) return setError('Paste or attach the full job post first.')
    mic.current?.stop()
    const content = attached ? `${typed || 'Please look at this file.'}\n\n[Attached: ${attached.name}]\n${attached.text}` : typed
    setBusy(true)
    setError('')
    try {
      let chat = current
      if (!chat) {
        chat = check(await supabase.from('chats').insert({ title: (typed || attached.name).slice(0, 40) }).select('id, title, created_at').single())
        setCurrent(chat)
        setChats((list) => [chat, ...list])
      }
      const message = { role: 'user', content }
      check(await supabase.from('messages').insert({ chat_id: chat.id, ...message }))
      const history = [...messages, message]
      setMessages(history)
      setDraft('')
      setAttached(null)
      await (matching ? match(chat, history, jd) : !attached && wantsResume(typed) ? buildResume(chat) : reply(chat, history))
    } catch (err) {
      setError(err.message)
      setBusy(false)
    }
  }

  async function attach(e) {
    const file = e.target.files[0]
    e.target.value = ''
    if (!file) return
    setBusy(true)
    setError('')
    try {
      const body = new FormData()
      body.append('file', file)
      const data = await api('/api/resume/extract', session.access_token, { method: 'POST', headers: {}, body })
      setAttached({ name: file.name, text: data.text.slice(0, 15000) })
    } catch (err) {
      setError(err.message)
    }
    setBusy(false)
  }

  function talk() {
    if (listening) return mic.current.stop()
    const r = new Speech()
    r.lang = navigator.language
    const before = draft
    r.continuous = true
    r.interimResults = true
    r.onresult = (ev) => setDraft(`${before} ${Array.from(ev.results, (x) => x[0].transcript).join(' ')}`.trim())
    r.onerror = () => setError('Microphone did not work. Allow mic access and try again.')
    r.onend = () => setListening(false)
    mic.current = r
    r.start()
    setListening(true)
  }

  const transcript = (list) => list.map((m) => `${m.role === 'user' ? 'You' : 'HireHatch'}:\n${plain(m.content)}`).join('\n\n')

  async function share(chat) {
    setError('')
    try {
      const list = check(await supabase.from('messages').select('role, content').eq('chat_id', chat.id).order('id'))
      const text = `${chat.title}\n\n${transcript(list)}`
      if (navigator.share) await navigator.share({ title: chat.title, text })
      else {
        await navigator.clipboard.writeText(text)
        setNote('Chat copied. Check it for personal details before pasting.')
      }
    } catch (e) {
      if (e.name !== 'AbortError') setError(`Could not share: ${e.message}`)
    }
    setMenu(null)
  }

  async function remove(chat) {
    if (menu?.sure !== true) return setMenu({ id: chat.id, sure: true })
    const { error } = await supabase.from('chats').delete().eq('id', chat.id)
    if (error) return setError(`Delete failed: ${error.message}`)
    setChats((list) => list.filter((c) => c.id !== chat.id))
    if (current?.id === chat.id) open(null)
    setMenu(null)
  }

  async function closeVoice(chat) {
    setTalking(null)
    if (!chat) return
    setChats((list) => (list.some((c) => c.id === chat.id) ? list : [chat, ...list]))
    await open(chat)
  }

  function exportChat() {
    const text = transcript(messages)
    const a = document.createElement('a')
    a.href = URL.createObjectURL(new Blob([text], { type: 'text/plain' }))
    a.download = `${current.title.replace(/[^\p{L}\p{N} _-]/gu, '') || 'chat'}.txt`
    a.click()
    URL.revokeObjectURL(a.href)
  }

  const shown = chats.filter((c) => c.title.toLowerCase().includes(search.toLowerCase()))
  const days = new Map()
  for (const c of shown) {
    const d = new Date(c.created_at).toDateString()
    const label = d === new Date().toDateString() ? 'Today' : d === new Date(Date.now() - 864e5).toDateString() ? 'Yesterday' : 'Earlier'
    days.set(label, [...(days.get(label) ?? []), c])
  }
  const soft = 'rounded-full border border-coffee px-4 py-1.5 text-sm font-bold disabled:opacity-40'

  return (
    <>
      {view === 'Mock Interview' && (
        <main className="page flex-1 overflow-auto p-4">
          <div className="mx-auto max-w-xl space-y-4">
            <h1 className="font-serif text-2xl font-bold">Mock Interview</h1>
            <form className="rise space-y-3 rounded-xl border border-latte bg-paper p-5" onSubmit={(e) => { e.preventDefault(); interview(role) }}>
              <p>Which role are you practising for? Five questions, then a score.</p>
              <input className="w-full rounded-full border border-latte bg-paper px-4 py-2" placeholder="Role, e.g. ML Intern" aria-label="Interview role" value={role} maxLength={40} onChange={(e) => setRole(e.target.value)} />
              <div className="flex gap-2">
                <button className="rounded-full bg-coffee px-5 py-2 font-bold text-cream disabled:opacity-50" disabled={busy || role.trim().length < 2}>Type answers</button>
                <button type="button" className="rounded-full bg-coffee px-5 py-2 font-bold text-cream disabled:opacity-50" disabled={busy || role.trim().length < 2}
                  onClick={() => { setTalking({ title: INTERVIEW + role.trim().slice(0, 40) }); setRole(''); onView('Chat') }}>Answer by voice</button>
              </div>
              {error && <p role="alert">{error}</p>}
            </form>
          </div>
        </main>
      )}

      <aside className={view === 'History' ? 'page flex-1 overflow-auto p-4' : 'hidden'}>
        <div className="mx-auto flex max-w-3xl flex-col gap-2">
        <h1 className="font-serif text-2xl font-bold">History</h1>
        {error && <p role="alert">{error}</p>}
        {note && <p role="status" className="text-xs">{note}</p>}
        <input className="rounded-full border border-latte bg-paper px-4 py-2" placeholder="Search chats" aria-label="Search chats" value={search} onChange={(e) => setSearch(e.target.value)} />
        {!shown.length && <p>No chats yet.</p>}
        {[...days].map(([label, list]) => (
          <div key={label}>
            <p className="px-2 py-1 text-xs text-mocha">{label}</p>
            {list.map((c) => (
              <div key={c.id}>
                <div className={`rise flex items-center rounded-lg border border-latte ${current?.id === c.id ? 'bg-tint font-bold' : 'bg-paper'}`}>
                  <button disabled={busy} onClick={() => { open(c); onView('Chat') }} className="min-w-0 flex-1 truncate px-2 py-2 text-left">{c.title}</button>
                  <button className="px-2" aria-label={`Options for ${c.title}`} onClick={() => setMenu(menu?.id === c.id ? null : { id: c.id })}>⋯</button>
                </div>
                {menu?.id === c.id && (
                  <div className="flex gap-3 px-2 py-1 text-xs font-bold">
                    <button onClick={() => share(c)}>Share</button>
                    <button onClick={() => remove(c)} disabled={busy}>{menu.sure ? 'Click again to delete' : 'Delete'}</button>
                  </div>
                )}
              </div>
            ))}
          </div>
        ))}
        </div>
      </aside>

      <section className={view === 'Chat' ? 'page flex min-h-0 min-w-0 flex-1 flex-col' : 'hidden'}>
        <header className="flex items-center justify-between gap-3 border-b border-tint px-4 py-3">
          <b className="truncate">{current?.title ?? 'New chat'}</b>
          <button className={`${soft} ml-auto shrink-0`} onClick={() => open(null)} disabled={busy}>+ New chat</button>
          <label className="shrink-0 text-sm"><input type="checkbox" checked={voice} onChange={(e) => { setVoice(e.target.checked); if (!e.target.checked) window.speechSynthesis?.cancel() }} /> Read aloud</label>
          <button className={`${soft} shrink-0`} onClick={exportChat} disabled={!messages.length}>Export chat</button>
        </header>
        <div className="flex-1 space-y-3 overflow-y-auto p-4 md:px-10" aria-live="polite">
          {!messages.length && !busy && <Home name={session.user.user_metadata?.full_name?.split(' ')[0]} onView={onView} />}
          {messages.map((m, i) => (
            <div key={i} className={`w-fit max-w-[85%] whitespace-pre-wrap break-words rounded-xl px-4 py-3 text-sm ${m.role === 'user' ? 'ml-auto bg-coffee text-cream' : 'border border-tint bg-paper'}`}>
              <Body learned={learned} onInterview={(m) => interview(m.role, m.jd, m.missing)} onLearn={onLearn} content={m.content} busy={busy} onTailor={tailor} onDownload={(id, f) => download(id, f, session.access_token).catch((e) => setError(e.message))} />
            </div>
          ))}
          {busy && <p className="text-sm">Please wait…</p>}
          <div ref={end} />
        </div>
        {(error || (!busy && messages.at(-1)?.role === 'user')) && (
          <p className="px-4 text-sm" role="alert">
            {error || 'No reply yet.'}{' '}
            {!busy && messages.at(-1)?.role === 'user' && <button className="font-bold underline" onClick={() => reply(current, messages)}>Retry</button>}
            {!busy && messages.at(-1)?.role === 'user' && !isInterview(current, messages) && <button className="ml-3 font-bold underline" onClick={() => match(current, messages, messages.at(-1).content.replace(/^[\s\S]*?\n\n\[Attached: [^\n]*\]\n/, '').slice(0, 15000))}>Retry as Match</button>}
          </p>
        )}
        {attached && <p className="px-4 text-sm">📎 {attached.name} <button className="underline" onClick={() => setAttached(null)}>Remove</button></p>}
        {current?.title === 'Communication test' && !finished(messages) ? (
          <button className="m-4 rounded-full bg-coffee py-3 font-bold text-cream" onClick={() => setTalking({ title: current.title, existing: current })} disabled={busy}>🎤 Continue by voice</button>
        ) : (
        <form onSubmit={send} className="m-3 flex items-center gap-2 rounded-full border border-coffee bg-paper p-1.5 md:mx-10">
          <label className={`${soft} shrink-0 cursor-pointer focus-within:outline-2`}>
            + Attach
            <input type="file" accept=".pdf,.docx" className="sr-only" onChange={attach} disabled={busy} />
          </label>
          <input className="min-w-0 flex-1 bg-transparent px-2 py-1 text-sm outline-none" placeholder="Drop a job post or ask me anything" aria-label="Message" value={draft} maxLength={15000} onChange={(e) => setDraft(e.target.value)} />
          {Speech && <button type="button" className={`${soft} shrink-0 ${listening ? 'bg-tint' : ''}`} onClick={talk} aria-label={listening ? 'Stop microphone' : 'Speak'}>🎤</button>}
          {!isInterview(current, messages) && <button type="button" className={`${soft} shrink-0`} onClick={(e) => send(e, true)} disabled={busy}>Match</button>}
          <button className="shrink-0 rounded-full bg-coffee px-5 py-2 text-sm font-bold text-cream disabled:opacity-50" disabled={busy}>Send</button>
        </form>
        )}
      </section>
      {talking && <Voice session={session} title={talking.title} existing={talking.existing} onClose={closeVoice} />}
    </>
  )
}
