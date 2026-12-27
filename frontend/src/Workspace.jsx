import { useState } from 'react'
import Chat from './Chat.jsx'
import Logo from './Logo.jsx'
import Icon from './Icon.jsx'
import Jobs from './Jobs.jsx'
import Learn from './Learn.jsx'
import Profile from './Profile.jsx'
import Resumes from './Resumes.jsx'
import { supabase } from './supabase.js'

const groups = [
  ['Practise', ['Mock Interview', 'Communication Test']],
  ['Apply', ['My Resumes', 'Job Tracker', 'Calendar', 'Notifications']],
  ['Grow', ['My Learnings', 'My Certificates', 'Badges', 'Progress Dashboard']],
  ['You', ['Profile', 'History']],
]

export default function Workspace({ session }) {
  const [view, setView] = useState('Chat')
  const [skill, setSkill] = useState('')
  const link = (name) => `nav-item flex shrink-0 items-center gap-3 rounded-lg px-3 py-2 text-left md:py-1.5 ${view === name ? '' : 'hover:bg-mocha'}`

  return (
    <div className="shell flex h-dvh flex-col md:flex-row">
      <nav className="flex gap-1 overflow-x-auto bg-coffee p-2 text-sm text-cream md:w-56 md:shrink-0 md:flex-col md:overflow-y-auto">
        <button className="flex shrink-0 items-center gap-2 px-2 py-2 text-left text-lg font-bold" onClick={() => setView('Chat')}><Logo />HireHatch</button>
        {groups.map(([group, names]) => (
          <div key={group} className="contents">
            <p className="hidden px-3 pt-2 text-xs font-bold text-latte md:block">{group}</p>
            {names.map((name) => (
              <button key={name} className={link(name)} aria-current={view === name ? 'page' : undefined} onClick={() => { setSkill(''); setView(name) }}>
                <Icon name={name} />{name}
              </button>
            ))}
          </div>
        ))}
        <button className="shrink-0 rounded-lg px-3 py-2 text-left md:mt-auto" onClick={() => supabase.auth.signOut().then(() => window.location.assign('/'))}>Log out</button>
      </nav>
      {/* Chat stays mounted so an open conversation is not lost when switching pages */}
      <div className={['Chat', 'History', 'Mock Interview'].includes(view) ? 'flex min-h-0 flex-1 flex-col md:flex-row' : 'hidden'}>
        <Chat session={session} view={view} onView={setView} onLearn={(s) => { setSkill(s); setView('My Learnings') }} />
      </div>
      {view === 'Profile' && <Profile session={session} />}
      {view === 'My Resumes' && <Resumes session={session} />}
      {['My Learnings', 'My Certificates', 'Badges'].includes(view) && <Learn key={view} session={session} view={view} skill={skill} />}
      {['Job Tracker', 'Calendar', 'Notifications', 'Progress Dashboard'].includes(view) && <Jobs key={view} session={session} view={view} />}
    </div>
  )
}
