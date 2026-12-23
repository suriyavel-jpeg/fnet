import { useState } from 'react'
import { Plus, Trash2 } from 'lucide-react'
import { change, useStore } from './store'
import { uid, type Data } from './model'
import { Sheet, Icon, Field, Select, Order, reorder, useNav } from './ui'
type Column = Data['columns'][number]
type Scope = Column['scope']
export function FieldManager({ scope }: { scope: Scope }) {
  const { data } = useStore(),
    { close } = useNav()
  const [name, set] = useState(''),
    [kind, type] = useState<Column['kind']>('Text'),
    [choices, options] = useState('')
  const cols = data.columns.filter((x) => x.scope === scope)
  return (
    <Sheet title={scope + ' properties'}>
      <div className="stack">
        {scope === 'Mastery' && (
          <div className="row wrap">
            {['Status', 'Priority', 'Deadline', 'Theory', 'Last reviewed'].map((k) => (
              <label key={k} className="row">
                <input
                  type="checkbox"
                  checked={!data.hide.includes(k)}
                  onChange={() =>
                    change('Columns updated', (d) => {
                      d.hide = d.hide.includes(k) ? d.hide.filter((x) => x !== k) : [...d.hide, k]
                    })
                  }
                />
                {k}
              </label>
            ))}
          </div>
        )}
        {cols.map((c, i) => (
          <div key={c.id} className="row">
            <input
              type="checkbox"
              aria-label={'Show ' + c.name}
              checked={!c.hidden}
              onChange={() =>
                change(
                  'Visibility changed',
                  (d) => (d.columns.find((x) => x.id === c.id)!.hidden = !c.hidden),
                )
              }
            />
            <input
              aria-label={'Rename ' + c.name}
              defaultValue={c.name}
              onBlur={(e) => {
                if (e.target.value.trim())
                  change(
                    'Renamed',
                    (d) => (d.columns.find((x) => x.id === c.id)!.name = e.target.value.trim()),
                  )
              }}
            />
            <Order
              index={i}
              length={cols.length}
              onMove={(j) =>
                change('Property moved', (d) =>
                  reorder(
                    d.columns,
                    d.columns.findIndex((x) => x.id === c.id),
                    d.columns.findIndex((x) => x.id === cols[j].id),
                  ),
                )
              }
            />
            <Icon
              label={'Remove ' + c.name}
              onClick={() =>
                change(
                  'Property removed',
                  (d) => (d.columns = d.columns.filter((x) => x.id !== c.id)),
                )
              }
            >
              <Trash2 />
            </Icon>
          </div>
        ))}
        <form
          className="stack"
          onSubmit={(e) => {
            e.preventDefault()
            change('Property added', (d) =>
              d.columns.push({
                id: uid(),
                name: name.trim(),
                kind,
                scope,
                options: choices
                  .split(',')
                  .map((x) => x.trim())
                  .filter(Boolean),
                hidden: false,
              }),
            )
            set('')
            options('')
          }}
        >
          <Field label="Property name">
            <input
              value={name}
              onChange={(e) => set(e.target.value)}
              placeholder="Add your own column"
            />
          </Field>
          <Select
            label="Format"
            value={kind}
            set={(v) => type(v as Column['kind'])}
            items={['Text', 'Number', 'Date', 'Checkbox', 'Select']}
          />
          {kind === 'Select' && (
            <Field label="Options, separated by commas">
              <input value={choices} onChange={(e) => options(e.target.value)} />
            </Field>
          )}
          <button disabled={!name.trim() || (kind === 'Select' && !choices.trim())}>
            <Plus />
            Add property
          </button>
        </form>
        <button className="primary" onClick={close}>
          Done
        </button>
      </div>
    </Sheet>
  )
}
export function Value({
  col,
  value,
  set,
}: {
  col: Column
  value: string
  set: (v: string) => void
}) {
  return col.kind === 'Select' ? (
    <select aria-label={col.name} value={value || ''} onChange={(e) => set(e.target.value)}>
      <option value="">—</option>
      {col.options.map((s, i) => (
        <option key={i}>{s}</option>
      ))}
    </select>
  ) : col.kind === 'Checkbox' ? (
    <input
      type="checkbox"
      aria-label={col.name}
      checked={value === '1'}
      onChange={(e) => set(e.target.checked ? '1' : '')}
    />
  ) : (
    <input
      aria-label={col.name}
      type={col.kind.toLowerCase()}
      value={value || ''}
      onChange={(e) => set(e.target.value)}
    />
  )
}
export function Extra({
  scope,
  value,
  set,
}: {
  scope: Scope
  value: Record<string, string>
  set: (v: Record<string, string>) => void
}) {
  const { data } = useStore(),
    { open } = useNav()
  return (
    <>
      {data.columns
        .filter((c) => c.scope === scope && !c.hidden)
        .map((c) => (
          <Field label={c.name} key={c.id}>
            <Value col={c} value={value[c.id]} set={(v) => set({ ...value, [c.id]: v })} />
          </Field>
        ))}
      <button
        type="button"
        className="bare start accent"
        onClick={() => open({ kind: 'fields', scope })}
      >
        <Plus />
        Customize properties
      </button>
    </>
  )
}
