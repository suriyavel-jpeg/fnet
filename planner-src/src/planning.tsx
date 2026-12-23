import { useState } from 'react'
import { Plus, Copy, Trash2, Pencil, ChevronRight, Layers } from 'lucide-react'
import { fresh, blankDay, stats, copies, uid } from './model'
import { duration, fmt, iso } from './dates'
import { useStore, change } from './store'
import { useNav, Sheet, Icon, DateField, Dates, Num, Field, Save, type Panel } from './ui'
import { TaskRow, move } from './tasks'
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
export function Templates({ date }: { date?: string }) {
  const { data } = useStore(),
    { open } = useNav()
  return (
    <div className="stack small">
      {data.templates.map((t) => (
        <div key={t.id} className="row line">
          <button
            className="bare grow start"
            disabled={!!date && !t.tasks.length}
            onClick={() =>
              open(date ? { kind: 'dates', date, item: t } : { kind: 'template', id: t.id })
            }
          >
            <Layers />
            <span className="grow">
              {t.name}
              <small>
                {t.tasks.length} assignments ·{' '}
                {duration(t.tasks.reduce((a, b) => a + b.minutes, 0))}
              </small>
            </span>
            {date && <ChevronRight />}
          </button>
          <Icon label={'Edit ' + t.name} onClick={() => open({ kind: 'template', id: t.id })}>
            <Pencil />
          </Icon>
          {!date && (
            <>
              <Icon
                label={'Duplicate ' + t.name}
                onClick={() =>
                  change('Template duplicated', (d) =>
                    d.templates.push({
                      ...t,
                      id: uid(),
                      name: t.name + ' copy',
                      tasks: copies(t.tasks, t.tasks[0]?.date || iso()),
                    }),
                  )
                }
              >
                <Copy />
              </Icon>
              <Icon
                label={'Delete ' + t.name}
                onClick={() =>
                  change(
                    'Template deleted',
                    (d) => (d.templates = d.templates.filter((x) => x.id !== t.id)),
                  )
                }
              >
                <Trash2 />
              </Icon>
            </>
          )}
        </div>
      ))}
      <button onClick={() => open({ kind: 'template' })}>
        <Plus />
        New template
      </button>
    </div>
  )
}
export function TemplateEditor({ id }: { id?: string }) {
  const { data } = useStore(),
    { open, close, today } = useNav()
  const [key, setKey] = useState(id),
    t = data.templates.find((x) => x.id === key)
  const [name, set] = useState(t?.name || '')
  return (
    <Sheet title={t ? 'Edit template' : 'New template'}>
      <div className="stack">
        <form
          className="row end"
          onSubmit={(e) => {
            e.preventDefault()
            if (!name.trim()) return
            const current = key || uid()
            change(t ? 'Template renamed' : 'Template created', (d) => {
              const found = d.templates.find((x) => x.id === key)
              if (found) found.name = name.trim()
              else d.templates.push({ id: current, name: name.trim(), tasks: [] })
            })
            setKey(current)
          }}
        >
          <Field label="Template name">
            <input value={name} onChange={(e) => set(e.target.value)} />
          </Field>
          <button disabled={!name.trim() || name.trim() === t?.name}>
            {t ? 'Rename' : 'Create'}
          </button>
        </form>
        {t && (
          <>
            <section>
              {t.tasks.map((task) => (
                <TaskRow key={task.id} t={task} tasks={t.tasks} template={t.id} />
              ))}
            </section>
            <button
              onClick={() => open({ kind: 'task', task: fresh(data.prefs, today), template: t.id })}
            >
              <Plus />
              Add assignment
            </button>
            <footer>
              <button className="primary" onClick={close}>
                Done
              </button>
            </footer>
          </>
        )}
      </div>
    </Sheet>
  )
}
