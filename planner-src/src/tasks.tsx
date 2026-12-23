import { Notes, plain, appendText } from './notes'
import { Extra } from './fields'
import { useState } from 'react'
import { Plus, Trash2, Copy, CalendarClock, Pencil, Ellipsis, Star, X } from 'lucide-react'
import { fresh, copies, uid, statuses, type Task, type Data, type Paper } from './model'
import { time, duration, fmt, add, diff, iso } from './dates'
import { useStore, change } from './store'
import {
  useNav,
  Sheet,
  Icon,
  DateField,
  Num,
  Field,
  Select,
  Order,
  reorder,
  type Panel,
} from './ui'
export function list(d: Data, template?: string) {
  return template ? d.templates.find((x) => x.id === template)!.tasks : d.tasks
}
export function move(d: Data, id: string, date: string) {
  const t = d.tasks.find((x) => x.id === id)!
  if (!t || t.date === date) return
  d.tasks.splice(d.tasks.indexOf(t), 1)
  d.tasks.push({ ...t, date, updated: new Date().toISOString() })
}
export const linkedName = (d: Data, t: Task) => {
  const g = d.topics.find((x) => x.id === t.topic)
  return [g?.name, g?.subs.find((x) => x.id === t.sub)?.name].filter(Boolean).join(' · ')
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
export function follow(p: Data['prefs'], t: Task) {
  return fresh(p, t.date, t.type === 'exam' ? 'review' : 'follow', {
    title: t.type === 'exam' ? 'Review ' + t.title : 'Follow up on ' + t.title,
    parent: t.id,
    syncKey: t.syncKey,
    topic: t.topic,
    sub: t.sub,
  })
}
export function TaskRow({ t, tasks, template }: { t: Task; tasks: Task[]; template?: string }) {
  const { data } = useStore(),
    { open } = useNav()
  const [more, set] = useState(false)
  const [typing, rename] = useState(false)
  const edit = () => open({ kind: 'task', task: t, template })
  const sub = linkedName(data, t)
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
                t.syncKey ? 'Sync' : '',
                t.list,
                t.event ? 'Event' : '',
                t.type === 'session' ? 'Preply' : '',
                t.type === 'review' ? 'Exam review' : '',
                t.due ? 'Due ' + fmt(t.due) : '',
                sub,
                time(t.time),
                t.minutes ? duration(t.minutes) : '',
                t.type === 'exam'
                  ? [t.year, t.paper, t.questions + ' questions'].filter(Boolean).join(' ')
                  : t.min != null
                    ? t.min +
                      (t.stretch != null ? '–' + t.stretch : '') +
                      (t.min === 1 && t.stretch == null ? ' problem' : ' problems')
                    : '',
                t.actual != null ? t.actual + ' done' : '',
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
          {t.syncKey && (
            <button
              onClick={() =>
                change('Kept in your plan', (d) => {
                  d.hidden.push(t.syncKey)
                  d.tasks.find((x) => x.id === t.id)!.syncKey = ''
                })
              }
            >
              Keep in my plan
            </button>
          )}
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
          {!template && ['exam', 'session'].includes(t.type) && (
            <button onClick={() => open({ kind: 'task', task: follow(data.prefs, t) })}>
              <Plus />
              {t.type === 'exam' ? 'Add review' : 'Follow-up'}
            </button>
          )}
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
    { open, close } = useNav()
  const [t, set] = useState(task),
    [error, warn] = useState('')
  const [minutes, setMinutes] = useState<number | null>(task.minutes),
    [qty, setQty] = useState<number | null>(task.questions)
  const existing = list(data, template).some((x) => x.id === t.id)
  const session = t.type === 'session',
    exam = t.type === 'exam'
  function patch(obj: Partial<Task>) {
    set({ ...t, ...obj })
  }
  const [repeat, rep] = useState(0),
    [until, end] = useState(data.prefs.exam),
    [apply, all] = useState(false),
    [prior, choose] = useState(''),
    [carry, keep] = useState('')
  const previous = data.tasks
    .filter((x) => x.type === 'session' && x.id !== t.id && x.date <= t.date)
    .sort((a, b) => (b.date + b.time).localeCompare(a.date + a.time))
  const past = previous.find((x) => x.id === prior) || previous[0]
  const [added, more] = useState('')
  const props = [
    'Schedule',
    'Deadline',
    'Problem targets',
    'Topic',
    'List',
    'Subtasks',
    'Study blocks',
    'Repeat',
    'Exam',
    'Preply',
  ]
  const show = (s: string, when: boolean) => added.split('|').includes(s) || when
  function property(s: string) {
    more(added + '|' + s)
    if (s === 'Exam' || s === 'Preply') {
      const next = s === 'Exam' ? 'exam' : 'session'
      patch({
        type: next,
        title: t.title || (next === 'exam' ? 'F=ma exam' : 'Preply session'),
        event: true,
        date: t.date || iso(),
      })
      setMinutes(next === 'exam' ? 75 : 50)
    }
    if (s === 'Schedule' && !t.date) patch({ date: iso() })
    if (s === 'Problem targets' && t.min == null)
      patch({ min: data.prefs.min, stretch: data.prefs.stretch })
    if (s === 'Subtasks')
      patch({ steps: [...t.steps, { id: uid(), level: 0, text: '', done: false }] })
  }
  const save = (next: boolean) => {
    if (!t.title.trim()) return warn('Enter a title.')
    if (t.min != null && t.stretch != null && t.min > t.stretch)
      return warn('Stretch must be at least the minimum.')
    if (!template && !t.date && (t.time || repeat || session || exam || t.event))
      return warn('Choose a scheduled date or clear the time.')
    if (repeat && (!until || until < t.date || diff(t.date, until) / repeat > 365))
      return warn('Choose an end date within 366 occurrences.')
    const final = {
      ...t,
      title: t.title.trim(),
      minutes: minutes ?? 0,
      questions: qty ?? 25,
      steps: t.steps.filter((x) => x.text.trim()),
      updated: new Date().toISOString(),
    }
    if (repeat) final.series = uid()
    change(
      existing
        ? 'Changes saved'
        : template
          ? 'Template updated'
          : t.syncKey
            ? 'Added to Sync plan'
            : 'Added',
      (d) => {
        const items = list(d, template),
          idx = items.findIndex((x) => x.id === t.id)
        if (task.syncKey && !final.syncKey) d.hidden.push(task.syncKey)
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
        if (repeat)
          for (let i = repeat; i <= diff(t.date, until); i += repeat)
            items.push({
              ...copies([final], add(t.date, i))[0],
              series: final.series,
              due: t.due ? add(t.due, i) : '',
            })
      },
    )
    close()
    if (next) open({ kind: 'task', task: follow(data.prefs, final), template })
  }
  return (
    <Sheet
      title={
        existing
          ? 'Edit ' + (t.event ? 'event' : 'task')
          : t.syncKey
            ? 'Review suggestion'
            : session
              ? 'Preply session'
              : exam
                ? 'Practice exam'
                : 'Create'
      }
    >
      <form
        className="stack"
        onSubmit={(e) => {
          e.preventDefault()
          save((e.nativeEvent as SubmitEvent).submitter?.getAttribute('value') === 'next')
        }}
      >
        {t.syncKey && (
          <div className="inset">
            <p>Visible only with Performance sync. Your manual plan stays unchanged.</p>
            <button type="button" onClick={() => patch({ syncKey: '' })}>
              Keep in my plan
            </button>
          </div>
        )}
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
                    ...(!i && (exam || session) ? { type: 'custom' as const } : {}),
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
        {(template || show('Schedule', !!t.date || t.event)) && (
          <div className="fields">
            {!template && (
              <DateField
                label="Scheduled"
                optional={!t.event}
                value={t.date}
                set={(date) => patch({ date, ...(!date ? { time: '' } : {}) })}
              />
            )}
            <Field label="Start">
              <input type="time" value={t.time} onChange={(e) => patch({ time: e.target.value })} />
            </Field>
            <Num label="Minutes" value={minutes} set={setMinutes} min={t.time ? 1 : 0} required />
          </div>
        )}
        {show('Deadline', !!t.due) && (
          <DateField label="Deadline" optional value={t.due} set={(due) => patch({ due })} />
        )}
        {exam && (
          <section className="stack inset">
            <div className="row">
              <strong className="grow">Practice exam</strong>
              <button type="button" onClick={() => open({ kind: 'papers' })}>
                Exam papers
              </button>
            </div>
            {data.papers.length > 0 && (
              <select
                aria-label="Tracked paper"
                value={data.papers.find((x) => x.year === t.year && x.paper === t.paper)?.id || ''}
                onChange={(e) => {
                  const p = data.papers.find((x) => x.id === e.target.value)
                  if (p)
                    patch({
                      year: p.year,
                      paper: p.paper,
                      title: ('F=ma ' + p.year + ' ' + p.paper).trim(),
                    })
                }}
              >
                <option value="">Tracked papers</option>
                {data.papers.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.year} {p.paper} · {p.status}
                  </option>
                ))}
              </select>
            )}
            <div className="fields">
              <Field label="Year">
                <input
                  pattern="[0-9]{4}"
                  value={t.year}
                  onChange={(e) => patch({ year: e.target.value })}
                />
              </Field>
              <Field label="Version">
                <input value={t.paper} onChange={(e) => patch({ paper: e.target.value })} />
              </Field>
              <Num label="Questions" min={1} value={qty} set={setQty} required />
            </div>
          </section>
        )}
        {session && (
          <>
            <Field label="Tutor">
              <input value={t.tutor} onChange={(e) => patch({ tutor: e.target.value })} />
            </Field>
            {past && (
              <details>
                <summary>Previous sessions</summary>
                <select
                  aria-label="Choose session"
                  value={past.id}
                  onChange={(e) => {
                    choose(e.target.value)
                    keep('')
                  }}
                >
                  {previous.map((x) => (
                    <option key={x.id} value={x.id}>
                      {x.date} · {x.title}
                    </option>
                  ))}
                </select>
                <p className="preserve">{plain(past.notes) || 'No previous notes'}</p>
                <button type="button" onClick={() => keep(plain(past.notes))}>
                  Select notes
                </button>
                <textarea
                  aria-label="Text to carry forward"
                  value={carry}
                  onChange={(e) => keep(e.target.value)}
                />
                <button
                  type="button"
                  disabled={!carry}
                  onClick={() => {
                    patch({ notes: appendText(t.notes, carry) })
                    keep('')
                  }}
                >
                  Append selected text
                </button>
              </details>
            )}
          </>
        )}
        {show('Topic', !!t.topic) && (
          <div className="fields">
            <Field label="Topic">
              <select value={t.topic} onChange={(e) => patch({ topic: e.target.value, sub: '' })}>
                <option value="">None</option>
                {data.topics.map((g) => (
                  <option key={g.id} value={g.id}>
                    {g.name}
                  </option>
                ))}
              </select>
            </Field>
            {t.topic && (
              <Field label="Subtopic">
                <select value={t.sub} onChange={(e) => patch({ sub: e.target.value })}>
                  <option value="">Any</option>
                  {data.topics
                    .find((g) => g.id === t.topic)
                    ?.subs.map((s) => (
                      <option key={s.id} value={s.id}>
                        {s.name}
                      </option>
                    ))}
                </select>
              </Field>
            )}
          </div>
        )}
        {show('List', !!t.list) && (
          <Field label="List">
            <input list="lists" value={t.list} onChange={(e) => patch({ list: e.target.value })} />
            <datalist id="lists">
              {[...new Set([...data.lists, ...data.tasks.map((t) => t.list)])].map((l) => (
                <option key={l}>{l}</option>
              ))}
            </datalist>
          </Field>
        )}
        {!exam &&
          show('Problem targets', t.min != null || t.stretch != null || t.actual != null) && (
            <div className="stack small">
              <div className="fields">
                <Num label="Minimum" value={t.min} set={(min) => patch({ min })} />
                <Num label="Stretch" value={t.stretch} set={(stretch) => patch({ stretch })} />
                {!template && (
                  <Num label="Actual" value={t.actual} set={(actual) => patch({ actual })} />
                )}
              </div>
              {!session && (
                <label className="row">
                  <input
                    type="checkbox"
                    checked={t.type === 'retry'}
                    onChange={(e) =>
                      patch({
                        type: e.target.checked ? 'retry' : 'custom',
                        min: e.target.checked ? data.prefs.retry : data.prefs.min,
                        stretch: e.target.checked ? null : data.prefs.stretch,
                      })
                    }
                  />
                  Count as reattempts
                </label>
              )}
            </div>
          )}
        {show('Subtasks', !!t.steps.length) && (
          <div className="stack small">
            {t.steps.map((s, i) => (
              <div key={s.id} className="row" style={{ marginLeft: s.level * 10 }}>
                <input
                  type="checkbox"
                  aria-label="Subtask complete"
                  checked={s.done}
                  onChange={() =>
                    patch({ steps: t.steps.map((z) => (z === s ? { ...z, done: !z.done } : z)) })
                  }
                />
                <input
                  aria-label={'Subtask ' + (i + 1)}
                  placeholder="Subtask"
                  value={s.text}
                  onChange={(e) =>
                    patch({
                      steps: t.steps.map((z) => (z === s ? { ...z, text: e.target.value } : z)),
                    })
                  }
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      e.preventDefault()
                      property('Subtasks')
                      setTimeout(() =>
                        document
                          .querySelector<HTMLInputElement>(
                            '[aria-label="Subtask ' + (t.steps.length + 1) + '"]',
                          )
                          ?.focus(),
                      )
                    }
                    if (
                      e.key === 'Tab' &&
                      i &&
                      ((!e.shiftKey && s.level <= t.steps[i - 1].level && s.level < 6) ||
                        (e.shiftKey && s.level > 0))
                    ) {
                      e.preventDefault()
                      patch({
                        steps: t.steps.map((z) =>
                          z === s ? { ...z, level: z.level + (e.shiftKey ? -1 : 1) } : z,
                        ),
                      })
                    }
                  }}
                />
                <Icon
                  label="Remove subtask"
                  onClick={() => patch({ steps: t.steps.filter((z) => z !== s) })}
                >
                  <X />
                </Icon>
              </div>
            ))}
            <button type="button" onClick={() => property('Subtasks')}>
              + Subtask
            </button>
          </div>
        )}
        {!template && show('Study blocks', !!t.blocks.length) && (
          <div className="stack small">
            <b>Additional study blocks</b>
            {t.blocks.map((b) => {
              const update = (p: Partial<typeof b>) =>
                patch({ blocks: t.blocks.map((z) => (z === b ? { ...b, ...p } : z)) })
              return (
                <div key={b.id} className="row wrap">
                  <DateField value={b.date} set={(date) => update({ date })} />
                  <Field label="Time">
                    <input
                      type="time"
                      required
                      value={b.time}
                      onChange={(e) => update({ time: e.target.value })}
                    />
                  </Field>
                  <Num
                    label="Minutes"
                    value={b.minutes || null}
                    set={(n) => update({ minutes: n || 0 })}
                    required
                    min={1}
                  />
                  <Icon
                    label="Remove block"
                    onClick={() => patch({ blocks: t.blocks.filter((x) => x !== b) })}
                  >
                    <X />
                  </Icon>
                </div>
              )
            })}
            <button
              type="button"
              onClick={() =>
                patch({
                  blocks: [
                    ...t.blocks,
                    {
                      id: uid(),
                      date: t.date || iso(),
                      time: t.time || '10:00',
                      minutes: t.minutes || 30,
                    },
                  ],
                })
              }
            >
              + Study block
            </button>
          </div>
        )}
        {!template && t.series && (
          <label className="row">
            <input type="checkbox" checked={apply} onChange={(e) => all(e.target.checked)} />
            Apply title, time, duration, list and color to the series
          </label>
        )}
        {!template && !t.series && show('Repeat', false) && (
          <div className="fields">
            <Field label="Repeat">
              <select value={repeat} onChange={(e) => rep(+e.target.value)}>
                <option value="0">Once</option>
                <option value="1">Daily</option>
                <option value="7">Weekly</option>
                <option value="14">Every two weeks</option>
              </select>
            </Field>
            {!!repeat && <DateField label="Through" value={until} set={end} />}
          </div>
        )}
        <Notes
          value={t.notes}
          set={(notes) => patch({ notes })}
          label={session ? 'Agenda & reflection' : 'Notes'}
        />
        <select value="" aria-label="Add property" onChange={(e) => property(e.target.value)}>
          <option value="">+ Add property</option>
          {props
            .filter(
              (k) =>
                !(template && ['Repeat', 'Study blocks', 'Schedule'].includes(k)) &&
                !(k === 'Schedule' && t.date) &&
                !(t.series && k === 'Repeat') &&
                !(exam && k === 'Problem targets') &&
                !(['Exam', 'Preply'].includes(k) && (exam || session)),
            )
            .map((x) => (
              <option key={x}>{x}</option>
            ))}
        </select>
        <Extra scope="Tasks" value={t.extra} set={(extra) => patch({ extra })} />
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
          <button className="primary">
            {existing ? 'Save changes' : t.syncKey ? 'Add to Sync plan' : 'Save'}
          </button>
          {(session || exam) && (
            <button value="next">Save + {exam ? 'plan review' : 'follow-up'}</button>
          )}
        </footer>
      </form>
    </Sheet>
  )
}
export function Papers() {
  const { data } = useStore()
  const [year, Y] = useState(''),
    [paper, P] = useState(''),
    [status, S] = useState<Paper['status']>('Reserved')
  const duplicate = data.papers.some(
    (p) => p.year === year && p.paper.toLowerCase() === paper.trim().toLowerCase(),
  )
  return (
    <Sheet title="Exam papers">
      <div className="stack">
        <p>Track unseen papers manually. Fnet can still show questions from reserved exams.</p>
        <form
          className="stack"
          onSubmit={(e) => {
            e.preventDefault()
            if (duplicate) return
            change('Paper added', (d) =>
              d.papers.push({ id: uid(), year, paper: paper.trim(), status }),
            )
            Y('')
            P('')
          }}
        >
          <div className="fields">
            <Field label="Year">
              <input pattern="[0-9]{4}" required value={year} onChange={(e) => Y(e.target.value)} />
            </Field>
            <Field label="Version">
              <input value={paper} onChange={(e) => P(e.target.value)} />
            </Field>
          </div>
          <Select
            label="Paper status"
            value={status}
            items={statuses}
            set={(v) => S(v as Paper['status'])}
          />
          <button disabled={duplicate}>
            <Plus />
            {duplicate ? 'Already listed' : 'Add paper'}
          </button>
        </form>
        {data.papers.map((p, i) => (
          <div key={p.id} className="row">
            <strong className="grow">
              {p.year} {p.paper}
            </strong>
            <select
              aria-label={'Status ' + p.year + ' ' + p.paper}
              value={p.status}
              onChange={(e) =>
                change(
                  'Paper status updated',
                  (d) => (d.papers[i].status = e.target.value as Paper['status']),
                )
              }
            >
              {statuses.map((s) => (
                <option key={s}>{s}</option>
              ))}
            </select>
            <Icon
              label="Remove paper"
              onClick={() => change('Paper removed', (d) => d.papers.splice(i, 1))}
            >
              <Trash2 />
            </Icon>
          </div>
        ))}
      </div>
    </Sheet>
  )
}
