import type { MetricFormat } from '../engine/types'

/** Format a metric actual for display, given its format kind. */
export function formatMetric(value: number | null, format: MetricFormat): string {
  if (value == null || Number.isNaN(value)) return '—'
  switch (format) {
    case 'percent':
      return `${round(value)}%`
    case 'rating10':
      return `${round(value, 1)}`
    case 'hours':
      return `${round(value, 1)} h`
    case 'minutes':
      return `${round(value)} min`
    case 'bpm':
      return `${round(value)} bpm`
    case 'ms':
      return `${round(value)} ms`
    case 'steps':
      return round(value).toLocaleString('en-US')
    case 'kcal':
      return `${round(value)} kcal`
    case 'kg':
      return `${round(value, 1)} kg`
    case 'liters':
      return `${round(value, 1)} L`
    case 'vo2':
      return `${round(value, 1)}`
    case 'count':
      return `${round(value)}`
    case 'number':
    default:
      return `${round(value, 1)}`
  }
}

/** A short, axis-friendly version (no unit), e.g. "8.1", "10k", "62". */
export function compactMetric(value: number | null, format: MetricFormat): string {
  if (value == null || Number.isNaN(value)) return '—'
  if (format === 'steps') {
    return value >= 1000 ? `${round(value / 1000, 1)}k` : `${round(value)}`
  }
  if (format === 'hours' || format === 'vo2' || format === 'rating10') {
    return `${round(value, 1)}`
  }
  return `${round(value)}`
}

export function round(value: number, dp = 0): number {
  const f = Math.pow(10, dp)
  return Math.round(value * f) / f
}

/** "+4" / "−3" / "0" for day-over-day deltas. */
export function formatSigned(value: number): string {
  if (value > 0) return `+${value}`
  if (value < 0) return `−${Math.abs(value)}`
  return '0'
}

export function deltaClass(value: number | null): 'pos' | 'neg' | 'flat' {
  if (value == null || value === 0) return 'flat'
  return value > 0 ? 'pos' : 'neg'
}

const MONTHS = [
  'Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun',
  'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec',
]
const DOW = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat']

/** Short date like "Jun 8". */
export function shortDate(iso: string): string {
  const [y, m, d] = iso.split('-').map(Number)
  if (!y || !m || !d) return iso
  return `${MONTHS[m - 1]} ${d}`
}

/** Weekday + short date like "Sat Jun 21". */
export function longDate(iso: string): string {
  const [y, m, d] = iso.split('-').map(Number)
  if (!y || !m || !d) return iso
  // Construct as UTC noon to dodge timezone rollover in getUTCDay.
  const dt = new Date(Date.UTC(y, m - 1, d, 12))
  return `${DOW[dt.getUTCDay()]} ${MONTHS[m - 1]} ${d}`
}
