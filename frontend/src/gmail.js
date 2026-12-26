// Pure helpers for Gmail updates. Mail stays in the browser: nothing goes to our server or the AI.
const RULES = [
  ['rejected', /unfortunately|regret to inform|not (be )?(moving|proceeding) forward|not (been )?(selected|shortlisted)|other candidates/i],
  ['offer', /offer letter|(pleased|happy|delighted|excited) to (offer you|extend (you )?an offer)|job offer/i],
  ['interview', /interview (is |has been )?(invite|invitation|scheduled|round|call|slot)|(invit\w+|schedul\w+)[^.]{0,40}interview|you (are|have been|were|'ve been) shortlisted|schedule a (call|discussion)/i],
]

export const suggest = (text) => RULES.find(([, rule]) => rule.test(text))?.[0] ?? null

const escape = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
const clean = (s) => s.replace(/["{}()]/g, ' ').trim()

export function buildQuery(jobs) {
  const names = [...new Set(jobs.map((j) => clean(j.company)).filter(Boolean))]
  return names.length ? `newer_than:60d {${names.map((n) => `"${n}"`).join(' ')}}` : ''
}

export function matchJobs(mail, jobs) {
  const text = `${mail.from} ${mail.subject} ${mail.snippet}`
  return jobs.filter((j) => clean(j.company) && new RegExp(`(?<![\\p{L}\\p{N}])${escape(clean(j.company))}(?![\\p{L}\\p{N}])`, 'iu').test(text))
}

const ENTITIES = { '&amp;': '&', '&lt;': '<', '&gt;': '>', '&quot;': '"', '&#39;': "'" }

export async function readUpdates(token, jobs, request = fetch) {
  const q = buildQuery(jobs)
  if (!q) return []
  const get = async (path) => {
    const res = await request(`https://gmail.googleapis.com/gmail/v1/users/me/${path}`, { headers: { Authorization: `Bearer ${token}` } })
    if (res.status === 401) throw new Error('Gmail session expired. Connect again.')
    if (res.status === 403) throw new Error('Gmail refused. Check that the Gmail API is enabled and you allowed read access.')
    if (!res.ok) throw new Error(`Gmail request failed (status ${res.status}).`)
    return res.json()
  }
  const { messages = [] } = await get(`messages?maxResults=20&q=${encodeURIComponent(q)}`)
  const mails = await Promise.all(messages.map(async ({ id }) => {
    const m = await get(`messages/${id}?format=metadata&metadataHeaders=From&metadataHeaders=Subject&metadataHeaders=Date`)
    const header = (name) => m.payload?.headers?.find((h) => h.name.toLowerCase() === name)?.value ?? ''
    const snippet = (m.snippet ?? '').replace(/&(amp|lt|gt|quot|#39);/g, (e) => ENTITIES[e])
    return { id, from: header('from'), subject: header('subject'), date: header('date'), snippet }
  }))
  return mails.flatMap((mail) => {
    const matched = matchJobs(mail, jobs)
    return matched.length ? [{ ...mail, jobs: matched, status: suggest(`${mail.subject} ${mail.snippet}`) }] : []
  })
}
