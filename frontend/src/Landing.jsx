import './landing.css'
import Icon from './Icon.jsx'
import Logo from './Logo.jsx'

const STAR = 'M0 -42 L12 -13 L43 -11 L19 9 L27 40 L0 23 L-27 40 L-19 9 L-43 -11 L-12 -13 Z'
// drawn on a 1000 x 300 canvas; each stop's x and y lie on this line
const ROAD = 'M-10 290 C110 290 120 210 220 210 S370 270 480 255 S610 150 720 160 S850 120 880 50'
const stops = [
  ['Learn', 'My Learnings', 220, 210],
  ['Apply', 'Job Tracker', 480, 255],
  ['Interview', 'Mock Interview', 720, 160],
  ['Hired', 'Badges', 842, 122],
]
const at = (x, y) => ({ left: `${x / 10}%`, top: `${y / 3}%` })
const sparks = [[6, 18], [13, 40], [19, 12], [27, 52], [34, 22], [66, 14], [73, 45], [80, 24], [88, 55], [94, 16], [9, 60], [91, 36]]

export default function Landing() {
  return (
    <div className="front">
      {sparks.map(([x, y], i) => <i key={i} className="spark" aria-hidden="true" style={{ left: `${x}%`, top: `${y}%`, animationDelay: `${i * 0.3}s` }} />)}
      <header>
        <a className="logo brand" href="/"><Logo />HireHatch</a>
        <nav>
          <a href="/login">Sign in</a>
          <a className="pill solid" href="/signup">Sign up</a>
        </nav>
      </header>

      <main className="words">
        <h1>Every skill gap is just <span>one more step.</span></h1>
        <p>Learn, apply, practise the interview and get hired.</p>
        <a className="pill solid cta" href="/signup">Find my next step →</a>
      </main>

      <div className="journey">
        <svg viewBox="0 0 1000 300" preserveAspectRatio="none" aria-hidden="true">
          <path className="road" d={ROAD} />
          <path className="lane" d={ROAD} />
        </svg>
        <svg className="goal" style={at(880, 45)} viewBox="-50 -50 100 100" aria-hidden="true"><path d={STAR} /></svg>
        <ol>
          {stops.map(([title, icon, x, y], i) => (
            <li key={title} style={{ ...at(x, y), animationDelay: `${0.3 + i * 0.15}s` }}><Icon name={icon} size={18} />{title}</li>
          ))}
        </ol>
      </div>
    </div>
  )
}
