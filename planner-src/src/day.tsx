import { ChevronLeft, ChevronRight, Plus } from 'lucide-react'
import { fresh } from './model'
import { month, fmt, full, span } from './dates'
import { useStore } from './store'
import { useNav, Icon } from './ui'
import { deadlines } from './agenda'
export type DateProps = { date: string; pick: (v: string) => void }
export function AddButtons({ date }: { date: string }) {
  const { data } = useStore(),
    { open } = useNav()
  return (
    <div className="row wrap">
      <button
        className="primary"
        onClick={() => open({ kind: 'task', task: fresh(data.prefs, date) })}
      >
        <Plus />
        Create
      </button>
    </div>
  )
}
export function Mini({ date, pick }: DateProps) {
  const { data } = useStore(),
    { today } = useNav()
  const start = date.slice(0, 8) + '01',
    dates = span(start, data.prefs.sunday, 42)
  const marked = new Set([
    ...data.tasks.flatMap((t) => [t.date, t.due, ...t.blocks.map((b) => b.date)]),
    ...deadlines(data).map((x) => x.sub.deadline),
    data.prefs.exam,
  ])
  return (
    <section className="mini">
      <div className="row">
        <strong className="grow">{fmt(date, { month: 'long', year: 'numeric' })}</strong>
        <Icon label="Previous month" onClick={() => pick(month(date, -1))}>
          <ChevronLeft />
        </Icon>
        <Icon label="Next month" onClick={() => pick(month(date, 1))}>
          <ChevronRight />
        </Icon>
      </div>
      <div className="minigrid">
        {dates.slice(0, 7).map((d) => (
          <small key={'w' + d}>{fmt(d, { weekday: 'narrow' })}</small>
        ))}
        {dates.slice(0, dates[35] >= month(start, 1) ? 35 : 42).map((d) => (
          <button
            key={d}
            className={
              'bare ' +
              (d === today ? 'now ' : '') +
              (d.slice(0, 7) !== date.slice(0, 7) ? 'outside ' : '') +
              (marked.has(d) ? 'marked' : '')
            }
            aria-label={full(d)}
            aria-pressed={d === date}
            onClick={() => pick(d)}
          >
            {+d.slice(-2)}
          </button>
        ))}
      </div>
    </section>
  )
}
