import { useState } from 'react'
import { blankDay, stats, copies } from './model'
import { duration, fmt, iso } from './dates'
import { useStore, change } from './store'
import { useNav, Sheet, DateField, Dates, Num, Save, type Panel } from './ui'
import { move } from './tasks'
export function TargetEditor({ date }: { date: string }) {
  const { data } = useStore(),
    { close } = useNav()
  const { day } = stats(data, date),
    [draft, set] = useState(day)
  const base = stats({ ...data, days: {} }, date)
  const invalid = (draft.stretch ?? base.stretch ?? Infinity) < (draft.min ?? base.min)
  return (
    <Sheet title={'Problem targets · ' + fmt(date)}>
      <form
        className="stack"
        onSubmit={(e) => {
          e.preventDefault()
          change(
            'Daily targets saved',
            (d) => (d.days[date] = { ...draft, notes: d.days[date]?.notes || '' }),
          )
          close()
        }}
      >
        <p>
          Leave a field empty to use the assignment total. Exams count toward new problems.
          Reattempts are separate.
        </p>
        {(['min', 'stretch', 'retry'] as const).map((k, i) => (
          <Num
            key={k}
            label={['Minimum', 'Stretch', 'Reattempts'][i]}
            value={draft[k]}
            placeholder={String(base[k] ?? 'None')}
            set={(v) => set({ ...draft, [k]: v })}
          />
        ))}
        {invalid && <p role="alert">Stretch must be at least the minimum.</p>}
        <button type="button" onClick={() => set(blankDay())}>
          Use assignment totals
        </button>
        <Save disabled={invalid} />
      </form>
    </Sheet>
  )
}
export function AssignDates({ item, date, move: reschedule }: Extract<Panel, { kind: 'dates' }>) {
  const { data } = useStore(),
    { close } = useNav()
  const [first, pick] = useState(date || iso()),
    [others, set] = useState<string[]>([])
  const dates = [...new Set([first, ...others])].filter(Boolean)
  const template = 'tasks' in item
  const tasks = template ? item.tasks : [item]
  return (
    <Sheet
      title={reschedule ? 'Move assignment' : template ? 'Apply template' : 'Duplicate assignment'}
    >
      <form
        className="stack"
        onSubmit={(e) => {
          e.preventDefault()
          change(
            reschedule ? 'Assignment moved' : template ? 'Template applied' : 'Copies added',
            (d) => {
              if (reschedule) move(d, item.id, first)
              else dates.forEach((date) => d.tasks.push(...copies(tasks, date)))
            },
          )
          close()
          if (template) close()
        }}
      >
        <h3>{template ? item.name : item.title}</h3>
        <DateField value={first} set={pick} />
        {!reschedule && <Dates dates={others} set={set} />}
        {template &&
          tasks.map((t) => (
            <div className="row" key={t.id}>
              <span className="grow">
                {t.title}
                {t.min != null ? ' · ' + t.min + (t.stretch ? '–' + t.stretch : '') : ''}
              </span>
              <small>{duration(t.minutes)}</small>
            </div>
          ))}
        {!reschedule && (
          <p>
            Add {tasks.length * dates.length} independent assignments across {dates.length}{' '}
            {dates.length === 1 ? 'date' : 'dates'}. Existing assignments stay in place.
          </p>
        )}
        {dates.map((key) => (
          <small key={key}>
            {fmt(key)} · {stats(data, key).tasks.length} already planned
          </small>
        ))}
        <Save disabled={!tasks.length || !dates.length || (reschedule && first === date)}>
          {reschedule ? 'Move assignment' : template ? 'Apply template' : 'Create copies'}
        </Save>
      </form>
    </Sheet>
  )
}
