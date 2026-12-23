import {
  useReactTable,
  getCoreRowModel,
  getSortedRowModel,
  type ColumnDef,
} from '@tanstack/react-table'
import { Notes } from './notes'
import { Value, Extra } from './fields'
import { useState } from 'react'
import { ChevronDown, ChevronRight, Pencil, Plus, Trash2, CalendarPlus } from 'lucide-react'
import { fresh, average, blankSub, uid, type Sub, type Topic, type Data } from './model'

import { useStore, change } from './store'
import { useNav, Sheet, Icon, DateField, Field, Select, Order, reorder, Save } from './ui'
export function deadlines(data: Data) {
  return data.topics
    .flatMap((g) => g.subs.filter((s) => s.deadline).map((sub) => ({ group: g.id, sub })))
    .sort((a, b) => a.sub.deadline.localeCompare(b.sub.deadline))
}
function updateLinks(d: Data, group: string, sub?: string, dest = '') {
  for (const t of [...d.tasks, ...d.templates.flatMap((x) => x.tasks)]) {
    if (t.topic === group && (!sub || t.sub === sub)) {
      t.topic = dest
      if (!dest) t.sub = ''
    }
  }
}
export function Mastery() {
  const { data } = useStore(),
    { open, today } = useNav()
  const [expanded, show] = useState<string[]>([]),
    [q, search] = useState(''),
    [filter, set] = useState('All')
  const plan = (g: Topic, s?: Sub) =>
    open({
      kind: 'task',
      task: fresh(data.prefs, today, 'custom', {
        topic: g.id,
        sub: s?.id || '',
        title: 'Practice ' + (s?.name || g.name),
      }),
    })
  return (
    <>
      <div className="pagehead">
        <h1 className="grow">Mastery</h1>
        <button onClick={() => open({ kind: 'fields', scope: 'Mastery' })}>Properties</button>
        <button className="primary" onClick={() => open({ kind: 'group' })}>
          <Plus />
          Add topic
        </button>
      </div>
      <div className="row filters">
        <input
          aria-label="Find a topic"
          placeholder="Find a topic"
          value={q}
          onChange={(e) => search(e.target.value)}
        />
        <select aria-label="Mastery filter" value={filter} onChange={(e) => set(e.target.value)}>
          {['All', 'Unrated', 'Below 5', 'Deadlines', 'High priority'].map((x) => (
            <option key={x}>{x}</option>
          ))}
        </select>
      </div>
      {data.topics.map((g) => {
        const a = average(g.subs),
          active = filter !== 'All' || !!q
        const rows = g.subs.filter(
          (s) =>
            (g.name + ' ' + s.name).toLowerCase().includes(q.toLowerCase()) &&
            (filter === 'All' ||
              (filter === 'Unrated'
                ? s.mastery === null
                : filter === 'Below 5'
                  ? s.mastery !== null && s.mastery < 5
                  : filter === 'Deadlines'
                    ? s.deadline
                    : s.priority === 'High')),
        )
        if (
          (active && !rows.length && !g.name.toLowerCase().includes(q.toLowerCase())) ||
          (filter !== 'All' && !rows.length)
        )
          return null
        const visible = active || expanded.includes(g.id)
        return (
          <section key={g.id} className="topic">
            <div className="row tight">
              <button
                className="bare grow start"
                aria-expanded={visible}
                onClick={() => {
                  if (active) {
                    set('All')
                    search('')
                  }
                  show(visible ? expanded.filter((x) => x !== g.id) : [...expanded, g.id])
                }}
              >
                {visible ? <ChevronDown /> : <ChevronRight />}
                <strong>{g.name}</strong>
              </button>
              <div className="score">
                <b>
                  {a.score}
                  {a.rated ? '/10' : ''}
                </b>
                <small>
                  {a.rated} of {g.subs.length} rated
                </small>
              </div>
              <Icon label={'Plan ' + g.name} onClick={() => plan(g)}>
                <CalendarPlus />
              </Icon>
              <Icon label={'Edit ' + g.name} onClick={() => open({ kind: 'group', topic: g })}>
                <Pencil />
              </Icon>
            </div>
            {visible && (
              <>
                <TopicTable g={g} rows={rows} plan={plan} />
                <button className="bare accent" onClick={() => open({ kind: 'sub', group: g.id })}>
                  <Plus />
                  Add subtopic
                </button>
              </>
            )}
          </section>
        )
      })}
      <p className="hint">
        Mastery averages include all rated subtopics, including zero. Blank ratings are excluded.
      </p>
    </>
  )
}
function TopicTable({
  g,
  rows,
  plan,
}: {
  g: Topic
  rows: Sub[]
  plan: (g: Topic, s: Sub) => void
}) {
  const { data } = useStore(),
    { open } = useNav()
  const columns: ColumnDef<Sub>[] = [
    { accessorKey: 'name', header: 'Subtopic' },
    { accessorKey: 'mastery', header: 'Mastery' },
    ...(['status', 'priority', 'deadline', 'theory', 'last'] as const)
      .filter(
        (k) =>
          !data.hide.includes(k === 'last' ? 'Last reviewed' : k[0].toUpperCase() + k.slice(1)),
      )
      .map((k) => ({
        accessorKey: k,
        header: k === 'last' ? 'Last reviewed' : k[0].toUpperCase() + k.slice(1),
      })),
    ...data.columns
      .filter((c) => c.scope === 'Mastery' && !c.hidden)
      .map((c) => ({ id: c.id, header: c.name, accessorFn: (s: Sub) => s.extra[c.id] })),
  ]
  const table = useReactTable({
    data: rows,
    columns,
    getCoreRowModel: getCoreRowModel(),
    getSortedRowModel: getSortedRowModel(),
  })
  return (
    <div className="scroll">
      <table>
        <thead>
          <tr>
            {table.getFlatHeaders().map((h) => (
              <th key={h.id}>
                <button className="bare" onClick={h.column.getToggleSortingHandler()}>
                  {String(h.column.columnDef.header)}{' '}
                  {h.column.getIsSorted() === 'asc' ? '↑' : h.column.getIsSorted() ? '↓' : ''}
                </button>
              </th>
            ))}
            <th />
          </tr>
        </thead>
        <tbody>
          {table.getRowModel().rows.map((row) => {
            const s = row.original
            const edit = () => open({ kind: 'sub', group: g.id, sub: s })
            const patch = (p: Partial<Sub>) =>
              change(
                'Topic updated',
                (d) =>
                  Object.assign(
                    d.topics.find((t) => t.id === g.id)!.subs.find((x) => x.id === s.id)!,
                    p,
                  ),
                true,
              )
            return (
              <tr key={s.id}>
                {row.getVisibleCells().map((cell) => {
                  const k = cell.column.id,
                    col = data.columns.find((c) => c.id === k)
                  const choices =
                    k === 'status'
                      ? ['Not started', 'In progress', 'Needs review', 'Ready']
                      : k === 'priority'
                        ? ['Unset', 'Low', 'Medium', 'High']
                        : ['Not started', 'Reading', 'Complete']
                  const v = String(cell.getValue() ?? '')
                  return (
                    <td key={k}>
                      {k === 'name' ? (
                        <button className="bare start" onClick={edit}>
                          {s.name}
                        </button>
                      ) : col ? (
                        <Value
                          col={col}
                          value={v}
                          set={(x) => patch({ extra: { ...s.extra, [k]: x } })}
                        />
                      ) : k === 'mastery' ? (
                        <select
                          aria-label={s.name + ' mastery'}
                          value={v}
                          onChange={(e) =>
                            patch({ mastery: e.target.value === '' ? null : +e.target.value })
                          }
                        >
                          <option value="">—</option>
                          {Array.from({ length: 11 }, (_, n) => (
                            <option key={n}>{n}</option>
                          ))}
                        </select>
                      ) : k === 'deadline' || k === 'last' ? (
                        <input
                          type="date"
                          aria-label={s.name + ' ' + k}
                          value={v}
                          onChange={(e) => {
                            if (e.target.value.length <= 10) patch({ [k]: e.target.value })
                          }}
                        />
                      ) : (
                        <select
                          aria-label={s.name + ' ' + k}
                          value={v}
                          onChange={(e) => patch({ [k]: e.target.value })}
                        >
                          {choices.map((x) => (
                            <option key={x}>{x}</option>
                          ))}
                        </select>
                      )}
                    </td>
                  )
                })}
                <td>
                  <div className="row tight">
                    <Icon label={'Plan ' + s.name} onClick={() => plan(g, s)}>
                      <CalendarPlus />
                    </Icon>
                    <Icon label={'Edit ' + s.name} onClick={edit}>
                      <Pencil />
                    </Icon>
                  </div>
                </td>
              </tr>
            )
          })}
        </tbody>
      </table>
    </div>
  )
}

