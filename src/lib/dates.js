// Dates as 'YYYY-MM-DD' strings in the user's local time zone.
// (toISOString() uses UTC, which is the previous day in Sri Lanka before 5:30 am.)
const pad = (n) => String(n).padStart(2, '0')
const fmt = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`

// Parse 'YYYY-MM-DD' as local midnight (new Date('YYYY-MM-DD') would be UTC midnight)
const parse = (s) => {
  const [y, m, d] = s.split('-').map(Number)
  return new Date(y, m - 1, d)
}

export const todayStr = () => fmt(new Date())

export const plusDays = (s, n) => {
  const d = parse(s)
  d.setDate(d.getDate() + n)
  return fmt(d)
}

// Whole days between two date strings, at least 1
export const daysBetween = (from, to) =>
  Math.max(1, Math.round((parse(to) - parse(from)) / 86400000) || 1)
