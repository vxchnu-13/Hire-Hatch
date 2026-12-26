import assert from 'node:assert/strict'
import { test } from 'node:test'
import { buildQuery, matchJobs, readUpdates, suggest } from './gmail.js'

const jobs = [{ id: 1, company: 'Zoho', role: 'Developer' }]

test('suggests a status, rejection first', () => {
  assert.equal(suggest('Interview invitation'), 'interview')
  assert.equal(suggest('Unfortunately, after your interview we chose other candidates'), 'rejected')
  assert.equal(suggest('We are pleased to offer you the role'), 'offer')
  assert.equal(suggest('Special offer: 50% off'), null)
  assert.equal(suggest('You have been shortlisted'), 'interview')
  assert.equal(suggest('An honest attempt is what gets you shortlisted'), null)
})

test('matches whole company names only', () => {
  assert.equal(matchJobs({ from: 'hr@zoho.com', subject: '', snippet: '' }, jobs).length, 1)
  assert.equal(matchJobs({ from: '', subject: 'Zohointerview', snippet: '' }, jobs).length, 0)
  assert.equal(buildQuery([{ company: 'A"} B' }]), 'newer_than:60d {"A   B"}')
})

test('reads mail and reports an expired session', async () => {
  const ok = async (url) => ({ ok: true, status: 200, json: async () => url.includes('?maxResults') ? { messages: [{ id: 'a' }] }
    : { snippet: 'Your interview is scheduled', payload: { headers: [{ name: 'Subject', value: 'Zoho hiring' }] } } })
  const [mail] = await readUpdates('t', jobs, ok)
  assert.equal(mail.status, 'interview')
  await assert.rejects(readUpdates('t', jobs, async () => ({ ok: false, status: 401 })), /expired/)
})