export function GroupEditor({ topic }: { topic?: Topic }) {
  const { data } = useStore(),
    { close } = useNav(),
    [name, set] = useState(topic?.name || '')
  const idx = data.topics.findIndex((t) => t.id === topic?.id)
  return (
    <Sheet title={topic ? 'Edit topic' : 'Add topic'}>
      <form
        className="stack"
        onSubmit={(e) => {
          e.preventDefault()
          change('Topic saved', (d) => {
            if (topic) d.topics[idx].name = name.trim()
            else d.topics.push({ id: uid(), name: name.trim(), subs: [] })
          })
          close()
        }}
      >
        <Field label="Topic name">
          <input required value={name} onChange={(e) => set(e.target.value)} />
        </Field>
        {topic && (
          <>
            <div className="row">
              Position {idx + 1}
              <Order
                index={idx}
                length={data.topics.length}
                onMove={(i) => change('Topic reordered', (d) => reorder(d.topics, idx, i))}
              />
            </div>
            <button
              type="button"
              className="danger"
              onClick={() => {
                change('Topic and subtopics removed', (d) => {
                  d.topics.splice(idx, 1)
                  updateLinks(d, topic.id)
                })
                close()
              }}
            >
              <Trash2 />
              Delete topic and {topic.subs.length} subtopics
            </button>
            <small>Linked assignments stay on your calendar.</small>
          </>
        )}
        <Save disabled={!name.trim()} />
      </form>
    </Sheet>
  )
}
export function SubEditor({ group, sub }: { group: string; sub?: Sub }) {
  const { data } = useStore(),
    { close } = useNav()
  const [dest, pick] = useState(group),
    [s, set] = useState(sub || blankSub(''))
  const g = data.topics.find((t) => t.id === group)!,
    i = g.subs.findIndex((x) => x.id === s.id)
  return (
    <Sheet title={sub ? 'Edit subtopic' : 'Add subtopic'}>
      <form
        className="stack"
        onSubmit={(e) => {
          e.preventDefault()
          change('Subtopic saved', (d) => {
            const old = d.topics.find((t) => t.id === group)!.subs,
              target = d.topics.find((t) => t.id === dest)!.subs
            const item = { ...s, name: s.name.trim() }
            if (sub && dest === group) old[i] = item
            else {
              if (sub) {
                old.splice(i, 1)
                updateLinks(d, group, s.id, dest)
              }
              target.push(item)
            }
          })
          close()
        }}
      >
        <Field label="Subtopic name">
          <input required value={s.name} onChange={(e) => set({ ...s, name: e.target.value })} />
        </Field>
        <Field label="Parent topic">
          <select value={dest} onChange={(e) => pick(e.target.value)}>
            {data.topics.map((t) => (
              <option key={t.id} value={t.id}>
                {t.name}
              </option>
            ))}
          </select>
        </Field>
        <div className="fields">
          <Select
            label="Theory"
            value={s.theory}
            items={['Not started', 'Reading', 'Complete']}
            set={(v) => set({ ...s, theory: v as Sub['theory'] })}
          />
          <Select
            label="Preparation"
            value={s.status}
            items={['Not started', 'In progress', 'Needs review', 'Ready']}
            set={(v) => set({ ...s, status: v as Sub['status'] })}
          />
        </div>
        <Select
          label="Priority"
          value={s.priority}
          items={['Unset', 'Low', 'Medium', 'High']}
          set={(v) => set({ ...s, priority: v as Sub['priority'] })}
        />
        <div className="fields">
          <DateField
            label="Deadline"
            value={s.deadline}
            optional
            set={(deadline) => set({ ...s, deadline })}
          />
          <DateField
            label="Last reviewed"
            value={s.last}
            optional
            set={(last) => set({ ...s, last })}
          />
        </div>
        <Notes value={s.notes} set={(notes) => set({ ...s, notes })} />
        <Extra scope="Mastery" value={s.extra} set={(extra) => set({ ...s, extra })} />
        {sub && (
          <>
            <div className="row">
              Position {i + 1}
              <Order
                index={i}
                length={g.subs.length}
                onMove={(j) =>
                  change('Subtopic reordered', (d) =>
                    reorder(d.topics.find((x) => x.id === group)!.subs, i, j),
                  )
                }
              />
            </div>
            <button
              className="danger"
              type="button"
              onClick={() => {
                change('Subtopic removed', (d) => {
                  d.topics.find((t) => t.id === group)!.subs.splice(i, 1)
                  updateLinks(d, group, s.id)
                })
                close()
              }}
            >
              <Trash2 />
              Delete subtopic
            </button>
          </>
        )}
        <Save disabled={!s.name.trim()} />
      </form>
    </Sheet>
  )
}
