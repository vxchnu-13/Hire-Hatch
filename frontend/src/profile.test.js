import assert from 'node:assert/strict'
import { test } from 'node:test'
import { clean, merge, missing } from './profile.js'

test('clean trims, drops empty rows and unknown keys', () => {
  const d = clean({ phone: ' 1 ', hack: 'x', education: [{ degree: ' BE ' }, { degree: '  ' }], projects: 'bad' })
  assert.equal(d.phone, '1')
  assert.equal(d.hack, undefined)
  assert.deepEqual(d.education, [{ degree: 'BE', school: '', years: '', score: '' }])
  assert.deepEqual(d.projects, [])
})

test('missing lists the required fields', () => {
  assert.equal(missing('', {}).names.length, missing('', {}).total)
  const full = { phone: '1', email: 'a@b.c', city: 'x', role: 'y', skills: 'Python', education: [{ degree: 'BE' }] }
  assert.deepEqual(missing('A', full).names, [])
})

test('merge keeps typed values and fills empty ones', () => {
  const d = merge({ phone: '1', education: [{ degree: 'BE' }] }, { phone: '2', city: 'x', education: [{ degree: 'ME' }], projects: [{ name: 'P' }] })
  assert.deepEqual([d.phone, d.city, d.education[0].degree, d.projects[0].name], ['1', 'x', 'BE', 'P'])
})
