import './auth.css'
import './landing.css'
import AuthArt from './AuthArt.jsx'
import Icon from './Icon.jsx'
import Logo from './Logo.jsx'

const steps = [
  ['Learn', 'Turn gaps into skills', 'My Learnings'],
  ['Apply', 'Go in role-ready', 'Job Tracker'],
  ['Interview', 'Rehearse before the day', 'Mock Interview'],
  ['Hired', 'Reach the top step', 'Badges'],
]

export default function Landing() {
  return (
    <div className="auth landing">
      <div className="frame">
        <main className="intro">
          <header>
            <a className="logo brand" href="/"><Logo />HireHatch</a>
            <nav>
              <a href="/login">Sign in</a>
              <a className="pill solid" href="/signup">Sign up</a>
            </nav>
          </header>

          <div className="hero">
            <h1>Every skill gap <br />is just <span>one more step.</span></h1>
            <p>“Climb one skill at a time.”</p>
            <a className="pill solid cta" href="/signup">Find my next step</a>
          </div>

          <ol className="stairs">
            {steps.map(([title, text, icon]) => (
              <li key={title}><Icon name={icon} size={22} /><b>{title}</b><span>{text}</span></li>
            ))}
          </ol>
        </main>

        <div className="art-side">
          <AuthArt />
          <p className="note one" aria-hidden="true"><Icon name="Calendar" />Interview on Friday</p>
          <p className="note two" aria-hidden="true"><Icon name="My Resumes" />AI Intern resume ready</p>
        </div>
      </div>
    </div>
  )
}
