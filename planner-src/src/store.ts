import { visibleTasks } from './performance'
import { openDB } from 'idb'
import { useSyncExternalStore } from 'react'
import { initial, migrate, uid, type Data } from './model'

const db = openDB('fma-preparation', 1, {
  upgrade(db) {
    db.createObjectStore('plans')
  },
})
const syncPref = 'fnet.planner.sync'
function getSync() {
  try {
    return localStorage.getItem(syncPref) === 'on'
  } catch {
    return false
  }
}
let sync = getSync()
export function setSync(value: boolean) {
  sync = value
  try {
    localStorage.setItem(syncPref, value ? 'on' : 'off')
  } catch {
    flash('Preference applies to this tab only')
  }
  emit()
}
window.addEventListener('storage', (e) => {
  if (e.key === syncPref || !e.key) {
    sync = getSync()
    emit()
  }
})
let revision: string | undefined
let saving = Promise.resolve(),
  state: Data,
  notice = '',
  fault = '',
  pending = 0
const future: Data[] = []
let history: { before: Data; label: string; at: number }[] = []
let listeners = new Set<() => void>()
function snapshot() {
  return {
    canRedo: !!future.length,
    sync,
    data: !state || sync ? state : { ...state, tasks: visibleTasks(state.tasks, sync) },
    notice,
    fault,
    pending,
    undoLabel: history.at(-1)?.label,
  }
}
let snap = snapshot()
function emit() {
  snap = snapshot()
  listeners.forEach((fn) => fn())
}
export function useStore() {
  return useSyncExternalStore(
    (fn) => {
      listeners.add(fn)
      return () => {
        listeners.delete(fn)
      }
    },
    () => snap,
  )
}
export async function start() {
  const stored = await (await db).get('plans', 'current')
  state = stored ? migrate(stored.data) : initial()
  revision = stored?.revision
  if (!stored) persist()
  emit()
}
let timer: number
export function flash(msg: string) {
  notice = msg
  clearTimeout(timer)
  timer = window.setTimeout(() => {
    notice = ''
    emit()
  }, 5000)
  emit()
}
function persist() {
  const next = state
  pending++
  saving = saving
    .then(async () => {
      if (fault) return
      const tx = (await db).transaction('plans', 'readwrite')
      const stored = await tx.store.get('current')
      if (stored?.revision !== revision) {
        await tx.done
        throw Error(
          'Another tab saved changes. Export this copy, then reload to see the saved plan.',
        )
      }
      const token = uid()
      await tx.store.put({ revision: token, data: next }, 'current')
      await tx.done
      revision = token
    })
    .catch((e) => {
      fault = 'Saving stopped. ' + e.message + ' Export a backup before leaving.'
    })
    .finally(() => {
      pending--
      emit()
    })
}
function commit(next: Data, label: string, quiet = false) {
  if (!(quiet && history.at(-1)?.label === label && Date.now() - history.at(-1)!.at < 1500)) {
    history.push({ before: state, label, at: Date.now() })
    if (history.length > 25) history.shift()
  }
  future.length = 0
  state = next
  persist()
  if (quiet) {
    notice = ''
    emit()
  } else flash(label)
}
export function change(label: string, fn: (d: Data) => void, quiet = false) {
  const draft = structuredClone(state)
  fn(draft)
  commit(draft, label, quiet)
}
export function replace(next: Data, label: string) {
  commit(migrate(next), label)
}
export function undo() {
  const item = history.pop()
  if (item) {
    future.push(state)
    state = item.before
    persist()
    flash('Undone')
  }
}
export function redo() {
  const next = future.pop()
  if (next) {
    history.push({ before: state, label: 'Redo', at: Date.now() })
    state = next
    persist()
    flash('Redone')
  }
}
export function backup() {
  const url = URL.createObjectURL(
    new Blob([JSON.stringify(state, null, 2)], { type: 'application/json' }),
  )
  const a = document.createElement('a')
  a.href = url
  a.download = 'fma-backup-' + new Date().toISOString().replace(/[:.]/g, '-') + '.json'
  a.click()
  setTimeout(() => URL.revokeObjectURL(url), 10000)
}
window.addEventListener('beforeunload', (e) => {
  if (pending || fault) {
    e.preventDefault()
    e.returnValue = true
  }
})
