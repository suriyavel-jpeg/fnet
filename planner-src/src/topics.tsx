import { useState } from 'react'
import { Pencil, ChevronDown, ChevronRight, CalendarPlus, Trash2 } from 'lucide-react'
import { average, blankSub, fresh, uid, type Topic, type Sub, type Data } from './model'
import { useStore, change } from './store'
import { Sheet, Icon, DateField, Select, Order, reorder, useNav } from './ui'
import { Notes, plain } from './notes'
import { fmt } from './dates'

export function deadlines(d: Data) {
  return d.topics
    .filter((g) => g.deadline)
    .map((group) => ({ group, sub: group }))
    .sort((a, b) => a.group.deadline.localeCompare(b.group.deadline))
}
export function TopicNotes({ topic: g }: { topic: Topic }) {
  return (
    <span className="preview">
      {[
        g.priority === 'Unset' ? '' : g.priority + ' priority',
        g.status === 'Not started' ? '' : g.status,
        plain(g.notes),
        ...g.subs.filter((s) => s.notes).map((s) => s.name + ' · ' + plain(s.notes)),
      ]
        .filter(Boolean)
        .join(' · ')}
    </span>
  )
}
function Rating({ g, s }: { g: Topic; s?: Sub }) {
  const item = s || g
  const [draft, set] = useState<string | null>(null)
  const a = average(g.subs)
  return (
    <label className="rating">
      <input
        inputMode="decimal"
        aria-label={item.name + ' confidence'}
        placeholder={!s && a.rated ? a.score : '—'}
        value={draft ?? item.mastery ?? ''}
        onBlur={() => set(null)}
        onChange={(e) => {
          const v = e.target.value.replace(',', '.')
          if (!/^\d{0,2}(\.\d*)?$/.test(v) || Number(v) > 10) return
          set(v)
          if (v === '.') return
          const n = v === '' ? null : Number(v)
          if (n !== item.mastery)
            change(
              'Confidence ' + item.id,
              (d) => {
                const t = d.topics.find((x) => x.id === g.id)!
                ;(s ? t.subs.find((x) => x.id === s.id)! : t).mastery = n
              },
              true,
            )
        }}
      />
      /10
    </label>
  )
}
export function Mastery() {
  const { data } = useStore(),
    { open, today } = useNav()
  const [expanded, expand] = useState<string[]>([]),
    [organize, manage] = useState(false)
  function remove(g: Topic, s?: Sub) {
    change('Removed ' + (s || g).name, (d) => {
      if (s) {
        const t = d.topics.find((t) => t.id === g.id)!
        t.subs = t.subs.filter((x) => x.id !== s.id)
      } else d.topics = d.topics.filter((t) => t.id !== g.id)
      for (const t of [...d.tasks, ...d.templates.flatMap((x) => x.tasks)])
        if (t.topic === g.id && (!s || t.sub === s.id)) {
          t.sub = ''
          if (!s) t.topic = ''
        }
    })
  }
  function row(g: Topic, s?: Sub) {
    const item = s || g,
      on = expanded.includes(g.id),
      a = average(g.subs)
    const edit = () =>
      s ? open({ kind: 'sub', group: g.id, sub: s }) : open({ kind: 'group', topic: g })
    const t = (d: Data) => d.topics.find((x) => x.id === g.id)!
    return (
      <div className={s ? 'subject child' : 'subject'} key={item.id}>
        <div className="row tight">
          {organize ? (
            <>
              <input
                className="grow"
                aria-label="Rename"
                defaultValue={item.name}
                onBlur={(e) => {
                  const v = e.target.value.trim() || item.name
                  e.target.value = v
                  if (v !== item.name)
                    change('Renamed', (d) => {
                      ;(s ? t(d).subs.find((x) => x.id === s.id)! : t(d)).name = v
                    })
                }}
              />
              <Order
                index={s ? g.subs.indexOf(s) : data.topics.indexOf(g)}
                length={s ? g.subs.length : data.topics.length}
                onMove={(i) =>
                  change('Reordered', (d) =>
                    s
                      ? reorder(t(d).subs, g.subs.indexOf(s), i)
                      : reorder(d.topics, data.topics.indexOf(g), i),
                  )
                }
              />
              <Icon label={'Remove ' + item.name} onClick={() => remove(g, s)}>
                <Trash2 />
              </Icon>
            </>
          ) : (
            <>
              {s ? (
                <button className="bare start grow" onClick={edit}>
                  {s.name}
                </button>
              ) : (
                <button
                  className="bare start grow"
                  aria-expanded={on}
                  onClick={() =>
                    expand(on ? expanded.filter((x) => x !== g.id) : [...expanded, g.id])
                  }
                >
                  {on ? <ChevronDown /> : <ChevronRight />}
                  <strong>{g.name}</strong>
                </button>
              )}
              <Rating g={g} s={s} />
              <Icon label={'Edit ' + item.name} onClick={edit}>
                <Pencil />
              </Icon>
            </>
          )}
        </div>
        {!organize && (
          <div className="meta">
            {!s && (
              <small>
                {a.rated ? a.score + '/10 average · ' : ''}
                {a.rated}/{g.subs.length} rated
              </small>
            )}
            {!s &&
              [
                g.priority !== 'Unset' && g.priority + ' priority',
                g.status,
                g.deadline && 'Due ' + fmt(g.deadline, { dateStyle: 'medium' }),
              ]
                .filter(Boolean)
                .map((v) => (
                  <button key={String(v)} className="bare accent" onClick={edit}>
                    {v}
                  </button>
                ))}
            {item.notes && (
              <button className="bare start preview" onClick={edit}>
                {plain(item.notes)}
              </button>
            )}
          </div>
        )}
        {organize && s && (
          <select
            aria-label="Move to topic"
            value={g.id}
            onChange={(e) =>
              change('Moved', (d) => {
                const dest = e.target.value
                t(d).subs = t(d).subs.filter((x) => x.id !== s.id)
                d.topics.find((x) => x.id === dest)!.subs.push(s)
                for (const task of [...d.tasks, ...d.templates.flatMap((x) => x.tasks)])
                  if (task.sub === s.id) task.topic = dest
              })
            }
          >
            {data.topics.map((x) => (
              <option key={x.id} value={x.id}>
                {x.name}
              </option>
            ))}
          </select>
        )}
      </div>
    )
  }
  return (
    <>
      <div className="pagehead">
        <h1 className="grow">Mastery</h1>
        <button onClick={() => manage(!organize)}>{organize ? 'Done' : 'Organize'}</button>
        <button onClick={() => open({ kind: 'group' })}>Add topic</button>
      </div>
      <p className="hint">
        {organize
          ? 'Rename, move or remove topics and subtopics.'
          : 'Enter confidence from 0 to 10. Leave a topic blank to show the subtopic average.'}
      </p>
      {data.topics.map((g) => (
        <section key={g.id} className="topic">
          {row(g)}
          {(organize || expanded.includes(g.id)) && (
            <>
              {g.subs.map((s) => row(g, s))}
              <div className="row wrap">
                <button className="bare accent" onClick={() => open({ kind: 'sub', group: g.id })}>
                  Add subtopic
                </button>
                <button
                  className="bare accent"
                  onClick={() =>
                    open({
                      kind: 'task',
                      task: fresh(data.prefs, today, 'custom', {
                        title: 'Practice ' + g.name,
                        topic: g.id,
                      }),
                    })
                  }
                >
                  <CalendarPlus />
                  Plan study
                </button>
              </div>
            </>
          )}
        </section>
      ))}
    </>
  )
}
export function GroupEditor({ topic }: { topic?: Topic }) {
  const { close } = useNav()
  const [g, set] = useState<Topic>(
    () =>
      topic || {
        name: '',
        id: uid(),
        subs: [],
        notes: '',
        mastery: null,
        deadline: '',
        priority: 'Unset',
        status: 'Not started',
      },
  )
  return (
    <Sheet title={topic?.name || 'New topic'}>
      <form
        className="stack"
        onSubmit={(e) => {
          e.preventDefault()
          if (!g.name.trim()) return
          change('Topic saved', (d) => {
            const saved = { ...g, name: g.name.trim() }
            if (topic) d.topics[d.topics.findIndex((x) => x.id === g.id)] = saved
            else d.topics.push(saved)
          })
          close()
        }}
      >
        {!topic && (
          <input
            required
            placeholder="Topic name"
            value={g.name}
            onChange={(e) => set({ ...g, name: e.target.value })}
          />
        )}
        <Select
          label="Priority"
          items={['Unset', 'Low', 'Medium', 'High']}
          value={g.priority}
          set={(v) => set({ ...g, priority: v as Topic['priority'] })}
        />
        <Select
          label="Preparation"
          items={['Not started', 'In progress', 'Needs review', 'Ready']}
          value={g.status}
          set={(v) => set({ ...g, status: v as Topic['status'] })}
        />
        <DateField
          label="Deadline"
          optional
          value={g.deadline}
          set={(deadline) => set({ ...g, deadline })}
        />
        <Notes value={g.notes} set={(notes) => set({ ...g, notes })} />
        {g.subs
          .filter((s) => s.notes)
          .map((s) => (
            <div className="preview" key={s.id}>
              <b>{s.name}</b> · {plain(s.notes)}
            </div>
          ))}
        <button className="primary">Save changes</button>
      </form>
    </Sheet>
  )
}
export function SubEditor({ group, sub }: { group: string; sub?: Sub }) {
  const { close } = useNav()
  const [s, set] = useState(() => sub || blankSub(''))
  return (
    <Sheet title={sub?.name || 'New subtopic'}>
      <form
        className="stack"
        onSubmit={(e) => {
          e.preventDefault()
          if (!s.name.trim()) return
          change('Saved', (d) => {
            const a = d.topics.find((x) => x.id === group)!.subs
            if (sub) a.find((x) => x.id === s.id)!.notes = s.notes
            else a.push({ ...s, name: s.name.trim() })
          })
          close()
        }}
      >
        {!sub && (
          <input
            required
            placeholder="Subtopic name"
            value={s.name}
            onChange={(e) => set({ ...s, name: e.target.value })}
          />
        )}
        <Notes value={s.notes} set={(notes) => set({ ...s, notes })} />
        <button className="primary">Save changes</button>
      </form>
    </Sheet>
  )
}
