import { useState } from 'react'
import { Plus } from 'lucide-react'
import { change } from './store'
import { fresh, type Task } from './model'
import { TaskRow } from './tasks'
import { fmt } from './dates'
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
