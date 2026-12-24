export const MATCH = '[[match]]'

export function plain(content) {
  if (!content.startsWith(MATCH)) return content
  const m = JSON.parse(content.slice(MATCH.length))
  return `Match score for ${m.role}: ${m.score}%\nYou have: ${m.matched.map((x) => `${x.skill} (resume: "${x.evidence}")`).join('; ') || 'none'}\nNot found in your resume: ${m.missing.join(', ') || 'none'}`
}

function bold(text) {
  return text.split(/\*\*(.+?)\*\*/g).map((part, i) => (i % 2 ? <b key={i}>{part}</b> : part))
}

export default function Body({ content }) {
  if (!content.startsWith(MATCH)) {
    const [text, file] = content.split('\n\n[Attached: ')
    return (
      <>
        {bold(text)}
        {file && <div className="mt-1 text-xs opacity-80">📎 {file.split(']')[0]}</div>}
      </>
    )
  }
  const m = JSON.parse(content.slice(MATCH.length))
  const chip = 'rounded-full bg-tint px-4 py-1.5 text-xs font-bold opacity-60'
  return (
    <div className="whitespace-normal">
      <b>Match score: {m.score}%</b>
      <p className="mt-1">{m.role}</p>
      <p className="mt-2">You have: {m.matched.map((x) => x.skill).join(', ') || 'none yet'}</p>
      <p>Not found in your resume: {m.missing.join(', ') || 'nothing'}</p>
      {m.matched.length > 0 && (
        <details className="mt-2">
          <summary className="cursor-pointer font-bold">Resume evidence</summary>
          {m.matched.map((x) => (
            <p key={x.skill} className="mt-1">{x.skill}{x.how === 'similar' && ' (similar wording, please check)'}: “{x.evidence}”</p>
          ))}
        </details>
      )}
      {m.exact_only && <p className="mt-2 text-xs">Only exact words were compared, because the matching model did not load.</p>}
      <div className="mt-3 flex flex-wrap gap-2">
        <button className={chip} disabled>Tailor my resume (step 7)</button>
        {m.missing.slice(0, 2).map((s) => <button key={s} className={chip} disabled>Learn {s} (step 8)</button>)}
      </div>
    </div>
  )
}
