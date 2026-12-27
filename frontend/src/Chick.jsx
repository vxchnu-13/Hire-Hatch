// Login mascot: watches the email, hides its eyes for the password, hatches when the form is complete.
export default function Chick({ look, hiding, progress }) {
  const hatched = progress >= 1
  const x = Math.min(look, 30) / 30 * 10 - 5
  return (
    <svg viewBox="0 0 220 240" className={`chick ${hatched ? 'hatched' : ''} ${hiding ? 'hiding' : ''}`} aria-hidden="true">
      <ellipse cx="110" cy="225" rx="72" ry="10" fill="#00000040" />
      <g className="chick-body">
        <path d="M108 44 q-8 -22 6 -28 q-2 14 8 16 q8 -10 14 -4 q-14 4 -16 18z" fill="#F4C04E" />
        <circle cx="110" cy="104" r="62" fill="#FFD666" />
        <g className="chick-eyes">
          <circle cx="88" cy="94" r="11" fill="#fff" />
          <circle cx="132" cy="94" r="11" fill="#fff" />
          <g style={{ translate: `${x}px ${look ? 3 : 0}px` }} className="pupils">
            <circle cx="88" cy="94" r="6" fill="#2f1e13" />
            <circle cx="132" cy="94" r="6" fill="#2f1e13" />
          </g>
        </g>
        <path d="M100 110 L120 110 L110 124z" fill="#E8862E" />
        <circle cx="70" cy="114" r="8" fill="#F29B6B" opacity="0.6" />
        <circle cx="150" cy="114" r="8" fill="#F29B6B" opacity="0.6" />
        <ellipse className="wing left" cx="56" cy="142" rx="19" ry="30" fill="#F4C04E" />
        <ellipse className="wing right" cx="164" cy="142" rx="19" ry="30" fill="#F4C04E" />
      </g>
      <path d="M38 138 L56 156 L74 136 L92 158 L110 136 L128 158 L146 136 L164 156 L182 138 C186 196 154 226 110 226 C66 226 34 196 38 138z" fill="#FCECCF" />
      {progress > 0.3 && <path className="crack" d="M74 136 l8 34 -14 16" />}
      {progress > 0.6 && <path className="crack" d="M146 136 l-6 30 16 20 -8 14" />}
      <path className="cap" d="M62 62 C68 26 88 10 110 10 C132 10 152 26 158 62 L142 52 L126 68 L110 52 L94 68 L78 52z" fill="#FCECCF" />
    </svg>
  )
}
