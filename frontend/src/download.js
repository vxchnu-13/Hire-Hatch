import { API } from './config.js'
import { supabase } from './supabase.js'

export async function download(id, format, token) {
  const { data, error } = await supabase.from('resumes').select('role, content').eq('id', id).single()
  if (error) throw new Error('That resume no longer exists.')
  const res = await fetch(`${API}/api/resume/export`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({ content: data.content, format }),
  })
  if (!res.ok) throw new Error('Download failed. Is the backend running?')
  const a = document.createElement('a')
  a.href = URL.createObjectURL(await res.blob())
  a.download = `${data.role.replace(/[^\p{L}\p{N} _-]/gu, '') || 'resume'} resume.${format}`
  a.click()
  URL.revokeObjectURL(a.href)
}
