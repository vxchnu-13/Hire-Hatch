// Is this chat message asking us to make a resume file? Questions about resumes stay normal chat.
export function wantsResume(text) {
  const t = text.trim().toLowerCase()
  if (t.length > 250 || !/\b(resume|cv)\b/.test(t)) return false
  if (/^(how|what|why|when|which|should|is|are|do|does)\b/.test(t) || /\b(tailor|review|improve|check|match)\b/.test(t)) return false
  return /\b(create|make|generate|build|prepare|download|give|draft|venum|pannu|panni|kudu|tha)\b/.test(t)
}
