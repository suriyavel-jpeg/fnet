import { useState } from 'react'
import { Download, Undo2 } from 'lucide-react'
import { migrate, initial, type Data, type View } from './model'
import { backup, change, useStore, replace, undo } from './store'
import { Rows } from './lists'
import { useNav, Sheet, Field, Select, DateField, Num, Save } from './ui'
export function Settings() {
  const { data, undoLabel } = useStore(),
    { open } = useNav(),
    p = data.prefs
  const [error, warn] = useState('')
  const undated = data.tasks.filter((t) => !t.date)
  function update(values: Partial<Data['prefs']>) {
    change('Preferences saved', (d) => Object.assign(d.prefs, values), true)
  }
  async function read(file: File) {
    warn('')
    try {
      const next = migrate(JSON.parse(await file.text()))
      open({ kind: 'restore', data: next })
    } catch (e) {
      warn(
        e instanceof SyntaxError
          ? 'This file is not valid JSON. Your plan is unchanged.'
          : (e as Error).message + ' Your plan is unchanged.',
      )
    }
  }
  return (
    <>
      <div className="pagehead">
        <h1 className="grow">Settings</h1>
        <button disabled={!undoLabel} onClick={undo}>
          <Undo2 />
          Undo last change
        </button>
      </div>
      <div className="settings">
        <div className="stack">
          <section className="panel stack">
            <h2>Preferences</h2>
            <DateField
              label="F=ma exam date"
              value={p.exam}
              set={(exam) => {
                if (/^\d{4}-/.test(exam)) update({ exam })
              }}
            />
            <div className="fields">
              <Select
                label="Calendar view"
                items={['Month', 'Week', 'Day', 'Agenda']}
                value={p.view}
                set={(v) => update({ view: v as View })}
              />
              <Select
                label="Week starts on"
                items={['Monday', 'Sunday']}
                value={p.sunday ? 'Sunday' : 'Monday'}
                set={(v) => update({ sunday: v === 'Sunday' })}
              />
            </div>
            <Select
              label="Appearance"
              items={['Light', 'Dark', 'System']}
              value={p.theme}
              set={(v) => update({ theme: v as typeof p.theme })}
            />
          </section>
          <Defaults key={p.minutes} />
          {undated.length > 0 && (
            <section className="panel stack">
              <h2>Tasks without a date</h2>
              <small>Open a task and pick a date to put it on the calendar.</small>
              <Rows tasks={undated} />
            </section>
          )}
        </div>
        <div className="stack">
          <section className="panel stack">
            <h2>Backup & restore</h2>
            <p>
              Saved in this browser only. Export before switching browsers or clearing site data.
              Keep backups private, including your notes.
            </p>
            <button onClick={backup}>
              <Download />
              Export JSON backup
            </button>
            <Field label="Import JSON backup">
              <input
                type="file"
                accept=".json,application/json"
                onChange={(e) => {
                  const file = e.target.files?.[0]
                  if (file) read(file)
                  e.target.value = ''
                }}
              />
            </Field>
            {error && <p role="alert">{error}</p>}
            <button className="danger" onClick={() => open({ kind: 'restore' })}>
              Reset planner
            </button>
          </section>
        </div>
      </div>
    </>
  )
}
function Defaults() {
  const {
    data: { prefs: p },
  } = useStore()
  const [minutes, M] = useState<number | null>(p.minutes)
  return (
    <form
      className="panel stack"
      onSubmit={(e) => {
        e.preventDefault()
        change('Default saved', (d) => Object.assign(d.prefs, { minutes }))
      }}
    >
      <h2>New tasks</h2>
      <small>Existing tasks keep their own length.</small>
      <Num label="Default minutes" value={minutes} set={M} required />
      <button>Save default</button>
    </form>
  )
}
export function Restore({ data }: { data?: Data }) {
  const { close, go } = useNav()
  return (
    <Sheet title={data ? 'Restore backup?' : 'Reset planner?'}>
      <div className="stack">
        <p>
          {data
            ? 'Validated ' +
              data.tasks.length +
              ' assignments and ' +
              data.topics.length +
              ' topic groups. '
            : 'This will restore the original settings and empty schedule. '}
          Your entire current plan, including notes, will be replaced. Export a copy first to keep
          it.
        </p>
        <button onClick={backup}>
          <Download />
          Export current plan
        </button>
        <div className="row wrap">
          <button onClick={close}>Cancel</button>
          <button
            className="danger"
            onClick={() => {
              replace(data || initial(), data ? 'Backup restored' : 'Planner reset')
              close()
              go('Calendar')
            }}
          >
            {data ? 'Replace with backup' : 'Reset all data'}
          </button>
        </div>
      </div>
    </Sheet>
  )
}
export function ExamDate() {
  const { data } = useStore(),
    { close } = useNav(),
    [exam, pick] = useState(data.prefs.exam)
  return (
    <Sheet title="Exam date">
      <form
        className="stack"
        onSubmit={(e) => {
          e.preventDefault()
          change('Exam date updated', (d) => (d.prefs.exam = exam))
          close()
        }}
      >
        <DateField label="F=ma exam date" value={exam} set={pick} />
        <Save />
      </form>
    </Sheet>
  )
}
