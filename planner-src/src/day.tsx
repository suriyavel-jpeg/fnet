import { ChevronLeft, ChevronRight, Plus, SlidersHorizontal, Layers, Flag, X } from 'lucide-react'
import { fresh, stats, blankDay, type Task } from './model'
import { month, add, fmt, duration, diff, full, span, time } from './dates'
import { change, useStore } from './store'
import { useNav, Icon } from './ui'
import { follow } from './tasks'
import { deadlines } from './topics'
import { Adaptive } from './sync'
import { Quick, Rows } from './lists'
import { Notes } from './notes'
export type DateProps = { date: string; pick: (v: string) => void }
export function AddButtons({ date }: { date: string }) {
  const { data } = useStore(),
    { open } = useNav()
  return (
    <div className="row wrap">
      <button onClick={() => open({ kind: 'templates', date })}>
        <Layers />
        Templates
      </button>
      <button
        className="primary"
        onClick={() => open({ kind: 'task', task: fresh(data.prefs, date) })}
      >
        <Plus />
        Create
      </button>
    </div>
  )
}
export function Mini({ date, pick }: DateProps) {
  const { data } = useStore(),
    { today } = useNav()
  const start = date.slice(0, 8) + '01',
    dates = span(start, data.prefs.sunday, 42)
  const marked = new Set([
    ...data.tasks.flatMap((t) => [t.date, t.due, ...t.blocks.map((b) => b.date)]),
    ...deadlines(data).map((x) => x.sub.deadline),
    data.prefs.exam,
  ])
  return (
    <section className="mini">
      <div className="row">
        <strong className="grow">{fmt(date, { month: 'long', year: 'numeric' })}</strong>
        <Icon label="Previous month" onClick={() => pick(month(date, -1))}>
          <ChevronLeft />
        </Icon>
        <Icon label="Next month" onClick={() => pick(month(date, 1))}>
          <ChevronRight />
        </Icon>
      </div>
      <div className="minigrid">
        {dates.slice(0, 7).map((d) => (
          <small key={'w' + d}>{fmt(d, { weekday: 'narrow' })}</small>
        ))}
        {dates.slice(0, dates[35] >= month(start, 1) ? 35 : 42).map((d) => (
          <button
            key={d}
            className={
              'bare ' +
              (d === today ? 'now ' : '') +
              (d.slice(0, 7) !== date.slice(0, 7) ? 'outside ' : '') +
              (marked.has(d) ? 'marked' : '')
            }
            aria-label={full(d)}
            aria-pressed={d === date}
            onClick={() => pick(d)}
          >
            {+d.slice(-2)}
          </button>
        ))}
      </div>
    </section>
  )
}
export function Today({ date, pick }: DateProps) {
  const { data } = useStore(),
    { today, open } = useNav(),
    n = diff(today, data.prefs.exam)
  const { tasks, done, mins, min, stretch, retry, day } = stats(data, date)
  const due = deadlines(data),
    events = data.tasks
      .filter((t) => ['exam', 'session', 'review'].includes(t.type) && !t.done && t.date >= today)
      .sort((a, b) => (a.date + a.time).localeCompare(b.date + b.time))
  const past = data.tasks.filter((t) => t.date && t.date < today && !t.done)
  const upcoming = due.filter((x) => x.sub.deadline >= today && x.sub.status !== 'Ready')
  function edit(task: Task) {
    open({ kind: 'task', task })
  }
  return (
    <>
      <div className="hero">
        <div>
          <h1>{date === today ? 'Today' : 'Daily plan'}</h1>
          <div className="row tight">
            <Icon label="Previous day" onClick={() => pick(add(date, -1))}>
              <ChevronLeft />
            </Icon>
            <b>{full(date)}</b>
            <Icon label="Next day" onClick={() => pick(add(date, 1))}>
              <ChevronRight />
            </Icon>
            {date !== today && (
              <button className="bare accent" onClick={() => pick(today)}>
                Today
              </button>
            )}
          </div>
        </div>
        <button
          className="bare countdown"
          onClick={() => open({ kind: 'examDate' })}
          title="Change exam date"
        >
          <span>
            F<span className="equal">=</span>ma · {fmt(data.prefs.exam, { dateStyle: 'medium' })}
          </span>
          <b>{n > 0 ? n + ' days left' : n === 0 ? 'Exam day' : 'Exam passed'}</b>
        </button>
      </div>
      <div className="daily">
        <section className="stack">
          <div className="row wrap">
            <h2 className="grow">My plan</h2>
            <AddButtons date={date} />
          </div>
          <div className="metrics row wrap">
            <span>
              <b>
                {done}/{tasks.length}
              </b>{' '}
              complete
            </span>
            <span>
              <b>{duration(mins)}</b> planned
            </span>
            <span>
              <b>{min}</b> {min === 1 ? 'problem' : 'problems'}
              {stretch != null ? ' · ' + stretch + ' stretch' : ''}
            </span>
            {!!retry && (
              <span>
                <b>{retry}</b> {retry === 1 ? 'reattempt' : 'reattempts'}
              </span>
            )}
            <Icon label="Edit daily targets" onClick={() => open({ kind: 'targets', date })}>
              <SlidersHorizontal />
            </Icon>
          </div>
          <div>
            {due
              .filter((x) => x.sub.deadline === date)
              .map(({ sub, group }) => (
                <button
                  className="bare accent"
                  key={sub.id}
                  onClick={() => open({ kind: 'sub', sub, group })}
                >
                  <Flag />
                  Due · {sub.name}
                </button>
              ))}
            {data.tasks
              .filter((t) => t.due === date && !t.done)
              .map((t) => (
                <button className="bare accent" key={t.id} onClick={() => edit(t)}>
                  <Flag />
                  Due · {t.title}
                </button>
              ))}
            {data.tasks.flatMap((t) =>
              t.blocks
                .filter((b) => b.date === date)
                .map((b) => (
                  <button className="bare start" key={b.id} onClick={() => edit(t)}>
                    {time(b.time)} · {t.title} · {duration(b.minutes)}
                  </button>
                )),
            )}
            <Rows tasks={tasks} />
            <Quick date={date} key={date} />
            {!tasks.length && (
              <p className="hint">Type a task and press Enter, or pick a template.</p>
            )}
          </div>
          {past.length > 0 && (
            <details>
              <summary>Earlier unfinished tasks ({past.length})</summary>
              <Rows tasks={past} dates />
            </details>
          )}
          <Notes
            key={'notes' + date}
            label="Daily notes"
            value={day.notes}
            set={(value) =>
              change(
                'Notes edited',
                (d) => {
                  d.days[date] ??= blankDay()
                  d.days[date].notes = value
                },
                true,
              )
            }
          />
          <Adaptive date={date} />
        </section>
        <aside className="stack">
          <Mini date={date} pick={pick} />
          <div>
            <h2>Coming up</h2>
            {(['session', 'exam'] as const).map((k) => (
              <div className="upcoming" key={k}>
                <div className="row">
                  <strong className="grow">{k === 'exam' ? 'Practice exams' : 'Preply'}</strong>
                  <Icon
                    label={k === 'exam' ? 'Schedule exam' : 'Schedule Preply'}
                    onClick={() => edit(fresh(data.prefs, date, k))}
                  >
                    <Plus />
                  </Icon>
                </div>
                {!events.some((t) => t.type === k) && <small>Nothing scheduled</small>}
                {events
                  .filter((t) => t.type === k)
                  .slice(0, 3)
                  .map((t) => (
                    <div key={t.id}>
                      <button className="bare start" onClick={() => edit(t)}>
                        {fmt(t.date)} {time(t.time)} · {t.title}
                      </button>
                      {data.prefs.tips &&
                        diff(today, t.date) <= 7 &&
                        !data.hidden.includes(t.id + t.type) &&
                        (k === 'session'
                          ? !t.notes
                          : !data.tasks.some((x) => x.parent === t.id && x.type === 'review')) && (
                          <div className="row">
                            <button
                              className="bare accent grow start"
                              onClick={() => edit(k === 'session' ? t : follow(data.prefs, t))}
                            >
                              {k === 'session' ? 'Add agenda' : 'Plan review'}
                            </button>
                            <Icon
                              label="Dismiss suggestion"
                              onClick={() =>
                                change('Dismissed', (d) => d.hidden.push(t.id + t.type))
                              }
                            >
                              <X />
                            </Icon>
                          </div>
                        )}
                    </div>
                  ))}
              </div>
            ))}
            <div className="upcoming">
              <strong>Topic deadlines</strong>
              {!upcoming.length && <small>No upcoming deadlines</small>}
              {upcoming.slice(0, 4).map(({ sub, group }) => (
                <button
                  className="bare start"
                  key={sub.id}
                  onClick={() => open({ kind: 'sub', sub, group })}
                >
                  {fmt(sub.deadline)} · {sub.name}
                </button>
              ))}
            </div>
          </div>
        </aside>
      </div>
    </>
  )
}
