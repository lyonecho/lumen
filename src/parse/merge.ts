import type { DayEntry } from '../engine/types'
import { longDate } from '../lib/format'

/**
 * Merge incoming days into an existing set, keyed by date.
 *
 * Per-metric, incoming values overwrite existing ones (a fresh import is the
 * source of truth), but metrics the import didn't touch are preserved — so a
 * Screen Time import never wipes your Apple Health numbers, and vice versa.
 * Manually entered notes and subjective ratings survive a re-import.
 */
export function mergeDays(existing: DayEntry[], incoming: DayEntry[]): DayEntry[] {
  const map = new Map<string, DayEntry>()
  for (const d of existing) map.set(d.date, { ...d, metrics: { ...d.metrics } })

  for (const inc of incoming) {
    const cur = map.get(inc.date)
    if (!cur) {
      map.set(inc.date, {
        ...inc,
        id: inc.date,
        label: inc.label || longDate(inc.date),
        metrics: { ...inc.metrics },
      })
      continue
    }
    // Overlay incoming metrics; keep existing keys the import didn't include.
    for (const [k, v] of Object.entries(inc.metrics)) {
      if (v != null) cur.metrics[k] = v
    }
    if (inc.notes && !cur.notes) cur.notes = inc.notes
  }

  return [...map.values()].sort((a, b) => a.date.localeCompare(b.date))
}

/** Count how many distinct metric keys a set of days carries data for. */
export function metricCoverage(days: DayEntry[]): number {
  const keys = new Set<string>()
  for (const d of days) for (const [k, v] of Object.entries(d.metrics)) if (v != null) keys.add(k)
  return keys.size
}
