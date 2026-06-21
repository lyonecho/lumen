import type { DayEntry } from '../engine/types'
import { longDate } from '../lib/format'

// Parser for the JSON produced by the iOS app "Health Auto Export" — the clean
// way to keep Lumen current without manual exports: that app can write a daily
// JSON to iCloud Drive / a watched folder on an automation.
//
// Its "Aggregated" JSON looks like:
//   { "data": { "metrics": [
//       { "name": "step_count", "units": "count",
//         "data": [ { "date": "2026-06-20 00:00:00 -0700", "qty": 8421 } ] },
//       { "name": "sleep_analysis", "data": [
//         { "date": "...", "asleep": 7.2, "inBed": 7.8, "deep": 1.1, "rem": 1.4, "core": 4.7 } ] },
//   ] } }
//
// HealthAutoExport metric name → Lumen metric key. Quantities are summed or
// averaged to one value per calendar day.

type Reducer = 'sum' | 'avg' | 'latest'

interface MetricMap {
  key: string
  reduce: Reducer
  /** Optional transform applied to the daily-reduced value. */
  scale?: (v: number) => number
}

const NAME_MAP: Record<string, MetricMap> = {
  step_count: { key: 'steps', reduce: 'sum' },
  active_energy: { key: 'active_energy', reduce: 'sum' },
  apple_exercise_time: { key: 'exercise_minutes', reduce: 'sum' },
  apple_stand_hour: { key: 'stand_hours', reduce: 'sum' },
  stand_hours: { key: 'stand_hours', reduce: 'sum' },
  flights_climbed: { key: 'flights_climbed', reduce: 'sum' },
  time_in_daylight: { key: 'daylight_minutes', reduce: 'sum' },
  dietary_water: { key: 'hydration', reduce: 'sum' },
  mindful_minutes: { key: 'mindful_minutes', reduce: 'sum' },
  mindfulness: { key: 'mindful_minutes', reduce: 'sum' },
  resting_heart_rate: { key: 'resting_hr', reduce: 'avg' },
  heart_rate_variability: { key: 'hrv', reduce: 'avg' },
  respiratory_rate: { key: 'resp_rate', reduce: 'avg' },
  blood_oxygen_saturation: { key: 'blood_oxygen', reduce: 'avg', scale: (v) => (v <= 1 ? v * 100 : v) },
  vo2_max: { key: 'vo2max', reduce: 'latest' },
  body_mass_index: { key: 'bmi', reduce: 'latest' },
  weight_body_mass: { key: 'body_mass', reduce: 'latest' },
  body_fat_percentage: { key: 'body_fat', reduce: 'latest', scale: (v) => (v <= 1 ? v * 100 : v) },
}

interface Acc {
  metrics: Record<string, number | null>
  // for averaging
  sums: Record<string, { sum: number; count: number }>
}

const dayKey = (s: string): string => s.slice(0, 10)

function qtyOf(entry: Record<string, unknown>): number | null {
  for (const f of ['qty', 'value', 'Avg', 'avg', 'quantity']) {
    const v = entry[f]
    if (typeof v === 'number') return v
  }
  return null
}

export interface HAESummary {
  days: DayEntry[]
  metricsSeen: string[]
}

export function parseHealthAutoExport(json: unknown): HAESummary {
  const root = json as { data?: { metrics?: unknown[] }; metrics?: unknown[] }
  const metrics = (root?.data?.metrics ?? root?.metrics ?? []) as Array<{
    name?: string
    data?: Array<Record<string, unknown>>
  }>

  const byDay = new Map<string, Acc>()
  const metricsSeen = new Set<string>()
  const get = (d: string): Acc => {
    let a = byDay.get(d)
    if (!a) {
      a = { metrics: {}, sums: {} }
      byDay.set(d, a)
    }
    return a
  }

  for (const m of metrics) {
    const name = (m.name ?? '').toLowerCase()
    if (!Array.isArray(m.data)) continue
    metricsSeen.add(name)

    if (name === 'sleep_analysis') {
      for (const e of m.data) {
        const d = dayKey(String(e.date ?? ''))
        if (!/^\d{4}-\d{2}-\d{2}$/.test(d)) continue
        const acc = get(d)
        const asleep = numField(e, ['asleep', 'totalSleep', 'value', 'qty'])
        const inBed = numField(e, ['inBed', 'inbed'])
        const deep = numField(e, ['deep']) ?? 0
        const rem = numField(e, ['rem']) ?? 0
        if (asleep != null && asleep > 0) {
          // HAE reports sleep in hours.
          acc.metrics.sleep_hours = round2(asleep)
          if (inBed != null && inBed > 0) {
            acc.metrics.sleep_efficiency = round2(Math.min(100, (asleep / inBed) * 100))
          }
          if (deep + rem > 0) acc.metrics.deep_rem_pct = round2(((deep + rem) / asleep) * 100)
        }
      }
      continue
    }

    const map = NAME_MAP[name]
    if (!map) continue
    for (const e of m.data) {
      const d = dayKey(String(e.date ?? ''))
      if (!/^\d{4}-\d{2}-\d{2}$/.test(d)) continue
      let q = qtyOf(e)
      if (q == null) continue
      if (map.scale) q = map.scale(q)
      const acc = get(d)
      if (map.reduce === 'sum') {
        acc.metrics[map.key] = round2((acc.metrics[map.key] ?? 0) + q)
      } else if (map.reduce === 'latest') {
        acc.metrics[map.key] = round2(q)
      } else {
        const s = (acc.sums[map.key] ??= { sum: 0, count: 0 })
        s.sum += q
        s.count++
        acc.metrics[map.key] = round2(s.sum / s.count)
      }
    }
  }

  const days: DayEntry[] = [...byDay.entries()]
    .sort((a, b) => a[0].localeCompare(b[0]))
    .map(([date, acc]) => ({
      id: date,
      date,
      label: longDate(date),
      metrics: acc.metrics,
      notes: '',
      source: 'import' as const,
    }))

  return { days, metricsSeen: [...metricsSeen].sort() }
}

function numField(e: Record<string, unknown>, fields: string[]): number | null {
  for (const f of fields) {
    const v = e[f]
    if (typeof v === 'number') return v
  }
  return null
}

const round2 = (v: number) => Math.round(v * 100) / 100

export async function parseHealthAutoExportFile(file: File): Promise<HAESummary> {
  return parseHealthAutoExport(JSON.parse(await file.text()))
}
