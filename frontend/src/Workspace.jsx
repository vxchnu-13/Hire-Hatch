import { useState } from 'react'
import Chat from './Chat.jsx'
import Learn from './Learn.jsx'
import Profile from './Profile.jsx'
import Resumes from './Resumes.jsx'
import { supabase } from './supabase.js'

const items = [
  ['☺', 'Profile'], ['▤', 'My Resumes'], ['☑', 'Job Tracker', 10], ['▦', 'Calendar', 10], ['✎', 'My Learnings'],
  ['✪', 'My Certificates'], ['★', 'Badges'], ['♪', 'Notifications', 10], ['▲', 'Progress Dashboard', 10],
]

export default function Workspace({ session }) {
  const [view, setView] = useState('Chat')
  const [skill, setSkill] = useState('')
  const item = items.find((i) => i[1] === view)
  const link = (name) => `flex shrink-0 items-center gap-3 rounded-lg px-3 py-2 text-left ${view === name ? 'bg-mocha' : 'hover:bg-mocha'}`

  return (
    <div className="flex h-dvh flex-col md:flex-row">
      <nav className="flex gap-1 overflow-x-auto bg-coffee p-2 text-sm text-cream md:w-40 md:flex-col md:overflow-y-auto">
        <button className="shrink-0 px-3 py-2 text-left text-lg font-bold" onClick={() => setView('Chat')}>HireHatch</button>
        {items.map(([icon, name]) => (
          <button key={name} className={link(name)} onClick={() => { setSkill(''); setView(name) }}>
            <span aria-hidden="true">{icon}</span>{name}
          </button>
        ))}
        <button className="shrink-0 rounded-lg px-3 py-2 text-left md:mt-auto" onClick={() => supabase.auth.signOut().then(() => window.location.assign('/'))}>Log out</button>
      </nav>
      {/* Chat stays mounted so an open conversation is not lost when switching pages */}
      <div className={view === 'Chat' ? 'flex min-h-0 flex-1 flex-col md:flex-row' : 'hidden'}>
        <Chat session={session} onLearn={(s) => { setSkill(s); setView('My Learnings') }} />
      </div>
      {view === 'Profile' && <Profile session={session} />}
      {view === 'My Resumes' && <Resumes session={session} />}
      {['My Learnings', 'My Certificates', 'Badges'].includes(view) && <Learn key={view} session={session} view={view} skill={skill} />}
      {item?.[2] && (
        <main className="flex-1 p-8">
          <h1 className="font-serif text-2xl font-bold">{view}</h1>
          <p className="mt-2">Coming in step {item[2]}.</p>
        </main>
      )}
    </div>
  )
}
