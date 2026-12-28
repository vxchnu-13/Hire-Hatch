export const MATCH = '[[match]]'

export const RESUME = '[[resume]]'

export function plain(content) {
  if (content.startsWith(RESUME)) return `Your ${JSON.parse(content.slice(RESUME.length)).role} resume is saved in My Resumes.`
  if (!content.startsWith(MATCH)) return content
  const m = JSON.parse(content.slice(MATCH.length))
  return `Match score for ${m.role}: ${m.score}%\nYou have: ${m.matched.map((x) => `${x.skill} (resume: "${x.evidence}")`).join('; ') || 'none'}\nNot found in your resume: ${m.missing.join(', ') || 'none'}`
}

function bold(text) {
  return text.split(/\*\*(.+?)\*\*/g).map((part, i) => (i % 2 ? <b key={i}>{part}</b> : part))
}

export default function Body({ content, onInterview, onLearn, onTailor, onDownload, busy, learned = [] }) {
  const pill = 'rounded-full bg-tint px-4 py-1.5 text-xs font-bold disabled:opacity-60'
  if (content.startsWith(RESUME)) {
    const r = JSON.parse(content.slice(RESUME.length))
    return (
      <div className="whitespace-normal">
        <p>Your <b>{r.role} resume</b> is saved in My Resumes.</p>
        {r.left && (
          <div className="mt-2 text-xs">
            <p>Checked: every line is copied from your saved resume. Nothing new was written.</p>
            {r.left.length > 0 && (
              <details className="mt-1">
                <summary className="cursor-pointer font-bold">Lines left out for this job ({r.left.length})</summary>
                {r.left.map((x, i) => <p key={i} className="mt-1">{x}</p>)}
              </details>
            )}
          </div>
        )}
        <div className="mt-3 flex flex-wrap gap-2">
          <button className={pill} onClick={() => onDownload(r.id, 'pdf')}>Download PDF</button>
          <button className={pill} onClick={() => onDownload(r.id, 'docx')}>Download Word</button>
        </div>
      </div>
    )
  }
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
  const studied = (s) => learned.includes(s.toLowerCase())
  const completed = m.missing.filter(studied)
  return (
    <div className="whitespace-normal">
      <b>Match score: {m.score}%</b>
      <p className="mt-1">{m.role}</p>
      <p className="mt-2">You have: {m.matched.map((x) => x.skill).join(', ') || 'none yet'}</p>
      <p>Not found in your resume: {m.missing.join(', ') || 'nothing'}</p>
      {completed.length > 0 && <p className="mt-1 text-xs">Course completed: {completed.join(', ')}. The score changes only when your resume shows the skill, so add it once you can use it.</p>}
      {m.matched.length > 0 && (
        <details className="mt-2">
          <summary className="cursor-pointer font-bold">Resume evidence</summary>
          {m.matched.map((x) => (
            <p key={x.skill} className="mt-1">{x.skill}{x.how === 'similar' && ' (similar wording, please check)'}: “{x.evidence}”</p>
          ))}
        </details>
      )}
      {m.exact_only && <p className="mt-2 text-xs">Only exact words were compared, because the matching model did not load.</p>}
      {!m.jd && <p className="mt-2 text-xs">Run Match again to tailor a resume for this job.</p>}
      <div className="mt-3 flex flex-wrap gap-2">
        <button className={pill} disabled={busy || !m.jd} onClick={() => onTailor(m)}>Tailor my resume</button>
        <button className={pill} disabled={busy} onClick={() => onInterview(m)}>Mock interview</button>
        {m.missing.filter((s) => !studied(s)).map((s) => <button key={s} className={pill} onClick={() => onLearn(s)}>Learn {s}</button>)}
      </div>
    </div>
  )
}
