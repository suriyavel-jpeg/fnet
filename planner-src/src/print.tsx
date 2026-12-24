import { useEffect, useState } from 'react'
import { createPortal } from 'react-dom'
import { FileDown } from 'lucide-react'
import type { View } from './model'
import { dayItems, rangeDates, type Item, type Range } from './agenda'
import { fmt, full } from './dates'
import { useStore } from './store'
import { Sheet, DateField, Field } from './ui'
import { TopicNotes } from './topics'
import { NoteView } from './notes'

function heading(date: string, range: Range, dates: string[]) {
  if (range === 'Day') return full(date)
  if (range === 'Month') return fmt(date, { month: 'long', year: 'numeric' })
  return fmt(dates[0]) + ' – ' + fmt(dates[6], { month: 'short', day: 'numeric', year: 'numeric' })
}
function Entry({ item: { title, color, meta, task } }: { item: Item }) {
  return (
    <div className={'p-item' + (task?.done ? ' p-done' : '')} style={{ borderColor: color }}>
      {task && !task.event && <i className="p-box">{task.done ? '✓' : ''}</i>}
      <b>{title}</b>
      {task?.done && task.event && ' ✓'}
      {meta && <small>{meta}</small>}
    </div>
  )
}
const hasMore = ({ task, topic }: Item) =>
  !!(
    task?.notes ||
    task?.steps.length ||
    (topic &&
      (topic.notes ||
        topic.priority !== 'Unset' ||
        topic.status !== 'Not started' ||
        topic.subs.some((s) => s.notes)))
  )
function More({ item: { task, topic } }: { item: Item }) {
  return (
    <div className="p-more">
      {task?.steps.map((s) => (
        <div key={s.id} style={{ marginLeft: s.level * 14 }}>
          <i className="p-box">{s.done ? '✓' : ''}</i>
          {s.text}
        </div>
      ))}
      {task?.notes && <NoteView value={task.notes} />}
      {topic && <TopicNotes topic={topic} />}
    </div>
  )
}
function Document({
  date,
  range,
  dates,
  label,
}: {
  date: string
  range: Range
  dates: string[]
  label: string
}) {
  const { data } = useStore()
  const inside = (d: string) => range !== 'Month' || d.startsWith(date.slice(0, 7))
  const days = dates
    .filter(inside)
    .map((d) => ({ date: d, items: dayItems(data, d, label), notes: data.days[d]?.notes }))
  const items = (d: string) => days.find((x) => x.date === d)?.items || []
  const weeks = Array.from({ length: dates.length / 7 }, (_, i) => dates.slice(i * 7, i * 7 + 7))
  const extra = days
    .map((d) => ({ ...d, items: range === 'Day' ? d.items : d.items.filter(hasMore) }))
    .filter((d) => d.items.length || d.notes)
  return (
    <article className="print">
      <style>{`@page { size: ${range === 'Day' ? 'portrait' : 'landscape'}; margin: 12mm; }`}</style>
      <h1>{heading(date, range, dates)}</h1>
      {label && <p>Label · {label}</p>}
      {range !== 'Day' && (
        <table className={range === 'Month' ? 'p-month' : ''}>
          <thead>
            <tr>
              {dates.slice(0, 7).map((d) => (
                <th key={d}>
                  {fmt(
                    d,
                    range === 'Month'
                      ? { weekday: 'long' }
                      : { weekday: 'short', month: 'short', day: 'numeric' },
                  )}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {weeks.map((week) => (
              <tr key={week[0]}>
                {week.map((d) => (
                  <td key={d}>
                    {range === 'Month' && inside(d) && (
                      <span className="p-num">{+d.slice(-2)}</span>
                    )}
                    {items(d).map((x, i) => (
                      <Entry key={i} item={x} />
                    ))}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      )}
      {range !== 'Day' && !!extra.length && <h2>Notes</h2>}
      {range === 'Day' && !extra.length && <p>Nothing planned.</p>}
      {extra.map((d) => (
        <section key={d.date}>
          {range !== 'Day' && <h3>{full(d.date)}</h3>}
          {d.items.map((x, i) => (
            <div className="p-detail" key={i}>
              <Entry item={x} />
              {hasMore(x) && <More item={x} />}
            </div>
          ))}
          {d.notes && (
            <div className="p-detail">
              <b>Daily notes</b>
              <div className="p-more">
                <NoteView value={d.notes} />
              </div>
            </div>
          )}
        </section>
      ))}
    </article>
  )
}
export function ExportPdf({
  date: start,
  view,
  label,
}: {
  date: string
  view: View
  label: string
}) {
  const { data } = useStore()
  const [range, set] = useState<Range>(view === 'Agenda' ? 'Week' : view),
    [date, pick] = useState(start)
  const dates = rangeDates(date, range, data.prefs.sunday),
    title = heading(date, range, dates)
  // Browsers suggest the page title as the PDF file name.
  useEffect(() => {
    const before = document.title
    document.title = 'Calendar ' + title
    return () => {
      document.title = before
    }
  }, [title])
  return (
    <Sheet title="Export PDF">
      <form
        className="stack"
        onSubmit={(e) => {
          e.preventDefault()
          window.print()
        }}
      >
        <Field label="Range">
          <select value={range} onChange={(e) => set(e.target.value as Range)}>
            {['Day', 'Week', 'Month'].map((r) => (
              <option key={r}>{r}</option>
            ))}
          </select>
        </Field>
        <DateField value={date} set={(d) => d && pick(d)} />
        <p>
          <b>{title}</b>
          {label && ' · only ' + label}
        </p>
        <p>
          Includes full titles, labels, notes and daily notes. In the print window, choose Save as
          PDF as the destination.
        </p>
        <button className="primary">
          <FileDown />
          Export PDF
        </button>
      </form>
      {createPortal(
        <Document date={date} range={range} dates={dates} label={label} />,
        document.body,
      )}
    </Sheet>
  )
}
