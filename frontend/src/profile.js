// Shape of the structured profile (profiles.details) and pure helpers.
export const basics = [
  ['phone', 'Phone', 'tel', true], ['email', 'Email on resume', 'email', true],
  ['city', 'City', 'text', true], ['role', 'Target role', 'text', true],
  ['linkedin', 'LinkedIn link', 'url', false], ['github', 'GitHub link', 'url', false],
  ['portfolio', 'Portfolio link', 'url', false], ['languages', 'Languages you speak', 'text', false],
]

// [key, title, button, required, fields]; a field with type 'area' is a multi-line box
export const lists = [
  ['education', 'Education', 'Add education', true, [['degree', 'Degree and branch'], ['school', 'College or school'], ['years', 'Years, e.g. 2023 - 2027'], ['score', 'CGPA or %']]],
  ['projects', 'Projects', 'Add project', false, [['name', 'Project name'], ['tools', 'Tools used'], ['link', 'Link'], ['points', 'What you built (one point per line)', 'area']]],
  ['experience', 'Experience and internships', 'Add experience', false, [['title', 'Job title'], ['company', 'Company'], ['years', 'Duration'], ['points', 'What you did (one point per line)', 'area']]],
  ['certifications', 'Certifications', 'Add certification', false, [['name', 'Certificate name'], ['issuer', 'Issued by'], ['year', 'Year']]],
]

const text = (v) => (typeof v === 'string' ? v.trim() : '')

// keep only known fields, trimmed; drop empty rows
export function clean(d = {}) {
  const out = {}
  for (const [key] of basics) out[key] = text(d[key])
  out.summary = text(d.summary)
  out.skills = text(d.skills)
  for (const [key, , , , fields] of lists) {
    out[key] = (Array.isArray(d[key]) ? d[key] : [])
      .map((row) => Object.fromEntries(fields.map(([f]) => [f, text(row?.[f])])))
      .filter((row) => Object.values(row).some(Boolean))
  }
  return out
}

export function missing(name, details) {
  const d = clean(details)
  const need = [['Full name', text(name)]]
  for (const [key, label, , required] of basics) if (required) need.push([label, d[key]])
  need.push(['Skills', d.skills])
  for (const [key, title, , required] of lists) if (required) need.push([title, d[key].length ? 'yes' : ''])
  return { total: need.length, names: need.filter(([, v]) => !v).map(([label]) => label) }
}

// Fill only what is still empty; what the user typed always wins.
export function merge(current, found) {
  const now = clean(current), next = clean(found)
  return Object.fromEntries(Object.entries(now).map(([key, value]) => [key, value.length ? value : next[key]]))
}
