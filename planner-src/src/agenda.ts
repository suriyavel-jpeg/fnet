import type { Data, Task, Topic } from './model'
import { fmt, span, duration } from './dates'

export type Range = 'Day' | 'Week' | 'Month'
export type Item = { title: string; color: string; meta?: string; task?: Task; topic?: Topic }

export function dayItems(data: Data, date: string, label = ''): Item[] {
  const tasks = data.tasks.filter((t) => !label || t.list === label)
  const item = (t: Task, minutes: number): Item => ({
    title: t.title,
    color: t.color,
    task: t,
    meta: [minutes ? duration(minutes) : '', t.list, ...details(data, t).map((x) => x.text)]
      .filter(Boolean)
      .join(' · '),
  })
  const own = tasks.filter((t) => t.date === date)
  return [
    ...(data.prefs.exam === date ? [{ title: 'F=ma exam', color: '#bc2229' }] : []),
    ...deadlines(data)
      .filter((x) => x.group.deadline === date)
      .map(({ group }) => ({ title: 'Due · ' + group.name, color: '#78468f', topic: group })),
    ...tasks
      .filter((t) => t.due === date)
      .map((t) => ({ title: 'Due · ' + t.title, color: '#72409a' })),
    ...tasks.flatMap((t) => t.blocks.filter((b) => b.date === date).map((b) => item(t, b.minutes))),
    ...own.filter((t) => !t.done).map((t) => item(t, t.minutes)),
    ...own.filter((t) => t.done).map((t) => item(t, t.minutes)),
  ]
}
export function rangeDates(date: string, range: Range, sunday: boolean) {
  if (range === 'Day') return [date]
  if (range === 'Week') return span(date, sunday)
  const month = date.slice(0, 7),
    days = span(month + '-01', sunday, 42)
  while (!days.slice(-7).some((d) => d.startsWith(month))) days.splice(-7)
  return days
}
export function deadlines(d: Data) {
  return d.topics
    .filter((g) => g.deadline)
    .map((group) => ({ group, sub: group }))
    .sort((a, b) => a.group.deadline.localeCompare(b.group.deadline))
}
const linkedName = (d: Data, t: Task) => {
  const g = d.topics.find((x) => x.id === t.topic)
  return [g?.name, g?.subs.find((x) => x.id === t.sub)?.name].filter(Boolean).join(' · ')
}
// Older plans can hold values that the editor no longer creates. They stay visible until cleared.
export function details(d: Data, t: Task): { text: string; clear: Partial<Task> }[] {
  const target = [t.min, t.stretch].filter((x) => x != null).join('–')
  return [
    { text: t.due && 'Due ' + fmt(t.due), clear: { due: '' } },
    { text: linkedName(d, t), clear: { topic: '', sub: '' } },
    {
      text:
        t.type === 'exam'
          ? [t.year, t.paper, t.questions + ' questions'].filter(Boolean).join(' ')
          : '',
      clear: { type: 'custom' as const, year: '', paper: '' },
    },
    {
      text:
        target &&
        target + (t.type === 'retry' ? ' reattempt' : ' problem') + (target === '1' ? '' : 's'),
      clear: { min: null, stretch: null },
    },
    { text: t.actual != null ? t.actual + ' done' : '', clear: { actual: null } },
    { text: t.tutor && 'Tutor ' + t.tutor, clear: { tutor: '' } },
  ].filter((x) => x.text)
}
