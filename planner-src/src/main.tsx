import { useEffect, useState } from 'react'
import { createRoot } from 'react-dom/client'
import { Settings as Gear, Search, Undo2, Redo2 } from 'lucide-react'
import { TaskList, Finder } from './lists'
import { FieldManager } from './fields'
import { iso } from './dates'
import { start, useStore, undo, backup, redo } from './store'
import { Nav, Sheet, Icon, type Panel, type Page } from './ui'
import { Today } from './day'
import { Calendar, Preply, CopyRange } from './calendar'
import { TaskEditor, Papers } from './tasks'
import { Mastery, GroupEditor, SubEditor } from './topics'
import { Templates, TemplateEditor, TargetEditor, AssignDates } from './planning'
import { Settings, ExamDate, Restore } from './settings'
import './style.css'

const pages: Page[] = ['Today', 'Calendar', 'Tasks', 'Mastery', 'Preply', 'Settings']
const hash = (p: Page) => p.toLowerCase().replace(' ', '-')
const current = () => pages.find((k) => hash(k) === location.hash.slice(1)) || 'Today'
function Editor({ panel: p }: { panel: Panel }) {
  switch (p.kind) {
    case 'copyRange':
      return <CopyRange {...p} />
    case 'task':
      return <TaskEditor {...p} />
    case 'dates':
      return <AssignDates {...p} />
    case 'fields':
      return <FieldManager scope={p.scope} />
    case 'search':
      return <Finder />
    case 'papers':
      return <Papers />
    case 'templates':
      return (
        <Sheet title="Daily templates">
          <Templates date={p.date} />
        </Sheet>
      )
    case 'template':
      return <TemplateEditor id={p.id} />
    case 'targets':
      return <TargetEditor date={p.date} />
    case 'group':
      return <GroupEditor topic={p.topic} />
    case 'sub':
      return <SubEditor {...p} />
    case 'examDate':
      return <ExamDate />
    case 'restore':
      return <Restore data={p.data} />
  }
}
function App() {
  const { data, fault, notice, pending, undoLabel, canRedo, sync } = useStore()
  const [page, set] = useState<Page>(() => (location.hash ? current() : data.prefs.start)),
    [today, tick] = useState(iso()),
    [date, pick] = useState(today),
    [stack, panels] = useState<Panel[]>([])
  const [dark, mode] = useState(matchMedia('(prefers-color-scheme:dark)').matches)
  function open(p: Panel) {
    panels((items) => [...items, p])
  }
  function close() {
    panels((items) => items.slice(0, -1))
  }
  function go(p: Page, d?: string) {
    if (d || p === 'Today') pick(d || iso())
    set(p)
    location.hash = hash(p)
    panels([])
    window.scrollTo(0, 0)
  }
  useEffect(() => {
    const media = matchMedia('(prefers-color-scheme:dark)'),
      change = () => mode(media.matches)
    const route = () => {
      set(current())
      panels([])
      window.scrollTo(0, 0)
    }
    const keys = (e: KeyboardEvent) => {
      if (
        (e.ctrlKey || e.metaKey) &&
        e.key.toLowerCase() === 'k' &&
        !document.querySelector('dialog[open]')
      ) {
        e.preventDefault()
        open({ kind: 'search' })
        return
      }
      if (
        (e.ctrlKey || e.metaKey) &&
        e.key.toLowerCase() === 'z' &&
        !document.querySelector('dialog[open]') &&
        !(e.target as Element)?.closest('input,textarea,select,[contenteditable]')
      ) {
        e.preventDefault()
        e.shiftKey ? redo() : undo()
      }
    }
    const check = () => {
      const day = iso()
      if (day !== today) {
        tick(day)
        pick((old) => (old === today ? day : old))
      }
    }
    const timer = setInterval(check, 15000)
    document.addEventListener('visibilitychange', check)
    window.addEventListener('hashchange', route)
    window.addEventListener('keydown', keys)
    media.addEventListener('change', change)
    return () => {
      clearInterval(timer)
      document.removeEventListener('visibilitychange', check)
      window.removeEventListener('hashchange', route)
      window.removeEventListener('keydown', keys)
      media.removeEventListener('change', change)
    }
  }, [today])
  useEffect(() => {
    document.documentElement.dataset.theme =
      data.prefs.theme === 'System' ? (dark ? 'Dark' : 'Light') : data.prefs.theme
  }, [data.prefs.theme, dark])
  useEffect(() => {
    document.title = page + ' · F=ma Planner'
  }, [page])
  return (
    <Nav.Provider value={{ open, close, go, today }}>
      <a
        href="#content"
        className="skip"
        onClick={(e) => {
          e.preventDefault()
          document.getElementById('content')?.focus()
        }}
      >
        Skip navigation
      </a>
      <header className="top">
        <a className="logo" href="../#home">
          <span className="mark" />
          fnet
        </a>
        <nav className="nav" aria-label="Main">
          <a href="../#learn">Learn</a>
          <a href="../#practice">Practice</a>
          <a href="#today" onClick={() => go('Today')} aria-current="page">
            Planner
          </a>
          <a href="../#errors">More</a>
        </nav>
        <span className="grow" />
        <small className="storage">
          {fault
            ? 'Save failed'
            : pending
              ? 'Saving…'
              : sync
                ? 'Saved locally · Sync on'
                : 'Saved locally'}
        </small>
        <Icon label="Search planner" onClick={() => open({ kind: 'search' })}>
          <Search />
        </Icon>
        <Icon label="Settings" onClick={() => go('Settings')}>
          <Gear />
        </Icon>
      </header>
      <div className="shell">
        <main id="content" tabIndex={-1}>
          <nav className="sub" aria-label="Planner">
            {pages.slice(0, -1).map((p) => (
              <a
                href={'#' + hash(p)}
                key={p}
                onClick={(e) => {
                  e.preventDefault()
                  go(p)
                }}
                aria-current={p === page ? 'page' : undefined}
              >
                {p}
              </a>
            ))}
            <span className="grow" />
            <Icon label="Undo" onClick={undo} disabled={!undoLabel}>
              <Undo2 />
            </Icon>
            <Icon label="Redo" onClick={redo} disabled={!canRedo}>
              <Redo2 />
            </Icon>
          </nav>
          <div className="body">
            {fault && (
              <div className="panel" role="alert">
                {fault}
                <button onClick={backup}>Export backup</button>
              </div>
            )}
            {page === 'Today' ? (
              <Today date={date} pick={pick} />
            ) : page === 'Calendar' ? (
              <Calendar date={date} pick={pick} />
            ) : page === 'Tasks' ? (
              <TaskList />
            ) : page === 'Mastery' ? (
              <Mastery />
            ) : page === 'Preply' ? (
              <Preply />
            ) : (
              <Settings key={data.version} />
            )}
          </div>
        </main>
      </div>
      <div role="status" className={'feedback ' + (!notice || stack.length ? 'hide' : '')}>
        {notice}
        {undoLabel && (
          <button className="bare" onClick={undo}>
            Undo
          </button>
        )}
      </div>
      {stack.map((p, i) => (
        <Editor key={i + p.kind + ('task' in p ? p.task.id : '')} panel={p} />
      ))}
    </Nav.Provider>
  )
}
const root = createRoot(document.getElementById('root')!)
start()
  .then(() => root.render(<App />))
  .catch((e) =>
    root.render(
      <main role="alert">
        <h1>Couldn’t open your planner</h1>
        <p>
          {e.message} Check that this browser allows site storage and reload. Existing data has not
          been replaced.
        </p>
      </main>,
    ),
  )

const url = new URL('../js/cursor.js', document.baseURI).href
import(/* @vite-ignore */ url).then((mod) => mod.cursor()).catch(() => {})
