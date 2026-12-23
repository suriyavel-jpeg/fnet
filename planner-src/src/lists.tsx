import { useState } from 'react'
import { Plus, Search, X } from 'lucide-react'
import { change, useStore } from './store'
import { useNav, Sheet, Icon } from './ui'
import { fresh, type Task } from './model'
import { TaskRow, linkedName } from './tasks'
import { fmt } from './dates'
import { plain } from './notes'
export function Quick({ date = '', list = '' }: { date?: string; list?: string }) {
  const [text, set] = useState('')
  const lines = text
    .split('\n')
    .map((s) => s.trim())
    .filter(Boolean)
  return (
    <form
      className="quick row"
      onSubmit={(e) => {
        e.preventDefault()
        if (!lines.length) return
        change('Tasks added', (d) => {
          for (const title of lines) d.tasks.push(fresh(d.prefs, date, 'custom', { title, list }))
        })
        set('')
      }}
    >
      <Plus />
      <textarea
        rows={Math.min(6, Math.max(lines.length, 1))}
        aria-label="Quick add"
        placeholder="Add a task"
        value={text}
        onChange={(e) => set(e.target.value)}
        onKeyDown={(e) => {
          if (e.key === 'Enter' && !e.shiftKey && !e.nativeEvent.isComposing) {
            e.preventDefault()
            e.currentTarget.form?.requestSubmit()
          }
        }}
      />
      <button className="bare accent" disabled={!lines.length}>
        {lines.length > 1 ? 'Add ' + lines.length : 'Add'}
      </button>
    </form>
  )
}
export function Rows({ tasks, dates = false }: { tasks: Task[]; dates?: boolean }) {
  const done = tasks.filter((t) => t.done)
  const row = (t: Task) => (
    <div key={t.id} className="rowitem">
      {dates && t.date && <small>{fmt(t.date)}</small>}
      <TaskRow t={t} tasks={tasks} />
    </div>
  )
  return (
    <>
      {tasks.filter((t) => !t.done).map(row)}
      {!!done.length && (
        <details>
          <summary>Completed ({done.length})</summary>
          {done.map(row)}
        </details>
      )}
    </>
  )
}
export function TaskList() {
  const { data } = useStore(),
    { open } = useNav()
  const [selected, select] = useState('all'),
    [name, set] = useState(''),
    [search, find] = useState('')
  const lists = [...new Set([...data.lists, ...data.tasks.map((t) => t.list)])].filter(Boolean)
  const list = selected.startsWith('#') ? selected.slice(1) : ''
  const tasks = data.tasks.filter(
    (t) =>
      (selected === 'all' ||
        (selected === 'pending' && !t.date) ||
        (selected === 'star' && t.star) ||
        (selected === 'inbox' && !t.list) ||
        (list && t.list === list)) &&
      matches(t, search),
  )
  return (
    <>
      <div className="pagehead">
        <h1 className="grow">Tasks</h1>
        <button onClick={() => open({ kind: 'fields', scope: 'Tasks' })}>Properties</button>
        <button
          className="primary"
          onClick={() => open({ kind: 'task', task: fresh(data.prefs, '', 'custom', { list }) })}
        >
          <Plus />
          New task
        </button>
      </div>
      <div className="layout">
        <aside className="stack small">
          <h2>My lists</h2>
          {[
            ['all', 'All tasks'],
            ['pending', 'Unscheduled'],
            ['inbox', 'Inbox'],
            ['star', 'Starred'],
            ...lists.map((x) => ['#' + x, x]),
          ].map(([key, label]) => (
            <button
              key={key}
              className="bare start"
              aria-pressed={selected === key}
              onClick={() => select(key)}
            >
              {label}
            </button>
          ))}
          <form
            className="row tight"
            onSubmit={(e) => {
              e.preventDefault()
              if (!name.trim()) return
              const next = name.trim()
              change('List added', (d) => {
                if (!d.lists.includes(next)) d.lists.push(next)
              })
              select('#' + next)
              set('')
            }}
          >
            <input
              aria-label="New list"
              placeholder="New list"
              value={name}
              onChange={(e) => set(e.target.value)}
            />
            <Icon label="Add list" type="submit">
              <Plus />
            </Icon>
          </form>
          {list && (
            <button
              className="bare"
              onClick={() => {
                change('List removed, tasks kept', (d) => {
                  d.lists = d.lists.filter((x) => x !== list)
                  d.tasks.forEach((t) => {
                    if (t.list === list) t.list = ''
                  })
                })
                select('all')
              }}
            >
              <X />
              Remove list
            </button>
          )}
        </aside>
        <section>
          <input
            type="search"
            aria-label="Filter tasks"
            placeholder="Filter tasks and notes"
            value={search}
            onChange={(e) => find(e.target.value)}
          />
          <Quick list={list} />
          <Rows tasks={tasks} dates />
          {!tasks.length && <p className="hint">No tasks in this view.</p>}
        </section>
      </div>
    </>
  )
}
function matches(t: Task, q: string) {
  return [t.title, t.list, t.tutor, plain(t.notes), ...t.steps.map((s) => s.text)]
    .join(' ')
    .toLowerCase()
    .includes(q.toLowerCase())
}
export function Finder() {
  const { data } = useStore(),
    { open } = useNav(),
    [q, set] = useState('')
  return (
    <Sheet title="Search planner">
      <div className="stack small">
        <div className="row">
          <Search />
          <input
            autoFocus
            type="search"
            placeholder="Tasks, topics, sessions, notes"
            value={q}
            onChange={(e) => set(e.target.value)}
          />
        </div>
        {data.tasks
          .filter(
            (t) => matches(t, q) || linkedName(data, t).toLowerCase().includes(q.toLowerCase()),
          )
          .map((t) => (
            <button
              className="bare start"
              key={t.id}
              onClick={() => open({ kind: 'task', task: t })}
            >
              {t.title} · {t.date || 'Inbox'}
            </button>
          ))}
        {data.topics.flatMap((g) =>
          g.subs
            .filter((s) =>
              (g.name + s.name + plain(s.notes)).toLowerCase().includes(q.toLowerCase()),
            )
            .map((s) => (
              <button
                className="bare start"
                key={s.id}
                onClick={() => open({ kind: 'sub', sub: s, group: g.id })}
              >
                {g.name} · {s.name}
              </button>
            )),
        )}
      </div>
    </Sheet>
  )
}
