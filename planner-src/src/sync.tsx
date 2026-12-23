import { useState, useEffect } from 'react'
import { useStore, change, setSync } from './store'
import { useNav, Icon } from './ui'
import { fresh } from './model'
import { performancePlan, type Question } from './performance'
import { X, Plus } from 'lucide-react'
export function SyncControl() {
  const { sync } = useStore()
  return (
    <label className="row synclabel">
      <input
        type="checkbox"
        role="switch"
        checked={sync}
        onChange={(e) => setSync(e.target.checked)}
      />
      Performance sync
    </label>
  )
}
export function Adaptive({ date }: { date: string }) {
  const { data, sync } = useStore(),
    { open } = useNav()
  const [rows, set] = useState<ReturnType<typeof performancePlan>>([]),
    [status, msg] = useState('Loading practice results…')
  useEffect(() => {
    if (!sync) {
      set([])
      return
    }
    msg('Loading practice results…')
    let active = true,
      index: Question[] = []
    function update() {
      if (!active || !index.length) return
      try {
        const raw = JSON.parse(localStorage.getItem('fnet.v1') || '{}')
        const prepared = performancePlan(index, raw.attempts || [])
        set(prepared)
        msg(
          !prepared.length
            ? 'Complete a question in Fnet Practice to see review ideas.'
            : prepared.every((r) => !r.unresolved.length)
              ? 'No unresolved questions in your latest attempts.'
              : '',
        )
      } catch {
        set([])
        msg('Unable to read practice history in this browser.')
      }
    }
    function listen(e: StorageEvent) {
      if (!e.key || e.key === 'fnet.v1') update()
    }
    fetch('../data/index.json')
      .then((r) => r.json())
      .then(({ q }) => {
        if (!Array.isArray(q) || !q.length) throw Error()
        index = q
        update()
      })
      .catch(() => {
        if (active) msg('Question index unavailable. Your plan is unchanged.')
      })
    window.addEventListener('storage', listen)
    window.addEventListener('pageshow', update)
    window.addEventListener('focus', update)
    return () => {
      active = false
      window.removeEventListener('storage', listen)
      window.removeEventListener('focus', update)
      window.removeEventListener('pageshow', update)
    }
  }, [sync])
  const ideas = rows.filter(
    (x) =>
      x.unresolved.length &&
      !data.hidden.includes(x.key) &&
      !data.tasks.some((t) => t.syncKey === x.key),
  )
  return (
    <section className="syncbox">
      <SyncControl />
      {!sync ? (
        <small>Suggest reviews from Fnet results in this browser. Your plan stays separate.</small>
      ) : (
        <>
          <small>
            Based on the latest attempt for each question, including skips. Switch off to hide Sync
            tasks. Your own tasks stay put. Drafts allow 3 minutes per question.
          </small>
          {status && <p>{status}</p>}
          {data.prefs.tips ? (
            ideas.map((x) => (
              <div className="idea" key={x.key}>
                <div className="row">
                  <strong className="grow">{x.name}</strong>
                  <Icon
                    label={'Dismiss ' + x.name}
                    onClick={() => change('Idea dismissed', (d) => d.hidden.push(x.key))}
                  >
                    <X />
                  </Icon>
                </div>
                <small>
                  {x.unresolved.length} of {x.n} still to solve · {x.concept}
                </small>
                <div className="row wrap">
                  <button
                    className="bare accent"
                    onClick={() =>
                      open({
                        kind: 'task',
                        task: fresh(data.prefs, date, 'retry', {
                          syncKey: x.key,
                          title: 'Reattempt · ' + x.name,
                          min: x.unresolved.length,
                          minutes: 3 * x.unresolved.length,
                          topic: data.topics.find((t) => t.name === x.name)?.id || '',
                          notes:
                            'Fnet questions\n' +
                            x.unresolved.join(', ') +
                            '\n' +
                            new URL('../#errors', location.href).href,
                        }),
                      })
                    }
                  >
                    <Plus />
                    Plan review
                  </button>
                  <a href={'../#practice-' + x.code}>Practice</a>
                </div>
              </div>
            ))
          ) : (
            <small>Suggestions disabled in Settings.</small>
          )}
          {!ideas.length && !status && data.prefs.tips && (
            <small>All current ideas are scheduled or dismissed.</small>
          )}
          <a href="../#errors">Open error log</a>
        </>
      )}
    </section>
  )
}
