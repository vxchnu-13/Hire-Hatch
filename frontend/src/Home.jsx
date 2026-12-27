import Icon from './Icon.jsx'

// The empty chat: four steps to climb, same idea as the landing page stairs.
const steps = [
  ['My Learnings', 'Learn', 'Close a skill gap', 'h-32 bg-tint'],
  ['Job Tracker', 'Apply', 'Track every application', 'h-40 bg-latte'],
  ['Mock Interview', 'Interview', 'Rehearse five questions', 'h-48 bg-mocha text-cream'],
  ['Communication Test', 'Speak', 'Test your spoken English', 'h-56 bg-coffee text-cream'],
]

export default function Home({ name, onView }) {
  const hour = new Date().getHours()
  const hello = hour < 12 ? 'Good morning' : hour < 17 ? 'Good afternoon' : 'Good evening'
  return (
    <div className="mx-auto flex min-h-full max-w-3xl flex-col justify-center gap-8 py-4 text-center">
      <div className="rise">
        <p className="text-sm font-bold text-mocha">{hello}{name && `, ${name}`}</p>
        <h2 className="font-serif text-3xl font-bold md:text-4xl">What is your next step?</h2>
        <p className="mt-2 text-sm">Drop a job post or ask me anything, or pick a step below.</p>
      </div>
      <div className="grid grid-cols-2 items-end gap-3 text-left md:grid-cols-4">
        {steps.map(([view, title, text, look], i) => (
          <button key={view} onClick={() => onView(view)} style={{ animationDelay: `${i * 0.1}s` }}
            className={`step rise flex flex-col justify-between gap-2 text-left rounded-t-2xl rounded-b-lg p-4 ${look}`}>
            <span className="flex items-center justify-between"><Icon name={view} size={24} /><span className="font-serif text-2xl opacity-60">{i + 1}</span></span>
            <span><b className="block text-lg">{title}</b><span className="text-xs">{text}</span></span>
          </button>
        ))}
      </div>
    </div>
  )
}
