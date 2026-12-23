import { z } from 'zod'
export const kinds = {
  hrk: 'HRK reading',
  learn: 'Fnet explanations',
  practice: 'Fnet topical practice',
  errors: 'Fnet error log',
  retry: 'Independent reattempts',
  mixed: 'Mixed practice',
  exam: 'Timed exam',
  review: 'Exam review',
  session: 'Preply session',
  prep: 'Tutoring preparation',
  follow: 'Tutoring follow-up',
  general: 'General review',
  morin: 'Morin practice',
  custom: 'Custom',
}
export type Kind = keyof typeof kinds
const str = z.string(),
  name = str.refine((x) => !!x.trim()),
  ID = str.regex(/^[\w-]+$/),
  day = z.iso.date(),
  count = z.number().int().min(0).max(99999),
  opt = count.nullable(),
  rating = z.number().min(0).max(10).nullable()
const url = z.union([
  z.literal(''),
  z.url({ protocol: /^https?$/ }).refine((x) => /^https?:\/\//i.test(x)),
])
const extras = z.record(ID, str).default({})
const block = z.object({
  id: ID,
  date: day,
  time: z.iso.time({ precision: -1 }),
  minutes: count.positive(),
})
const taskSchema = z.object({
  id: ID,
  title: name,
  type: z.enum(Object.keys(kinds) as Kind[]),
  date: z.union([day, z.literal('')]),
  event: z.boolean().default(false),
  due: z.union([day, z.literal('')]).default(''),
  list: str.default(''),
  star: z.boolean().default(false),
  color: z
    .string()
    .regex(/^#[a-f0-9]{6}$/i)
    .default('#9f2027'),
  syncKey: str.default(''),
  extra: extras,
  series: str.default(''),
  blocks: z.array(block).default([]),
  steps: z
    .array(
      z.object({ id: ID, text: str, done: z.boolean(), level: z.number().int().min(0).max(6) }),
    )
    .default([]),
  time: z.union([z.literal(''), z.iso.time({ precision: -1 })]),
  minutes: count,
  topic: str,
  sub: str,
  resource: str,
  min: opt,
  stretch: opt,
  actual: opt,
  notes: str,
  done: z.boolean(),
  created: str,
  updated: str,
  year: z.union([z.literal(''), str.regex(/^\d{4}$/)]),
  paper: str,
  questions: count.positive(),
  link: url,
  parent: str,
  tutor: str,
  agenda: str,
  problems: str,
  reflection: str,
  subjects: str,
})
const subSchema = z.object({
  id: ID,
  name,
  mastery: rating,
  extra: extras,
  theory: z.enum(['Not started', 'Reading', 'Complete']),
  status: z.enum(['Not started', 'In progress', 'Needs review', 'Ready']),
  priority: z.enum(['Unset', 'Low', 'Medium', 'High']),
  deadline: z.union([day, z.literal('')]),
  last: z.union([day, z.literal('')]),
  notes: str,
  resource: str,
})
export const statuses = [
  'Available',
  'Reserved',
  'Scheduled',
  'Completed',
  'Previously exposed',
] as const
const schema = z.object({
  version: z.literal(3),
  lists: z.array(name).default([]),
  columns: z
    .array(
      z.object({
        id: ID,
        name,
        kind: z.enum(['Text', 'Number', 'Date', 'Checkbox', 'Select']),
        options: z.array(str),
        hidden: z.boolean(),
        scope: z.enum(['Tasks', 'Mastery']),
      }),
    )
    .default([]),
  hide: z.array(str).default([]),
  tasks: z.array(taskSchema),
  topics: z.array(
    z.object({
      id: ID,
      name,
      mastery: rating.default(null),
      priority: subSchema.shape.priority.default('Unset'),
      status: subSchema.shape.status.default('Not started'),
      deadline: subSchema.shape.deadline.default(''),
      notes: str.default(''),
      subs: z.array(subSchema),
    }),
  ),
  templates: z.array(z.object({ id: ID, name, tasks: z.array(taskSchema) })),
  papers: z.array(
    z.object({ id: ID, year: str.regex(/^\d{4}$/), paper: str, status: z.enum(statuses) }),
  ),
  days: z.record(day, z.object({ notes: str, min: opt, stretch: opt, retry: opt })),
  prefs: z.object({
    exam: day,
    minutes: count,
    min: count,
    stretch: opt,
    retry: count,
    theme: z.enum(['Light', 'Dark', 'System']),
    sunday: z.boolean(),
    view: z.enum(['Day', 'Week', 'Month', 'Agenda']),
    start: z.enum(['Today', 'Calendar', 'Tasks']).default('Today'),
    tips: z.boolean(),
    links: z.array(z.object({ id: ID, name, url })),
  }),
  hidden: z.array(str),
})
export type Data = z.infer<typeof schema>
export type Task = z.infer<typeof taskSchema>
export type Sub = z.infer<typeof subSchema>
export type Topic = Data['topics'][number]
export type Template = Data['templates'][number]
export type View = Data['prefs']['view']
export type Paper = Data['papers'][number]
export const uid = () => crypto.randomUUID()
export function migrate(raw: unknown): Data {
  if (!raw || typeof raw !== 'object' || !('version' in raw))
    throw Error('Missing planner version.')
  // Add future upgrades here, before validating the current shape.
  const upgraded = raw.version === 0 ? { ...raw, version: 1, hidden: [] } : raw
  if (upgraded.version === 1) {
    const legacy = structuredClone(upgraded) as any
    legacy.version = 2
    for (const g of legacy.topics || [])
      for (const s of g.subs) {
        s.mastery = s.ability ?? s.confidence ?? null
        s.notes = [
          s.notes,
          s.resource,
          s.ability != null && s.confidence != null && s.ability !== s.confidence
            ? 'Previous confidence ' + s.confidence + '/10 · ability ' + s.ability + '/10'
            : '',
        ]
          .filter(Boolean)
          .join('\n')
        s.resource = ''
      }
    for (const t of [...legacy.tasks, ...legacy.templates.flatMap((x: any) => x.tasks)]) {
      t.event = ['exam', 'session'].includes(t.type)
      t.notes = [t.notes, t.resource, t.link, t.subjects, t.agenda, t.problems, t.reflection]
        .filter(Boolean)
        .join('\n\n')
      t.resource = t.link = t.subjects = t.agenda = t.problems = t.reflection = ''
    }
    return migrate(legacy)
  }
  if (upgraded.version === 2) {
    const v = structuredClone(upgraded) as any
    v.version = 3
    const rename = new Map(
      Object.entries({
        Kinematics: 'Kinematics',
        'Newtonian dynamics': "Newton's laws & statics",
        'Work and energy': 'Work, energy & power',
        'Momentum and center of mass': 'Momentum & collisions',
        Rotation: 'Rotational dynamics',
        Oscillations: 'Oscillations & SHM',
        Gravitation: 'Gravitation & orbits',
        Fluids: 'Fluids',
        'Mathematical techniques': 'Dimensional analysis & data',
      }),
    )
    for (const t of v.topics) {
      for (const s of t.subs)
        if (s.deadline) {
          const text = 'Previous subtopic deadline · ' + s.deadline
          try {
            const doc = JSON.parse(s.notes)
            if (doc.type !== 'doc') throw Error()
            doc.content.push({ type: 'paragraph', content: [{ type: 'text', text }] })
            s.notes = JSON.stringify(doc)
          } catch {
            s.notes = [s.notes, text].filter(Boolean).join('\n')
          }
        }
      t.name = rename.get(t.name) ?? t.name
      if (t.name === 'Experimental techniques') {
        const target = v.topics.find((x: Topic) => x.name === 'Dimensional analysis & data')
        if (target && target !== t) {
          target.subs.push(...t.subs)
          for (const a of [...v.tasks, ...v.templates.flatMap((x: Template) => x.tasks)])
            if (a.topic === t.id) a.topic = target.id
          v.topics = v.topics.filter((x: Topic) => x !== t)
        }
      }
    }
    if (v.prefs.start === 'Tasks') v.prefs.start = 'Today'
    for (const task of v.tasks) task.syncKey = ''
    return migrate(v)
  }
  if (upgraded.version !== 3) throw Error('Unsupported backup version.')
  const r = schema.safeParse(upgraded)
  if (!r.success) throw Error('Invalid backup near ' + r.error.issues[0].path.join('.') + '.')
  const d = r.data,
    ids = new Set<string>()
  for (const item of [
    ...d.tasks,
    ...d.columns,
    ...d.tasks.flatMap((x) => x.blocks),
    ...d.papers,
    ...d.templates,
    ...d.templates.flatMap((t) => t.tasks),
    ...d.topics,
    ...d.topics.flatMap((t) => t.subs),
    ...d.prefs.links,
  ]) {
    if (ids.has(item.id)) throw Error('Duplicate record identifier.')
    ids.add(item.id)
  }
  for (const t of [...d.tasks, ...d.templates.flatMap((t) => t.tasks)]) {
    if (t.stretch !== null && t.min !== null && t.stretch < t.min)
      throw Error('Invalid problem targets.')
    const group = d.topics.find((g) => g.id === t.topic)
    if ((t.topic && !group) || (t.sub && !group?.subs.some((s) => s.id === t.sub)))
      throw Error('Unknown topic reference.')
  }
  return d
}
export const blankDay = () => ({ notes: '', min: null, stretch: null, retry: null })
export function blankSub(name: string): Sub {
  return {
    id: uid(),
    name,
    mastery: null,
    extra: {},
    theory: 'Not started',
    priority: 'Unset',
    status: 'Not started',
    deadline: '',
    last: '',
    notes: '',
    resource: '',
  }
}
export function fresh(
  p: Data['prefs'],
  date: string,
  type: Kind = 'custom',
  values: Partial<Task> = {},
): Task {
  const practice = ['practice', 'mixed', 'morin'].includes(type)
  const now = new Date().toISOString()
  return {
    id: uid(),
    event: ['session', 'exam'].includes(type),
    due: '',
    list: '',
    star: false,
    color: type === 'session' ? '#68459c' : type === 'exam' ? '#9b6020' : '#9f2027',
    steps: [],
    extra: {},
    syncKey: '',
    blocks: [],
    series: '',
    date,
    type,
    title: type === 'custom' ? '' : kinds[type],
    time: '',
    minutes: type === 'session' ? 50 : type === 'exam' ? 75 : p.minutes,
    min: practice ? p.min : type === 'retry' ? p.retry : null,
    stretch: practice ? p.stretch : null,
    actual: null,
    notes: '',
    topic: '',
    sub: '',
    resource: '',
    parent: '',
    done: false,
    created: now,
    updated: now,
    year: '',
    paper: '',
    questions: 25,
    link: '',
    tutor: '',
    agenda: '',
    problems: '',
    reflection: '',
    subjects: '',
    ...values,
  }
}
export function copies(tasks: Task[], date: string) {
  const ids = new Map(tasks.map((t) => [t.id, uid()]))
  const now = new Date().toISOString()
  return tasks.map((t) => ({
    ...t,
    date,
    id: ids.get(t.id)!,
    series: '',
    blocks: [],
    steps: t.steps.map((x) => ({ ...x, id: uid(), done: false })),
    extra: { ...t.extra },
    parent: ids.get(t.parent) || t.parent,
    created: now,
    updated: now,
    done: false,
    reflection: '',
    actual: null,
  }))
}
export function average(rows: Sub[], key: 'mastery' = 'mastery') {
  const nums = rows.map((r) => r[key]).filter((x) => x !== null)
  return {
    score: nums.length ? (nums.reduce((a, b) => a + b, 0) / nums.length).toFixed(1) : '—',
    rated: nums.length,
  }
}
export function stats(d: Data, key: string) {
  const tasks = d.tasks.filter((t) => t.date === key),
    day = d.days[key] || blankDay()
  const normal = tasks.filter((t) => t.type !== 'retry')
  const min = normal.reduce((n, t) => n + (t.type === 'exam' ? t.questions : (t.min ?? 0)), 0)
  const stretch = normal.some((t) => t.stretch !== null)
    ? normal.reduce((n, t) => n + (t.type === 'exam' ? t.questions : (t.stretch ?? t.min ?? 0)), 0)
    : null
  return {
    tasks,
    day,
    mins:
      tasks.reduce((n, t) => n + t.minutes, 0) +
      d.tasks
        .flatMap((t) => t.blocks)
        .filter((b) => b.date === key)
        .reduce((a, b) => a + b.minutes, 0),
    done: tasks.filter((t) => t.done).length,
    min: day.min ?? min,
    stretch: day.stretch ?? stretch,
    retry:
      day.retry ?? tasks.filter((t) => t.type === 'retry').reduce((n, t) => n + (t.min ?? 0), 0),
  }
}
const syllabus: Record<string, string> = {
  'Mathematical techniques':
    'Vectors|Trigonometry|Graph interpretation|Dimensional analysis|Approximations|Limiting cases|Scaling relationships',
  Kinematics:
    'One-dimensional motion|Two-dimensional motion|Projectile motion|Relative motion|Position, velocity and acceleration graphs',
  'Newtonian dynamics':
    'Newton’s laws|Free-body diagrams|Normal forces|Tension|Static and kinetic friction|Inclined planes|Connected bodies|Pulleys and constraints|Circular motion|Non-inertial reference frames',
  'Work and energy':
    'Work|Kinetic energy|Gravitational potential energy|Elastic potential energy|Conservation of mechanical energy|Nonconservative work|Power|Springs',
  'Momentum and center of mass':
    'Linear momentum|Impulse|Conservation of momentum|Elastic collisions|Inelastic collisions|Center of mass|Center-of-mass motion|Explosions and recoil',
  Rotation:
    'Angular kinematics|Torque|Rotational equilibrium|Moment of inertia|Rotational dynamics|Rotational kinetic energy|Rolling without slipping|Angular momentum|Conservation of angular momentum',
  Gravitation:
    'Newton’s law of gravitation|Gravitational fields|Gravitational potential energy|Circular orbits|Orbital mechanics|Escape velocity',
  Oscillations: 'Simple harmonic motion|Spring-mass systems|Pendulums|Energy in oscillations',
  Fluids: 'Pressure|Hydrostatics|Buoyancy|Continuity equation|Bernoulli’s principle',
  'Experimental techniques':
    'Uncertainty and significant figures|Linearization and curve fitting|Elementary data analysis',
}
export function initial(): Data {
  const prefs: Data['prefs'] = {
    exam: '2027-02-09',
    minutes: 30,
    min: 8,
    stretch: 12,
    retry: 3,
    theme: 'Dark',
    start: 'Today',
    sunday: false,
    view: 'Week',
    tips: true,
    links: [],
  }
  return {
    version: 3,
    lists: [],
    hide: [],
    columns: [],
    prefs,
    days: {},
    papers: [],
    hidden: [],
    tasks: [],
    topics: Object.entries({
      Kinematics: 'Kinematics',
      'Newtonian dynamics': "Newton's laws & statics",
      'Work and energy': 'Work, energy & power',
      'Momentum and center of mass': 'Momentum & collisions',
      Rotation: 'Rotational dynamics',
      Oscillations: 'Oscillations & SHM',
      Gravitation: 'Gravitation & orbits',
      Fluids: 'Fluids',
      'Mathematical techniques': 'Dimensional analysis & data',
    }).map(([key, name]) => ({
      mastery: null,
      priority: 'Unset',
      status: 'Not started',
      deadline: '',
      notes: '',
      id: uid(),
      name,
      subs: (
        syllabus[key] +
        (key === 'Mathematical techniques' ? '|' + syllabus['Experimental techniques'] : '')
      )
        .split('|')
        .map(blankSub),
    })),
    templates: [],
  }
}
