import { test } from 'node:test'
import assert from 'node:assert/strict'
import { initial, stats, average, copies, migrate, fresh } from '../src/model'
import { iso, month, add, diff, span } from '../src/dates'
test('calendar boundaries and leap years', () => {
  assert.equal(month('2026-12-31', 1), '2027-01-31')
  assert.equal(month('2024-01-31', 1), '2024-02-29')
  assert.equal(add('2026-12-31', 1), '2027-01-01')
  assert.equal(diff('2026-12-23', '2027-02-09'), 48)
  assert.equal(diff('2026-03-07', '2026-03-09'), 2)
  assert.equal(span('2027-01-01', true)[0], '2026-12-27')
  assert.equal(span('2027-01-01', false)[0], '2026-12-28')
})
test('zero counts, untouched values excluded', () => {
  const list = initial().topics[0].subs
  list[0].mastery = 0
  list[1].mastery = 7

  assert.deepEqual(average(list), { score: '3.5', rated: 2 })
})
test('template links remap and targets are independent', () => {
  const d = initial(),
    mock = copies(d.templates[3].tasks, iso())
  assert.equal(mock[1].parent, mock[0].id)
  assert.notEqual(mock[0].id, d.templates[3].tasks[0].id)
  d.tasks = copies(d.templates[0].tasks, iso())
  const v = stats(d, iso())
  assert.equal(v.min, 15)
  assert.equal(v.stretch, 20)
  assert.equal(v.retry, 5)
  d.tasks[2].min = 11
  assert.equal(d.templates[0].tasks[2].min, 15)
})
test('valid current & prior version, error on incompatible formats', () => {
  const d = initial()
  d.tasks = [fresh(d.prefs, iso(), 'session', { time: '13:00', reflection: 'Test' })]
  assert.deepEqual(migrate(JSON.parse(JSON.stringify(d))), d)
  assert.equal(migrate({ ...d, version: 0 }).tasks[0].notes, 'Test')
  assert.throws(() => migrate({ ...d, version: 8 }))
  assert.throws(() => migrate({ ...d, days: { '2027-02-31': {} } }))
  assert.throws(() => migrate({ ...d, tasks: [...d.tasks, ...d.tasks] }))
  d.prefs.links.push({ id: 'legacy', name: 'legacy', url: 'javascript:alert(1)' })
  assert.throws(() => migrate(d))
})
import { performancePlan, visibleTasks } from '../src/performance'
test('latest result per question, including skips, ignoring voided and unknown questions', () => {
  const index = ['a', 'b', 'c', 'void'].map((id) => ({
    id,
    t: 'rot',
    void: id === 'void',
    c: 'Momentum',
  }))
  const attempts = [
    { q: 'a', at: 5, ok: true },
    { q: 'a', at: 2, ok: false },
    { q: 'b', at: 4, ok: false, skip: true },
    { q: 'c', at: 4, ok: false },
    { q: 'void', at: 2, ok: false },
    { q: 'unknown', at: 3, ok: false },
  ]
  const [r] = performancePlan(index, attempts)
  assert.equal(r.n, 3)
  assert.deepEqual(r.unresolved, ['b', 'c'])
  assert.deepEqual(
    performancePlan(index, [...attempts, { q: 'b', at: 6, ok: true }])[0].unresolved,
    ['c'],
  )
  assert.deepEqual(performancePlan(index, []), [])
})
test('mixed plan can switch repeatedly and survive a backup round trip', () => {
  const d = initial()
  const a = fresh(d.prefs, iso(), 'custom', { title: 'My task', notes: 'Notes', done: true })
  const b = fresh(d.prefs, iso(), 'retry', { syncKey: 'rot-a-5' })
  const c = fresh(d.prefs, '', 'custom', { title: 'Unscheduled' })
  d.tasks = [a, b, c]
  const before = structuredClone(d)
  for (const sync of [false, true, false, true, false])
    assert.deepEqual(visibleTasks(d.tasks, sync), sync ? [a, b, c] : [a, c])
  assert.deepEqual(migrate(JSON.parse(JSON.stringify(d))), before)
})
test('v1 migration preserves differing scores, zero and old references', () => {
  const d = initial()
  Object.assign(d.topics[0].subs[0], { ability: 0, confidence: 6, resource: 'Chapter 2' })
  const s = migrate({ ...d, version: 1 }).topics[0].subs[0]
  assert.equal(s.mastery, 0)
  assert.match(s.notes, /Chapter 2/)
  assert.match(s.notes, /6\/10/)
})
