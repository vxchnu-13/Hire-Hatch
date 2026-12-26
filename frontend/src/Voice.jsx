import { API } from './config.js'
import { useEffect, useRef, useState } from 'react'
import { supabase } from './supabase.js'

const Speech = window.SpeechRecognition || window.webkitSpeechRecognition
const QUIET = 6000 // silence after speech before the answer is sent
export const finished = (history) => history.some((m) => /^\*\*(Interview|Communication) score/.test(m.content))

function check({ data, error }) {
  if (error) throw new Error(error.message)
  return data
}

// Hands-free conversation: the assistant speaks, listens, and sends when you stop talking.
export default function Voice({ session, title, existing, onClose }) {
  const isTest = title === 'Communication test'
  const [phase, setPhase] = useState('idle')
  const [said, setSaid] = useState('')
  const [heard, setHeard] = useState('')
  const [error, setError] = useState('')
  const chat = useRef(existing)
  const history = useRef([])
  const seconds = useRef([])
  const rec = useRef(null)
  const alive = useRef(true)
  const finish = useRef(null)

  useEffect(() => {
    alive.current = true
    return () => {
      alive.current = false
      rec.current?.abort()
      window.speechSynthesis?.cancel()
    }
  }, [])

  function fail(e) {
    if (!alive.current) return
    setError(e.message)
    setPhase('paused')
  }

  function speak(text, then) {
    if (!window.speechSynthesis) return then?.()
    window.speechSynthesis.cancel()
    const u = new SpeechSynthesisUtterance(text.replaceAll('*', ''))
    u.lang = 'en-IN'
    u.onend = () => alive.current && then?.()
    setPhase('speaking')
    window.speechSynthesis.speak(u)
  }

  // One answer can span several recognition sessions: Chrome ends them on its own during pauses.
  // Only our quiet timer or "Done speaking" sends it.
  function listen() {
    window.speechSynthesis?.cancel()
    rec.current?.abort()
    let before = ''
    let text = ''
    let start = 0
    let last = 0
    let quiet
    let send = false
    let blocked = false
    let empty = 0

    const stop = () => {
      send = true
      rec.current.stop()
    }

    function session() {
      const r = new Speech()
      r.lang = 'en-IN'
      r.continuous = true
      r.interimResults = true
      r.onresult = (e) => {
        last = Date.now()
        start ||= last
        empty = 0
        text = [before, ...Array.from(e.results, (x) => x[0].transcript)].join(' ').trim()
        setHeard(text)
        clearTimeout(quiet)
        quiet = setTimeout(stop, QUIET)
      }
      r.onerror = (e) => {
        if (e.error === 'no-speech' || e.error === 'aborted') return
        blocked = true
        setError(e.error === 'network' ? 'Speech service unreachable. Check your internet.' : 'Microphone problem. Allow mic access and use Chrome.')
      }
      r.onend = () => {
        if (!alive.current || rec.current !== r) return
        before = text
        if (!send && !blocked && (text || empty++ < 5)) return session()
        clearTimeout(quiet)
        if (!text) return setPhase('paused')
        answer(text, (last - start) / 1000)
      }
      rec.current = r
      r.start()
    }

    finish.current = stop
    setHeard('')
    setError('')
    setPhase('listening')
    session()
  }

  async function save(message) {
    check(await supabase.from('messages').insert({ chat_id: chat.current.id, ...message }))
    history.current = [...history.current, message]
  }

  async function answer(text, took) {
    setPhase('thinking')
    try {
      await save({ role: 'user', content: text.slice(0, 4000) })
      seconds.current.push(took)
      await next()
    } catch (e) {
      fail(e)
    }
  }

  async function next() {
    setPhase('thinking')
    setError('')
    const messages = history.current.slice(-20).map(({ role, content }) => ({ role, content }))
    const res = await fetch(API + (isTest ? '/api/communication' : '/api/interview'), {
      method: 'POST',
      headers: { Authorization: `Bearer ${session.access_token}`, 'Content-Type': 'application/json' },
      body: JSON.stringify(isTest ? { messages, seconds: seconds.current.slice(-10) } : { messages, role: title.slice('Mock interview: '.length) }),
    })
    const data = await res.json().catch(() => null)
    if (!res.ok || !data) throw new Error(typeof data?.detail === 'string' ? data.detail : 'Request failed. Is the backend running?')
    await save({ role: 'assistant', content: data.reply })
    if (!alive.current) return
    setSaid(data.reply)
    setHeard('')
    if (finished(history.current)) {
      speak(data.reply.split('\n')[0])
      setPhase('done')
    } else speak(data.reply, listen)
  }

  async function begin() {
    setPhase('thinking')
    setError('')
    try {
      if (!chat.current) {
        chat.current = check(await supabase.from('chats').insert({ title }).select('id, title, created_at').single())
        await save({ role: 'user', content: isTest ? 'Start my English communication test.' : `Start my mock interview for ${title.slice('Mock interview: '.length)}.` })
      } else if (!history.current.length) {
        history.current = check(await supabase.from('messages').select('role, content').eq('chat_id', chat.current.id).order('id'))
      }
      const latest = history.current.at(-1)
      if (latest?.role === 'assistant') {
        setSaid(latest.content)
        speak(latest.content, listen)
      } else await next()
    } catch (e) {
      fail(e)
    }
  }

  function retry() {
    if (!history.current.length || history.current.at(-1).role === 'user') return next().catch(fail)
    listen()
  }

  const button = 'rounded-full bg-cream px-6 py-2 font-bold text-coffee'
  const status = { idle: 'Ready when you are', thinking: 'Thinking…', speaking: 'Speaking…', listening: 'Listening…', paused: 'Paused', done: 'Finished' }[phase]
  return (
    <div role="dialog" aria-label={title} className="fixed inset-0 z-20 flex flex-col items-center gap-5 overflow-auto bg-coffee p-6 text-center text-cream">
      <h2 className="font-serif text-xl font-bold">{title}</h2>
      <div aria-hidden="true" className={`flex h-28 w-28 shrink-0 items-center justify-center rounded-full bg-mocha text-4xl ${phase === 'listening' || phase === 'speaking' ? 'animate-pulse' : ''}`}>🎤</div>
      <p role="status">{status}</p>
      {!Speech && <p>Voice needs Google Chrome.</p>}
      {said && <p className="max-w-2xl whitespace-pre-wrap">{said.replaceAll('*', '')}</p>}
      {heard && <p className="max-w-2xl text-sm opacity-80">You: {heard}</p>}
      {error && <p role="alert">{error}</p>}
      <div className="flex flex-wrap justify-center gap-3">
        {phase === 'idle' && <button className={button} onClick={begin} disabled={!Speech}>Start</button>}
        {phase === 'speaking' && <button className={button} onClick={listen}>Skip and speak</button>}
        {phase === 'listening' && <button className={button} onClick={() => finish.current()}>Done speaking</button>}
        {phase === 'paused' && <button className={button} onClick={retry}>Tap to continue</button>}
        <button className="rounded-full border border-cream px-6 py-2" onClick={() => onClose(chat.current)}>{phase === 'done' ? 'Close' : 'Exit'}</button>
      </div>
      {phase === 'idle' && <p className="max-w-md text-sm opacity-80">Speak your answers in English. It sends after 6 seconds of silence, or tap Done speaking. Your browser’s speech service converts your voice to text.</p>}
    </div>
  )
}
