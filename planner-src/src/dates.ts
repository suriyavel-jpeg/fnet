export function iso(d = new Date()) {
  return [
    String(d.getFullYear()).padStart(4, '0'),
    String(d.getMonth() + 1).padStart(2, '0'),
    String(d.getDate()).padStart(2, '0'),
  ].join('-')
}
export const date = (key: string) => new Date(key + 'T12:00:00')
export function add(key: string, n: number) {
  const d = date(key)
  d.setDate(d.getDate() + n)
  return iso(d)
}
export function month(key: string, n: number) {
  const d = date(key)
  const day = d.getDate()
  d.setDate(1)
  d.setMonth(d.getMonth() + n + 1, 0)
  d.setDate(Math.min(day, d.getDate()))
  return iso(d)
}
export const diff = (start: string, end: string) =>
  Math.round((date(end).getTime() - date(start).getTime()) / 86400000)
export function span(key: string, sunday: boolean, n = 7) {
  const start = add(key, -((date(key).getDay() + (sunday ? 0 : 6)) % 7))
  return Array.from({ length: n }, (_, i) => add(start, i))
}
export const fmt = (
  d: string,
  opts: Intl.DateTimeFormatOptions = { month: 'short', day: 'numeric' },
) => date(d).toLocaleDateString('en-US', opts)
export const full = (key: string) =>
  fmt(key, { weekday: 'long', month: 'long', day: 'numeric', year: 'numeric' })
export const time = (t: string) =>
  t
    ? new Date('2000-01-01T' + t).toLocaleTimeString('en-US', {
        hour: 'numeric',
        minute: '2-digit',
      })
    : ''
export const duration = (m: number) =>
  m >= 60 ? Math.floor(m / 60) + 'h' + (m % 60 ? ' ' + (m % 60) + 'm' : '') : m + ' min'
