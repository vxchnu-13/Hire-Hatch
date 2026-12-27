import Logo from './Logo.jsx'
import './landing.css'

const resumes = [
  { id: 'data', title: 'Data Analyst resume', lines: [80, 76, 72, 70, 66] },
  { id: 'ml', title: 'ML Intern resume', lines: [88, 66, 80, 0, 66] },
  { id: 'ai', title: 'AI Intern resume', lines: [88, 68, 83, 54, 73] },
]

const steps = [
  ['Learn', 'Turn gaps into skills'],
  ['Apply', 'Go in role-ready'],
  ['Interview', 'Rehearse before the day'],
  ['Hired', 'Reach the top step'],
]

export default function Landing() {
  return (
    <div className="landing">
      <div className="stage">
        <header>
          <a className="logo brand" href="/"><Logo />HireHatch</a>
          <nav>
            <a href="/login">Already have an account? Sign in</a>
            <a className="pill signup" href="/signup">Sign up</a>
          </nav>
        </header>

        <main>
          <div className="hero">
            <h1>Every skill gap{' '}<br />is just one more{' '}<br />step.</h1>
            <p>“Climb one skill at a time.”</p>
            <a className="pill cta" href="/signup">Find my next step</a>
          </div>

          <div className="cards" aria-hidden="true">
            {resumes.map((r) => (
              <div key={r.id} className={`card ${r.id}`}>
                <b>{r.title}</b>
                {r.lines.map((w, i) => <i key={i} style={{ width: `${w}%`, opacity: w ? 1 : 0 }} />)}
              </div>
            ))}
            <div className="badge">Interview on Friday</div>
          </div>
        </main>

        <ol className="stairs">
          {steps.map(([title, text]) => (
            <li key={title}><b>{title}</b><span>{text}</span></li>
          ))}
        </ol>
      </div>
    </div>
  )
}
