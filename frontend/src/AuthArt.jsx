// Our own glossy shapes: the climb (steps to a star) with the tools of a job hunt floating around.
const tones = {
  cream: ['#FFFDF8', '#FCECCF', '#D9B98A'],
  latte: ['#F3DFC2', '#CAA882', '#8F6C48'],
  coffee: ['#A87C5B', '#6E4D36', '#2F1E13'],
  honey: ['#FFE7A8', '#F2B84B', '#B87418'],
}
const fill = (t) => `url(#g-${t})`

function Float({ x, y, delay = 0, children }) {
  return (
    <g transform={`translate(${x} ${y})`}>
      <g className="float" style={{ animationDelay: `${delay}s` }}>{children}</g>
    </g>
  )
}

const Ball = ({ r, tone }) => (
  <>
    <circle r={r} fill={fill(tone)} />
    <ellipse cx={-r * 0.35} cy={-r * 0.45} rx={r * 0.3} ry={r * 0.18} fill="#fff" opacity="0.75" transform={`rotate(-30 ${-r * 0.35} ${-r * 0.45})`} />
  </>
)

const Bubble = ({ r }) => (
  <>
    <circle r={r} fill="url(#g-glass)" stroke="#fff" strokeWidth="1.5" />
    <path d={`M${-r * 0.65} ${-r * 0.15} A${r * 0.68} ${r * 0.68} 0 0 1 ${-r * 0.1} ${-r * 0.66}`} fill="none" stroke="#fff" strokeWidth="3" strokeLinecap="round" />
  </>
)

export default function AuthArt() {
  return (
    <svg className="art" viewBox="0 0 440 560" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
      <defs>
        {Object.entries(tones).map(([name, [light, mid, dark]]) => (
          <radialGradient key={name} id={`g-${name}`} cx="0.35" cy="0.28" r="0.85">
            <stop offset="0" stopColor={light} /><stop offset="0.55" stopColor={mid} /><stop offset="1" stopColor={dark} />
          </radialGradient>
        ))}
        <radialGradient id="g-glass" cx="0.5" cy="0.5" r="0.5">
          <stop offset="0.55" stopColor="#fff" stopOpacity="0.05" /><stop offset="1" stopColor="#fff" stopOpacity="0.75" />
        </radialGradient>
      </defs>

      <ellipse cx="220" cy="486" rx="165" ry="20" fill="#442D1D" opacity="0.14" />
      {/* the climb */}
      {[[70, 420, 62, 'cream'], [146, 374, 108, 'latte'], [222, 328, 154, 'honey'], [298, 282, 200, 'coffee']].map(([x, y, h, tone], i) => (
        <g key={tone} className="grow" style={{ animationDelay: `${i * 0.15}s` }}>
          <rect x={x} y={y} width="70" height={h} rx="24" fill={fill(tone)} />
          <rect x={x + 12} y={y + 12} width="12" height={h - 36} rx="6" fill="#fff" opacity="0.35" />
        </g>
      ))}

      {/* star at the top */}
      <Float x={333} y={226}><path d="M0 -42 L12 -13 L43 -11 L19 9 L27 40 L0 23 L-27 40 L-19 9 L-43 -11 L-12 -13 Z" fill={fill('honey')} stroke={fill('honey')} strokeWidth="10" strokeLinejoin="round" /></Float>

      {/* briefcase */}
      <Float x={132} y={232} delay={-1.5}>
        <g transform="rotate(-10)">
          <path d="M-24 -36 v-10 a12 12 0 0 1 12 -12 h24 a12 12 0 0 1 12 12 v10" fill="none" stroke={fill('coffee')} strokeWidth="11" />
          <rect x="-62" y="-40" width="124" height="86" rx="22" fill={fill('coffee')} />
          <rect x="-62" y="-6" width="124" height="10" fill="#FCECCF" opacity="0.5" />
          <rect x="-13" y="-14" width="26" height="26" rx="8" fill={fill('honey')} />
          <ellipse cx="-36" cy="-27" rx="18" ry="6" fill="#fff" opacity="0.35" />
        </g>
      </Float>

      {/* certificate */}
      <Float x={300} y={96} delay={-3}>
        <g transform="rotate(11)">
          <rect x="-56" y="-42" width="112" height="84" rx="14" fill={fill('cream')} />
          <rect x="-36" y="-22" width="72" height="8" rx="4" fill="#6E4D36" />
          <rect x="-36" y="-5" width="50" height="6" rx="3" fill="#CAA882" />
          <rect x="-36" y="9" width="38" height="6" rx="3" fill="#CAA882" />
          <g transform="translate(34 22)"><path d="M-9 8 L-12 34 L0 26 L12 34 L9 8Z" fill="#6E4D36" /><Ball r={15} tone="honey" /></g>
        </g>
      </Float>

      {/* microphone */}
      <Float x={82} y={100} delay={-2.2}>
        <g transform="rotate(-24)">
          <rect x="-9" y="26" width="18" height="52" rx="9" fill={fill('coffee')} />
          <rect x="-28" y="-44" width="56" height="84" rx="28" fill={fill('latte')} />
          <path d="M-14 -14 h28 M-14 0 h28 M-14 14 h28" stroke="#6E4D36" strokeWidth="4" strokeLinecap="round" opacity="0.6" />
          <ellipse cx="-11" cy="-27" rx="9" ry="6" fill="#fff" opacity="0.7" />
        </g>
      </Float>

      <Float x={196} y={120} delay={-4}><Ball r={24} tone="honey" /></Float>
      <Float x={392} y={168} delay={-1}><Ball r={17} tone="latte" /></Float>
      <Float x={52} y={316} delay={-3.4}><Ball r={30} tone="cream" /></Float>
      <Float x={222} y={42} delay={-0.6}><Bubble r={26} /></Float>
      <Float x={36} y={198} delay={-2.8}><Bubble r={44} /></Float>
      <Float x={404} y={300} delay={-5}><Bubble r={34} /></Float>
    </svg>
  )
}
