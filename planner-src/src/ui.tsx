import { createContext, useContext, useEffect, useRef, useState, type ReactNode } from 'react'
import {
  X,
  Plus,
  ChevronUp,
  ChevronDown,
  BookOpen,
  GraduationCap,
  ClipboardList,
  RotateCcw,
  Timer,
  NotebookPen,
  Crosshair,
  Layers,
  Files,
  BookMarked,
  PenLine,
  ListChecks,
  MessagesSquare,
  SquareCheckBig,
} from 'lucide-react'
import {
  kinds,
  type Kind,
  type Task,
  type Topic,
  type Sub,
  type Template,
  type Data,
} from './model'
import { iso, fmt } from './dates'
export type Panel =
  | { kind: 'copyRange'; tasks: Task[]; date: string }
  | { kind: 'task'; task: Task; template?: string }
  | { kind: 'group'; topic?: Topic }
  | { kind: 'sub'; group: string; sub?: Sub }
  | { kind: 'dates'; item: Task | Template; move?: boolean; date: string }
  | { kind: 'templates'; date: string }
  | { kind: 'template'; id?: string }
  | { kind: 'papers' }
  | { kind: 'targets'; date: string }
  | { kind: 'search' }
  | { kind: 'fields'; scope: 'Tasks' | 'Mastery' }
  | { kind: 'restore'; data?: Data }
  | { kind: 'examDate' }

export type Page = 'Today' | 'Calendar' | 'Mastery' | 'Tasks' | 'Preply' | 'Settings'
export const Nav = createContext({
  open: (_p: Panel) => {},
  close: () => {},
  go: (_p: Page, _d?: string) => {},
  today: iso(),
})
export const useNav = () => useContext(Nav)
export function Sheet({
  title,
  children,
  wide = false,
}: {
  title: string
  children: ReactNode
  wide?: boolean
}) {
  const ref = useRef<HTMLDialogElement>(null),
    { close } = useNav()
  useEffect(() => {
    const el = ref.current!
    el.showModal()
    el.scrollTop = 0
    return () => el.close()
  }, [])
  return (
    <dialog
      ref={ref}
      aria-label={title}
      onCancel={(e) => {
        e.preventDefault()
        close()
      }}
      className={wide ? 'wide' : ''}
    >
      <header className="row">
        <h2 className="grow">{title}</h2>
        <Icon label="Close" onClick={close}>
          <X />
        </Icon>
      </header>
      <div className="sheet">{children}</div>
    </dialog>
  )
}
export function Icon({
  label,
  children,
  ...props
}: { label: string; children: ReactNode } & React.ButtonHTMLAttributes<HTMLButtonElement>) {
  return (
    <button
      type="button"
      title={label}
      aria-label={label}
      {...props}
      className={'icon ' + (props.className || '')}
    >
      {children}
    </button>
  )
}
export function Order({
  index,
  length,
  onMove,
}: {
  index: number
  length: number
  onMove: (i: number) => void
}) {
  return (
    <span className="row tight">
      <Icon label="Move up" disabled={!index} onClick={() => onMove(index - 1)}>
        <ChevronUp />
      </Icon>
      <Icon label="Move down" disabled={index === length - 1} onClick={() => onMove(index + 1)}>
        <ChevronDown />
      </Icon>
    </span>
  )
}
export function reorder<T>(items: T[], from: number, to: number) {
  items.splice(to, 0, items.splice(from, 1)[0])
}
export function Field({ label, children }: { label: string; children: ReactNode }) {
  return (
    <label className="field">
      <span>{label}</span>
      {children}
    </label>
  )
}
export function Num({
  label,
  value,
  set,
  min = 0,
  max = 99999,
  required = false,
  placeholder,
}: {
  label: string
  value: number | null
  set: (v: number | null) => void
  min?: number
  max?: number
  required?: boolean
  placeholder?: string
}) {
  return (
    <Field label={label}>
      <input
        type="number"
        inputMode="numeric"
        min={min}
        max={max}
        step="1"
        value={value ?? ''}
        required={required}
        placeholder={placeholder}
        onChange={(e) => set(e.target.value === '' ? null : Number(e.target.value))}
      />
    </Field>
  )
}
export function Select({
  label,
  items,
  value,
  set,
}: {
  label: string
  items: readonly string[]
  value: string
  set: (v: string) => void
}) {
  return (
    <Field label={label}>
      <select value={value} onChange={(e) => set(e.target.value)}>
        {items.map((v) => (
          <option key={v}>{v}</option>
        ))}
      </select>
    </Field>
  )
}
export function DateField({
  label = 'Date',
  value,
  set,
  optional = false,
}: {
  label?: string
  value: string
  set: (v: string) => void
  optional?: boolean
}) {
  return (
    <Field label={label}>
      <input
        type="date"
        min="1000-01-01"
        max="9999-12-31"
        required={!optional}
        value={value}
        onChange={(e) => {
          const d = e.target.value
          if (!d || /^\d{4}-/.test(d)) set(d)
        }}
      />
    </Field>
  )
}
export function Dates({ dates, set }: { dates: string[]; set: (v: string[]) => void }) {
  const [value, pick] = useState('')
  return (
    <div className="stack small">
      <div className="row end">
        <DateField label="Additional date" value={value} set={pick} optional />
        <button
          disabled={!value || dates.includes(value)}
          type="button"
          onClick={() => {
            set([...dates, value])
            pick('')
          }}
        >
          <Plus />
          Include
        </button>
      </div>
      <div className="row wrap">
        {dates.map((d) => (
          <button
            type="button"
            key={d}
            onClick={() => set(dates.filter((x) => x !== d))}
            aria-label={'Remove ' + d}
          >
            {fmt(d, { dateStyle: 'medium' })}
            <X />
          </button>
        ))}
      </div>
    </div>
  )
}
const icons = {
  hrk: BookOpen,
  learn: BookMarked,
  practice: Crosshair,
  errors: ListChecks,
  retry: RotateCcw,
  mixed: Layers,
  exam: Timer,
  review: ClipboardList,
  session: GraduationCap,
  prep: MessagesSquare,
  follow: SquareCheckBig,
  general: Files,
  morin: NotebookPen,
  custom: PenLine,
}
export function Badge({ type }: { type: Kind }) {
  const Symbol = icons[type]
  return (
    <span className={'badge ' + type} title={kinds[type]}>
      <Symbol />
    </span>
  )
}
export function Save({
  children = 'Save changes',
  disabled = false,
}: {
  children?: ReactNode
  disabled?: boolean
}) {
  return (
    <footer>
      <button className="primary" disabled={disabled}>
        {children}
      </button>
    </footer>
  )
}
export function External({ url, children }: { url: string; children: ReactNode }) {
  return (
    <a href={url} target="_blank" rel="noopener noreferrer">
      {children}
    </a>
  )
}
