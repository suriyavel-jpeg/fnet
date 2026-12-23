import { SyncControl } from './sync'
import { useState } from 'react'
import { Download, Undo2 } from 'lucide-react'
import { migrate, initial, type Data, type View } from './model'
import { backup, change, useStore, replace, undo, setSync } from './store'
import { useNav, Sheet, Field, Select, DateField, Num, Save } from './ui'
import { Templates } from './planning'
export function Settings() {
  const { data, undoLabel } = useStore(),
    { open } = useNav(),
    p = data.prefs
  const [error, warn] = useState('')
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
            <SyncControl />
            <Select
              label="Start page"
              value={p.start}
              items={['Today', 'Calendar', 'Tasks']}
              set={(start) => update({ start: start as typeof p.start })}
            />
            <button onClick={() => open({ kind: 'fields', scope: 'Tasks' })}>
              Task properties
            </button>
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
            <label className="row">
              <input
                type="checkbox"
                checked={p.tips}
                onChange={(e) => update({ tips: e.target.checked })}
              />
              Show optional suggestions
            </label>
            <small>
              Show review ideas when sync is on, plus missing agendas and exam reviews within seven
              days.
            </small>
            {data.hidden.length > 0 && (
              <button onClick={() => change('Suggestions restored', (d) => (d.hidden = []))}>
                Restore dismissed suggestions
              </button>
            )}
          </section>
          <Defaults key={[p.minutes, p.retry, p.stretch, p.min].join(':')} />
        </div>
        <div className="stack">
          <section className="panel stack">
            <h2>Daily templates</h2>
            <Templates />
          </section>
          <section className="panel stack">
            <h2>Backup & restore</h2>
            <p>
              Saved in this browser only. Data won’t sync across devices. Export before switching
              browsers or clearing site data. Keep backups private, including your tutoring notes.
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
  const [minutes, M] = useState<number | null>(p.minutes),
    [min, N] = useState<number | null>(p.min),
    [stretch, S] = useState(p.stretch),
    [retry, R] = useState<number | null>(p.retry)
  const invalid = stretch !== null && min !== null && min > stretch
  return (
    <form
      className="panel stack"
      onSubmit={(e) => {
        e.preventDefault()
        change('Defaults saved', (d) => Object.assign(d.prefs, { minutes, min, stretch, retry }))
      }}
    >
      <h2>Assignment defaults</h2>
      <small>
        Used for new study assignments. Templates and existing tasks keep their own targets.
      </small>
      <div className="fields">
        <Num label="Minutes" value={minutes} set={M} required />
        <Num label="Reattempts" value={retry} set={R} required />
      </div>
      <div className="fields">
        <Num label="Minimum problems" value={min} set={N} required />
        <Num label="Stretch problems" value={stretch} set={S} />
      </div>
      {invalid && <p role="alert">Stretch must be at least the minimum.</p>}
      <button disabled={invalid}>Save defaults</button>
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
          Your entire current plan, including reflections, will be replaced. Export a copy first to
          keep it.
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
              if (!data) setSync(false)
              replace(data || initial(), data ? 'Backup restored' : 'Planner reset')
              close()
              go('Today')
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
