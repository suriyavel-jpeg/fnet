import { Notes, plain } from './notes'
import { useState } from 'react'
import { Trash2, Copy, CalendarClock, Pencil, Ellipsis, Star, X } from 'lucide-react'
import { copies, type Task, type Data } from './model'
import { duration, fmt, iso } from './dates'
import { details } from './agenda'
import { useStore, change } from './store'
import { useNav, Sheet, Icon, DateField, Num, Field, Order, reorder, type Panel } from './ui'
export function list(d: Data, template?: string) {
  return template ? d.templates.find((x) => x.id === template)!.tasks : d.tasks
}
export function move(d: Data, id: string, date: string) {
  const t = d.tasks.find((x) => x.id === id)!
  if (!t || t.date === date) return
  d.tasks.splice(d.tasks.indexOf(t), 1)
  d.tasks.push({ ...t, date, updated: new Date().toISOString() })
}
export function toggle(id: string) {
  change(
    'Completion updated',
    (d) => {
      const t = d.tasks.find((x) => x.id === id)!
      t.done = !t.done
      t.updated = new Date().toISOString()
    },
    true,
  )
}
export function TaskRow({ t, tasks, template }: { t: Task; tasks: Task[]; template?: string }) {
  const { data } = useStore(),
    { open } = useNav()
  const [more, set] = useState(false)
  const [typing, rename] = useState(false)
  const edit = () => open({ kind: 'task', task: t, template })
  const related = data.tasks.filter((x) => x.parent === t.id)
  return (
    <div data-id={t.id} className={'task ' + (t.done ? 'completed' : '')}>
      <div className="row">
        {!template && (
          <input
            type="checkbox"
            checked={t.done}
            aria-label={'Complete ' + t.title}
            onChange={() => toggle(t.id)}
          />
        )}
        {typing ? (
          <input
            autoFocus
            aria-label="Rename task"
            defaultValue={t.title}
            onKeyDown={(e) => {
              if (e.key === 'Enter') e.currentTarget.blur()
              if (e.key === 'Escape') {
                e.currentTarget.value = t.title
                rename(false)
              }
            }}
            onBlur={(e) => {
              const v = e.target.value.trim()
              if (v && v !== t.title)
                change('Renamed', (d) => (list(d, template).find((x) => x.id === t.id)!.title = v))
              rename(false)
            }}
          />
        ) : (
          <button className="bare grow tasktitle" onClick={edit}>
            <span>{t.title}</span>
            <small>
              {[
                t.list,
                t.event ? 'Event' : '',
                t.minutes ? duration(t.minutes) : '',
                ...details(data, t).map((x) => x.text),
              ]
                .filter(Boolean)
                .join(' · ')}
            </small>
          </button>
        )}
        {!template && (
          <Icon
            className={t.star ? 'starred' : 'star'}
            label={'Star ' + t.title}
            aria-pressed={t.star}
            onClick={() =>
              change(
                'Star updated',
                (d) => (d.tasks.find((x) => x.id === t.id)!.star = !t.star),
                true,
              )
            }
          >
            <Star fill={t.star ? 'currentColor' : 'none'} />
          </Icon>
        )}
        <Icon label={'Actions for ' + t.title} aria-expanded={more} onClick={() => set(!more)}>
          <Ellipsis />
        </Icon>
      </div>
      {t.steps.length > 0 && !template && (
        <div className="steps">
          {t.steps.map((s, i) => (
            <label key={s.id} className="row" style={{ paddingLeft: s.level * 14 }}>
              <input
                type="checkbox"
                checked={s.done}
                onChange={() =>
                  change(
                    'Subtask updated',
                    (d) => (d.tasks.find((x) => x.id === t.id)!.steps[i].done = !s.done),
                    true,
                  )
                }
              />
              {s.text}
            </label>
          ))}
        </div>
      )}
      {more && (
        <div className="row wrap inset">
          <Order
            index={tasks.indexOf(t)}
            length={tasks.length}
            onMove={(i) =>
              change('Reordered', (d) => {
                const all = list(d, template),
                  idx = all.findIndex((x) => x.id === t.id),
                  to = all.findIndex((x) => x.id === tasks[i].id)
                reorder(all, idx, to)
              })
            }
          />
          <button
            onClick={() => {
              rename(true)
              set(false)
            }}
          >
            Rename
          </button>
          <button onClick={edit}>
            <Pencil />
            Edit
          </button>
          {!template && (
            <button onClick={() => open({ kind: 'dates', date: t.date, item: t, move: true })}>
              <CalendarClock />
              Move
            </button>
          )}
          <button
            onClick={() =>
              template
                ? change('Duplicated', (d) => list(d, template).push(...copies([t], t.date)))
                : open({ kind: 'dates', date: t.date, item: t })
            }
          >
            <Copy />
            Duplicate
          </button>
          <Icon
            className="danger"
            label="Delete assignment"
            onClick={() => change('Assignment deleted', (d) => removeTask(d, t.id, template))}
          >
            <Trash2 />
          </Icon>
          {t.notes && <p className="preserve tasknotes">{plain(t.notes)}</p>}
          {!template &&
            related.map((x) => (
              <button key={x.id} onClick={() => open({ kind: 'task', task: x })}>
                {x.title} · {fmt(x.date)}
              </button>
            ))}
        </div>
      )}
    </div>
  )
}
function removeTask(d: Data, id: string, template?: string) {
  const items = list(d, template)
  items.splice(
    items.findIndex((t) => t.id === id),
    1,
  )
  items.forEach((t) => {
    if (t.parent === id) t.parent = ''
  })
}
export function TaskEditor({ task, template }: Extract<Panel, { kind: 'task' }>) {
  const { data } = useStore(),
    { close } = useNav()
  const [t, set] = useState(task),
    [error, warn] = useState('')
  const [minutes, setMinutes] = useState<number | null>(task.minutes),
    [apply, all] = useState(false)
  const existing = list(data, template).some((x) => x.id === t.id)
  const saved = [
    ...details(data, t),
    ...t.steps.map((x) => ({
      text: 'Subtask · ' + x.text,
      clear: { steps: t.steps.filter((z) => z !== x) },
    })),
  ]
  function patch(obj: Partial<Task>) {
    set({ ...t, ...obj })
  }
  const save = () => {
    if (!t.title.trim()) return warn('Enter a title.')
    if (!template && !t.date && t.event) return warn('Choose a date.')
    const final = {
      ...t,
      title: t.title.trim(),
      minutes: minutes ?? 0,
      updated: new Date().toISOString(),
    }
    change(existing ? 'Changes saved' : template ? 'Template updated' : 'Added', (d) => {
      const items = list(d, template),
        idx = items.findIndex((x) => x.id === t.id)
      if (idx < 0) items.push(final)
      else items[idx] = final
      if (apply && task.series)
        for (const other of items.filter((x) => x.series === task.series && x.id !== t.id)) {
          Object.assign(other, {
            title: final.title,
            time: final.time,
            minutes: final.minutes,
            color: final.color,
            list: final.list,
            updated: final.updated,
          })
        }
    })
    close()
  }
  return (
    <Sheet title={existing ? 'Edit ' + (t.event ? 'event' : 'task') : 'Create'}>
      <form
        className="stack"
        onSubmit={(e) => {
          e.preventDefault()
          save()
        }}
      >
        <input
          autoFocus
          className="bigtitle"
          placeholder="Add a title"
          aria-label="Title"
          required
          value={t.title}
          onChange={(e) => patch({ title: e.target.value })}
        />
        <div className="row wrap">
          <div className="tabs">
            {['Task', 'Event'].map((label, i) => (
              <button
                type="button"
                aria-pressed={t.event === !!i}
                key={label}
                onClick={() =>
                  patch({
                    event: !!i,
                    date: i ? t.date || iso() : t.date,
                  })
                }
              >
                {label}
              </button>
            ))}
          </div>
          <span className="grow" />
          <input
            type="color"
            aria-label="Color"
            value={t.color}
            onChange={(e) => patch({ color: e.target.value })}
          />
        </div>
        <div className="fields">
          {!template && (
            <DateField
              label="Date"
              optional={!t.event}
              value={t.date}
              set={(date) => patch({ date, ...(!date ? { time: '' } : {}) })}
            />
          )}
          <Num label="Minutes" value={minutes} set={setMinutes} required />
        </div>
        <Field label="Label">
          <input
            list="labels"
            placeholder="Optional"
            value={t.list}
            onChange={(e) => patch({ list: e.target.value })}
          />
          <datalist id="labels">
            {[...new Set([...data.lists, ...data.tasks.map((x) => x.list)])]
              .filter(Boolean)
              .map((l) => (
                <option key={l}>{l}</option>
              ))}
          </datalist>
        </Field>
        {saved.length > 0 && (
          <div className="stack small">
            <small>Saved earlier</small>
            {saved.map((x, i) => (
              <div className="row" key={i}>
                <span className="grow">{x.text}</span>
                <Icon label={'Remove ' + x.text} onClick={() => patch(x.clear)}>
                  <X />
                </Icon>
              </div>
            ))}
          </div>
        )}
        {!template && t.series && (
          <label className="row">
            <input type="checkbox" checked={apply} onChange={(e) => all(e.target.checked)} />
            Apply title, duration, label and color to the series
          </label>
        )}
        <Notes value={t.notes} set={(notes) => patch({ notes })} />
        {existing && !template && (
          <label className="row">
            <input
              type="checkbox"
              checked={t.done}
              onChange={(e) => patch({ done: e.target.checked })}
            />
            Completed
          </label>
        )}
        {error && <p role="alert">{error}</p>}
        <footer className="row wrap">
          {existing && (
            <Icon
              label="Delete assignment"
              className="danger"
              onClick={() => {
                change('Deleted', (d) => removeTask(d, t.id, template))
                close()
              }}
            >
              <Trash2 />
            </Icon>
          )}
          <span className="grow" />
          <button className="primary">{existing ? 'Save changes' : 'Save'}</button>
        </footer>
      </form>
    </Sheet>
  )
}
