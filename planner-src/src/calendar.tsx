import { useEffect, useState, useRef } from 'react'
import FullCalendar from '@fullcalendar/react'
import dayGrid from '@fullcalendar/daygrid'
import listPlugin from '@fullcalendar/list'
import interaction, { Draggable } from '@fullcalendar/interaction'
import type { EventInput, EventApi } from '@fullcalendar/core'
import { ChevronLeft, ChevronRight, Plus, Files, PanelLeft, CalendarClock } from 'lucide-react'
import { fresh, copies, stats, blankDay, type Task, type View } from './model'
import { iso, add, diff, month, fmt, full, span, duration } from './dates'
import { change, useStore } from './store'
import { useNav, Icon, Sheet } from './ui'
import { move, follow } from './tasks'
import { deadlines, TopicNotes } from './topics'
import { Mini, AddButtons, type DateProps } from './day'
import { Quick, Rows } from './lists'
import { Notes } from './notes'
const plugins = [dayGrid, listPlugin, interaction]
const names = {
  Month: 'dayGridMonth',
  Week: 'dayGridWeek',
  Day: 'dayGridDay',
  Agenda: 'listWeek',
}
const hm = (d: Date) => d.toTimeString().slice(0, 5)
const mins = (a: Date, b: Date) => Math.max(1, Math.round((+b - +a) / 60000))
function taskEvent(t: Task, block?: Task['blocks'][number]): EventInput {
  const b = block || t,
    start = b.date
  return {
    id: b.id,
    title: (t.done ? '✓ ' : t.event ? '' : '□ ') + t.title,
    start,
    allDay: true,
    backgroundColor: t.done ? '#444' : t.color,
    borderColor: 'transparent',
    extendedProps: { task: t, block: block?.id },
  }
}
export function Calendar({ date, pick }: DateProps) {
  const { data } = useStore(),
    { open, today } = useNav()
  const [view, set] = useState<View>(data.prefs.view),
    [sidebar, show] = useState(innerWidth > 850),
    [mobile, narrow] = useState(innerWidth < 760)
  const [current, setList] = useState('')
  const ref = useRef<FullCalendar>(null),
    side = useRef<HTMLDivElement>(null)
  const week = span(date, data.prefs.sunday)
  const title =
    view === 'Month'
      ? fmt(date, { month: 'long', year: 'numeric' })
      : view === 'Day'
        ? full(date)
        : fmt(week[0]) + ' – ' + fmt(week[6], { month: 'short', year: 'numeric', day: 'numeric' })
  const tasks = data.tasks.filter((t) => !current || current === t.list)
  useEffect(() => {
    const handler = () => narrow(innerWidth < 760)
    window.addEventListener('resize', handler)
    return () => window.removeEventListener('resize', handler)
  }, [])
  useEffect(() => {
    if (!side.current) return
    const drag = new Draggable(side.current, {
      itemSelector: '[data-task]',
      eventData: (el) => ({
        title: el.textContent,
        create: false,
        duration: { minutes: +el.dataset.minutes! || 30 },
      }),
    })
    return () => drag.destroy()
  }, [sidebar])
  useEffect(() => {
    const api = ref.current?.getApi()
    if (api) {
      api.changeView(names[view], date)
      api.updateSize()
    }
  }, [date, view, sidebar, mobile])
  const events: EventInput[] = tasks.flatMap((t) => [
    ...(t.date ? [taskEvent(t)] : []),
    ...t.blocks.map((b) => taskEvent(t, b)),
    ...(t.due
      ? [
          {
            title: 'Due · ' + t.title,
            start: t.due,
            editable: false,
            backgroundColor: '#72409a',
            extendedProps: { task: t },
          },
        ]
      : []),
  ])
  deadlines(data).forEach((x) =>
    events.push({
      title: 'Due · ' + x.sub.name,
      start: x.sub.deadline,
      editable: false,
      backgroundColor: '#78468f',
      extendedProps: { topic: x, deadlineFirst: 1 },
    }),
  )
  events.push({
    title: 'F=ma exam',
    start: data.prefs.exam,
    editable: false,
    backgroundColor: '#bc2229',
  })
  function edit(task: Task) {
    open({ kind: 'task', task })
  }
  function newItem(d: Date, end?: Date, allDay = false) {
    edit(
      fresh(
        data.prefs,
        iso(d),
        'custom',
        allDay
          ? {}
          : { time: hm(d), minutes: end ? mins(d, end) : data.prefs.minutes, event: true },
      ),
    )
  }
  function relocate(e: EventApi) {
    const t = e.extendedProps.task as Task,
      start = e.start!,
      id = e.extendedProps.block
    change('Schedule updated', (d) => {
      const item = d.tasks.find((x) => x.id === t.id)!
      if (id && e.allDay) {
        item.blocks.find((b) => b.id === id)!.date = iso(start)
        return
      }
      const target = id ? item.blocks.find((b) => b.id === id)! : item
      target.date = iso(start)
      target.time = e.allDay ? '' : hm(start)
      if (!e.allDay && e.end) target.minutes = mins(start, e.end)
    })
  }
  return (
    <>
      <div className="pagehead">
        <h1 className="grow">Calendar</h1>
        <button onClick={() => open({ kind: 'papers' })}>
          <Files />
          Exam papers
        </button>
        <AddButtons date={date} />
      </div>
      <div className="calendarbar row wrap">
        <Icon label="Calendar sidebar" aria-pressed={sidebar} onClick={() => show(!sidebar)}>
          <PanelLeft />
        </Icon>
        <button onClick={() => pick(today)}>Today</button>
        {[-1, 1].map((n) => (
          <Icon
            key={n}
            label={n === 1 ? 'Next' : 'Previous'}
            onClick={() =>
              pick(view === 'Month' ? month(date, n) : add(date, n * (view === 'Day' ? 1 : 7)))
            }
          >
            {n === 1 ? <ChevronRight /> : <ChevronLeft />}
          </Icon>
        ))}
        <strong className="grow">{title}</strong>
        <div className="tabs">
          {(Object.keys(names) as View[]).map((v) => (
            <button key={v} aria-pressed={view === v} onClick={() => set(v)}>
              {v}
            </button>
          ))}
        </div>
      </div>
      <div className={sidebar ? 'layout' : ''}>
        {sidebar && (
          <aside className="stack">
            <Mini date={date} pick={pick} />
            <select
              aria-label="Filter list"
              value={current}
              onChange={(e) => setList(e.target.value)}
            >
              <option value="">All lists</option>
              {[...new Set(data.tasks.map((t) => t.list).filter(Boolean))].map((l) => (
                <option key={l}>{l}</option>
              ))}
            </select>
            <div ref={side}>
              <h2>Unscheduled</h2>
              <Quick list={current} />
              <small>Drag to a date or open a task to schedule.</small>
              {tasks
                .filter((t) => !t.date && !t.done)
                .map((t) => (
                  <button
                    key={t.id}
                    className="bare start dragitem"
                    data-task={t.id}
                    data-minutes={t.minutes}
                    onClick={() => edit(t)}
                  >
                    <CalendarClock />
                    {t.title}
                  </button>
                ))}
            </div>
            <button onClick={() => edit(fresh(data.prefs, date, 'exam'))}>+ Practice exam</button>
            <button onClick={() => edit(fresh(data.prefs, date, 'session'))}>
              + Preply session
            </button>
          </aside>
        )}
        <section>
          {view === 'Day' ? null : view === 'Week' && mobile ? (
            <div className="stack">
              {week.map((d) => {
                const a = stats(data, d)
                return (
                  <div className="mobileday" key={d}>
                    <div className="row">
                      <button
                        className="bare grow start"
                        onClick={() => {
                          pick(d)
                          set('Day')
                        }}
                      >
                        {full(d)}
                      </button>
                      <Icon label={'Add ' + d} onClick={() => edit(fresh(data.prefs, d))}>
                        <Plus />
                      </Icon>
                    </div>
                    <small>
                      {duration(a.mins)} · {a.min} problems
                    </small>
                    {events
                      .filter((e) => String(e.start).startsWith(d))
                      .map((ev, i) => (
                        <button
                          className="bare start"
                          key={i}
                          onClick={() => {
                            pick(d)
                            if (ev.extendedProps?.task) edit(ev.extendedProps.task)
                            else if (ev.extendedProps?.topic)
                              open({ kind: 'group', topic: ev.extendedProps.topic.group })
                            else set('Day')
                          }}
                        >
                          {ev.title}
                          {ev.extendedProps?.topic && (
                            <TopicNotes topic={ev.extendedProps.topic.group} />
                          )}
                        </button>
                      ))}
                  </div>
                )
              })}
            </div>
          ) : (
            <FullCalendar
              ref={ref}
              plugins={plugins}
              initialDate={date}
              initialView={names[view]}
              headerToolbar={false}
              firstDay={data.prefs.sunday ? 0 : 1}
              height="auto"
              dayMaxEvents={view === 'Month' ? 3 : false}
              eventDurationEditable={false}
              editable
              droppable
              navLinks
              fixedWeekCount={false}
              events={events}
              eventOrder="-deadlineFirst,title"
              eventOrderStrict
              dayHeaderContent={(arg) => {
                if (view !== 'Week') return arg.text
                const a = stats({ ...data, tasks }, iso(arg.date))
                return (
                  <>
                    {arg.text}
                    <small className="load">
                      {duration(a.mins)} · {a.min} Q{a.retry ? ' + ' + a.retry : ''}
                    </small>
                  </>
                )
              }}
              dayCellClassNames={(x) => (iso(x.date) === date ? 'selected' : '')}
              dayHeaderFormat={mobile ? { weekday: 'short' } : undefined}
              navLinkDayClick={(d) => {
                pick(iso(d))
                set('Day')
              }}
              dateClick={(i) => {
                pick(iso(i.date))
                if (view === 'Month') {
                  set('Day')
                } else newItem(i.date, undefined, i.allDay)
              }}
              select={(i) => {
                if (+i.end - +i.start > 1800000 && !i.allDay) newItem(i.start, i.end)
                ref.current?.getApi().unselect()
              }}
              eventClick={(i) => {
                const p = i.event.extendedProps
                if (p.task) edit(p.task)
                else if (p.topic) open({ kind: 'group', topic: p.topic.group })
                else open({ kind: 'examDate' })
              }}
              eventDrop={(i) => relocate(i.event)}
              eventResize={(i) => relocate(i.event)}
              drop={(i) => {
                const id = i.draggedEl.dataset.task
                if (id)
                  change('Scheduled', (d) => {
                    move(d, id, iso(i.date))
                    d.tasks.find((x) => x.id === id)!.time = i.allDay ? '' : hm(i.date)
                  })
              }}
            />
          )}
          {view === 'Day' && (
            <div className="stack daylist">
              <h2>Day checklist</h2>
              {deadlines(data)
                .filter((x) => x.sub.deadline === date)
                .map(({ group }) => (
                  <div key={group.id}>
                    <button
                      className="bare accent"
                      onClick={() => open({ kind: 'group', topic: group })}
                    >
                      Due · {group.name}
                    </button>
                    <TopicNotes topic={group} />
                  </div>
                ))}
              {events
                .filter(
                  (x) =>
                    String(x.start) === date &&
                    !x.extendedProps?.topic &&
                    (!x.id || x.extendedProps?.block),
                )
                .map((e, i) => (
                  <button
                    className="bare start"
                    key={i}
                    onClick={() =>
                      e.extendedProps?.task
                        ? edit(e.extendedProps.task)
                        : open({ kind: 'examDate' })
                    }
                  >
                    {e.title}
                  </button>
                ))}
              <Rows tasks={tasks.filter((t) => t.date === date)} />
              <Quick date={date} />
              <Notes
                key={date}
                label="Daily notes"
                value={data.days[date]?.notes || ''}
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
            </div>
          )}
          <div className="row wrap bottomtools">
            {[1, 7].map((n) => (
              <button
                key={n}
                onClick={() => {
                  const range = n === 1 ? [date] : week
                  const subset = tasks.filter((t) => range.includes(t.date))
                  if (!subset.length) return
                  open({ kind: 'copyRange', tasks: subset, date: range[0] })
                }}
                disabled={!tasks.some((t) => (n === 1 ? [date] : week).includes(t.date))}
              >
                Copy {n === 1 ? 'day' : 'week'}
              </button>
            ))}
          </div>
        </section>
      </div>
    </>
  )
}
export function CopyRange({ tasks, date }: { tasks: Task[]; date: string }) {
  const [to, set] = useState(add(date, 7)),
    { close } = useNav()
  return (
    <Sheet title="Copy schedule">
      <form
        className="stack"
        onSubmit={(e) => {
          e.preventDefault()
          change('Schedule copied', (d) => {
            const group = copies(tasks, to)
            group.forEach((x, i) => {
              x.date = add(to, diff(date, tasks[i].date))
              x.due = ''
              x.syncKey = ''
            })
            d.tasks.push(...group)
          })
          close()
        }}
      >
        <p>
          Copy {tasks.length} tasks starting {fmt(date)}. Existing work stays in place. Deadlines
          and extra blocks are excluded.
        </p>
        <input
          type="date"
          aria-label="Start copy on"
          value={to}
          onChange={(e) => set(e.target.value)}
          required
        />
        <button className="primary">Add copies to my plan</button>
      </form>
    </Sheet>
  )
}
export function Preply() {
  const { data } = useStore(),
    { open, today } = useNav()
  const sessions = data.tasks
    .filter((t) => t.type === 'session')
    .sort((a, b) => (a.date + a.time).localeCompare(b.date + b.time))
  const upcoming = sessions.filter((x) => x.date >= today && !x.done)
  return (
    <>
      <div className="pagehead">
        <h1 className="grow">Preply</h1>
        <button
          className="primary"
          onClick={() => open({ kind: 'task', task: fresh(data.prefs, today, 'session') })}
        >
          <Plus />
          Plan session
        </button>
      </div>
      <div className="stack">
        {[upcoming, sessions.filter((t) => !upcoming.includes(t)).reverse()].map((group, i) => (
          <section className="stack" key={i}>
            <h2>{i ? 'Past & completed' : 'Upcoming sessions'}</h2>
            {!group.length && (
              <p>{i ? 'No past sessions.' : 'Schedule a session to start an agenda.'}</p>
            )}
            {group.map((t) => (
              <article key={t.id} className="stack line">
                <div className="row wrap">
                  <div className="grow">
                    <b>
                      {t.title} {t.tutor}
                    </b>
                    <small>
                      {t.date && full(t.date)} · {duration(t.minutes)}
                    </small>
                  </div>
                  <button onClick={() => open({ kind: 'task', task: t })}>Edit session</button>
                  <button onClick={() => open({ kind: 'task', task: follow(data.prefs, t) })}>
                    + Follow-up
                  </button>
                </div>
                <Notes
                  value={t.notes}
                  label="Agenda & reflection"
                  set={(value) =>
                    change(
                      'Session notes edited',
                      (d) => {
                        d.tasks.find((x) => x.id === t.id)!.notes = value
                      },
                      true,
                    )
                  }
                />
                <Rows tasks={data.tasks.filter((x) => x.parent === t.id)} />
              </article>
            ))}
          </section>
        ))}
      </div>
    </>
  )
}
