import { test } from 'node:test'
import assert from 'node:assert/strict'
import { initial, average, migrate, fresh } from '../src/model'
import { dayItems, rangeDates } from '../src/agenda'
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
test('v1 migration preserves differing scores, zero and old references', () => {
  const d = initial()
  Object.assign(d.topics[0].subs[0], { ability: 0, confidence: 6, resource: 'Chapter 2' })
  const s = migrate({ ...d, version: 1 }).topics[0].subs[0]
  assert.equal(s.mastery, 0)
  assert.match(s.notes, /Chapter 2/)
  assert.match(s.notes, /6\/10/)
})
test('decimal topic scores and deadlines persist with notes', () => {
  const d = initial(),
    g = d.topics[4]
  Object.assign(g, { mastery: 8.25, deadline: '2027-01-09', notes: 'Test' })
  g.subs[0].mastery = 0.25
  assert.deepEqual(migrate(d), d)
  for (const score of [-1, 10.01, 'e'])
    assert.throws(() => migrate({ ...d, topics: [{ ...g, mastery: score }] }))
})
test('old topic names update while custom names stay', () => {
  const d = initial()
  d.topics[4].name = 'Rotation'
  d.topics[0].name = 'My topic'
  const v = migrate({ ...d, version: 2 })
  assert.equal(v.topics[4].name, 'Rotational dynamics')
  assert.equal(v.topics[0].name, 'My topic')
})
test('PDF ranges cover whole weeks and keep every entry', () => {
  assert.equal(rangeDates('2027-02-10', 'Month', false).length, 28)
  assert.equal(rangeDates('2026-08-31', 'Month', false).length, 42)
  assert.equal(rangeDates('2026-12-24', 'Week', true)[0], '2026-12-20')
  const d = initial(),
    title = 'Long title '.repeat(40)
  d.tasks = Array.from({ length: 12 }, (_, i) =>
    fresh(d.prefs, '2027-02-09', 'custom', { title, done: i > 9, list: i ? '' : 'School' }),
  )
  d.tasks.push(
    fresh(d.prefs, '', 'exam', {
      title: 'Old exam',
      due: '2027-02-09',
      blocks: [{ id: 'b', date: '2027-02-09', time: '09:00', minutes: 45 }],
    }),
  )
  d.topics[0].deadline = '2027-02-09'
  const items = dayItems(d, '2027-02-09')
  assert.equal(items.length, 16)
  assert.equal(items.filter((x) => x.title === title).length, 12)
  assert.equal(items.at(-1)!.task!.done, true)
  assert.match(items[3].meta!, /45 min · Due Feb 9 · 25 questions/)
  assert.equal(dayItems(d, '2027-02-09', 'School').filter((x) => x.task).length, 1)
})
