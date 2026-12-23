export const labels: Record<string, string> = {
  kin: 'Kinematics',
  dyn: 'Newtonian dynamics',
  energy: 'Work and energy',
  mom: 'Momentum and center of mass',
  rot: 'Rotation',
  osc: 'Oscillations',
  grav: 'Gravitation',
  fluid: 'Fluids',
  dim: 'Mathematical techniques',
}
export type Question = { id: string; t: string; void: boolean; c: string }
export type Attempt = { q: string; at: number; ok: boolean; skip?: boolean }
export function performancePlan(index: Question[], attempts: Attempt[]) {
  const questions = new Map(
    index.filter((q) => !q.void && Object.hasOwn(labels, q.t)).map((q) => [q.id, q]),
  )
  const latest = new Map<string, Attempt>()
  for (const a of attempts) {
    if (!a || !questions.has(a.q) || typeof a.ok !== 'boolean' || !Number.isFinite(a.at)) continue
    if ((latest.get(a.q)?.at ?? -Infinity) <= a.at) latest.set(a.q, a)
  }
  const rows = Object.entries(labels).map(([code, name]) => {
    const seen = [...latest.values()].filter((a) => questions.get(a.q)!.t === code)
    const misses = seen.filter((a) => !a.ok).sort((a, b) => b.at - a.at)
    const unresolved = misses.map((a) => a.q)
    return {
      code,
      name,
      n: seen.length,
      unresolved,
      concept: questions.get(unresolved[0])?.c || '',
      key: code + '-' + misses.map((a) => a.q + '-' + a.at).join('_'),
    }
  })
  return rows.filter((r) => r.n > 0).sort((a, b) => b.unresolved.length - a.unresolved.length)
}
export const visibleTasks = <T extends { syncKey: string }>(tasks: T[], sync: boolean) =>
  sync ? tasks : tasks.filter((t) => !t.syncKey)
