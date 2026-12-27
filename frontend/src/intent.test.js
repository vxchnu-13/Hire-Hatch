import assert from 'node:assert/strict'
import { test } from 'node:test'
import { wantsResume } from './intent.js'

test('spots requests to create a resume', () => {
  for (const t of ['create an ATS-friendly resume from this profile, with PDF and Word download.', 'Can you make my CV', 'en profile vechu resume pannu', 'resume ready panni kudu'])
    assert.ok(wantsResume(t), t)
})

test('leaves questions and other requests to chat', () => {
  for (const t of ['how do I make a good resume?', 'review my resume', 'tailor my resume for this job', 'make a study plan', 'what should my resume include'])
    assert.ok(!wantsResume(t), t)
})
