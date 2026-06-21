import type { DayEntry } from '../engine/types'
import { longDate } from '../lib/format'

// ─────────────────────────────────────────────────────────────────────────────
// Apple Health export parser.
//
// Apple's "Export All Health Data" produces export.zip → export.xml: one
// <Record .../> element per sample, often millions of them. We stream the file
// in chunks (never holding the whole thing in one string, never building a DOM)
// and fold each record into a per-day aggregate, then map those aggregates onto
// Lumen's metric keys.
//
// Sleep is bucketed by the morning you woke (the end date); everything else by
// its start date — matching how the Health app attributes a night's sleep.
// ─────────────────────────────────────────────────────────────────────────────

interface Avg {
  sum: number
  count: number
}
const avg = (a: Avg): number | null => (a.count > 0 ? a.sum / a.count : null)

interface DayAgg {
  date: string
  steps: number
  active_energy: number
  exercise_minutes: number
  stand_hours: number
  flights: number
  hydration_ml: number
  mindful_sec: number
  daylight_min: number
  rhr: Avg
  hrv: Avg
  resp: Avg
  spo2: Avg
  vo2max: number | null
  bmi: number | null
  bodymass_kg: number | null
  bodyfat_pct: number | null
  // sleep, in seconds, bucketed on the wake date
  asleep_sec: number
  inbed_sec: number
  deep_sec: number
  rem_sec: number
  awake_sec: number
}

function blankDay(date: string): DayAgg {
  return {
    date,
    steps: 0,
    active_energy: 0,
    exercise_minutes: 0,
    stand_hours: 0,
    flights: 0,
    hydration_ml: 0,
    mindful_sec: 0,
    daylight_min: 0,
    rhr: { sum: 0, count: 0 },
    hrv: { sum: 0, count: 0 },
    resp: { sum: 0, count: 0 },
    spo2: { sum: 0, count: 0 },
    vo2max: null,
    bmi: null,
    bodymass_kg: null,
    bodyfat_pct: null,
    asleep_sec: 0,
    inbed_sec: 0,
    deep_sec: 0,
    rem_sec: 0,
    awake_sec: 0,
  }
}

// Precompiled, reused across millions of records.
const RE_TYPE = /\btype="([^"]*)"/
const RE_UNIT = /\bunit="([^"]*)"/
const RE_VALUE = /\bvalue="([^"]*)"/
const RE_START = /\bstartDate="([^"]*)"/
const RE_END = /\bendDate="([^"]*)"/

const attr = (s: string, re: RegExp): string | undefined => re.exec(s)?.[1]

/** "2026-06-20 23:30:00 -0700" → epoch seconds (offset ignored; fine for durations). */
function tsToSec(s: string | undefined): number | null {
  if (!s || s.length < 19) return null
  const y = +s.slice(0, 4)
  const mo = +s.slice(5, 7)
  const d = +s.slice(8, 10)
  const h = +s.slice(11, 13)
  const mi = +s.slice(14, 16)
  const se = +s.slice(17, 19)
  if (Number.isNaN(y) || Number.isNaN(mo) || Number.isNaN(d)) return null
  return Date.UTC(y, mo - 1, d, h, mi, se) / 1000
}

export interface AppleHealthSummary {
  days: DayEntry[]
  recordCount: number
  /** Distinct HealthKit types actually seen, for a "what came in" readout. */
  typesSeen: string[]
}

export interface ParseOptions {
  onProgress?: (fraction: number) => void
}

export async function parseAppleHealthExport(
  file: File,
  opts: ParseOptions = {},
): Promise<AppleHealthSummary> {
  const byDay = new Map<string, DayAgg>()
  const typesSeen = new Set<string>()
  let recordCount = 0

  const get = (date: string): DayAgg => {
    let a = byDay.get(date)
    if (!a) {
      a = blankDay(date)
      byDay.set(date, a)
    }
    return a
  }

  const recordRe = /<Record\b([^>]*)>/g
  const CHUNK = 8 * 1024 * 1024
  const decoder = new TextDecoder('utf-8')
  let pending = ''

  for (let pos = 0; pos < file.size; pos += CHUNK) {
    const slice = file.slice(pos, Math.min(pos + CHUNK, file.size))
    const buf = await slice.arrayBuffer()
    pending += decoder.decode(buf, { stream: pos + CHUNK < file.size })

    recordRe.lastIndex = 0
    let lastEnd = 0
    let m: RegExpExecArray | null
    while ((m = recordRe.exec(pending))) {
      handleRecord(m[1], get, typesSeen)
      recordCount++
      lastEnd = recordRe.lastIndex
    }
    // Keep only the unparsed tail (a record tag possibly split across the boundary).
    pending = pending.slice(lastEnd)
    opts.onProgress?.(Math.min(1, (pos + CHUNK) / file.size))
  }
  opts.onProgress?.(1)

  const days = [...byDay.values()]
    .sort((a, b) => a.date.localeCompare(b.date))
    .map(aggToDay)

  return { days, recordCount, typesSeen: [...typesSeen].sort() }
}

function handleRecord(
  attrs: string,
  get: (date: string) => DayAgg,
  typesSeen: Set<string>,
): void {
  const type = attr(attrs, RE_TYPE)
  if (!type) return
  const short = type.replace('HKQuantityTypeIdentifier', '').replace('HKCategoryTypeIdentifier', '')
  typesSeen.add(short)

  const start = attr(attrs, RE_START)
  if (!start) return
  const startDate = start.slice(0, 10)
  const valueRaw = attr(attrs, RE_VALUE)
  const value = valueRaw == null ? NaN : Number(valueRaw)
  const unit = attr(attrs, RE_UNIT) ?? ''

  switch (type) {
    case 'HKQuantityTypeIdentifierStepCount':
      if (!Number.isNaN(value)) get(startDate).steps += value
      return
    case 'HKQuantityTypeIdentifierActiveEnergyBurned':
      if (!Number.isNaN(value)) get(startDate).active_energy += value
      return
    case 'HKQuantityTypeIdentifierAppleExerciseTime':
      if (!Number.isNaN(value)) get(startDate).exercise_minutes += value
      return
    case 'HKQuantityTypeIdentifierFlightsClimbed':
      if (!Number.isNaN(value)) get(startDate).flights += value
      return
    case 'HKQuantityTypeIdentifierTimeInDaylight':
      if (!Number.isNaN(value)) get(startDate).daylight_min += unit === 's' ? value / 60 : value
      return
    case 'HKQuantityTypeIdentifierDietaryWater':
      if (!Number.isNaN(value)) {
        // Apple usually stores mL; some sources use L.
        get(startDate).hydration_ml += /(^|\b)l$/i.test(unit) ? value * 1000 : value
      }
      return
    case 'HKCategoryTypeIdentifierAppleStandHour':
      if (valueRaw && valueRaw.includes('Stood')) get(startDate).stand_hours += 1
      return
    case 'HKCategoryTypeIdentifierMindfulSession': {
      const a = tsToSec(start)
      const b = tsToSec(attr(attrs, RE_END))
      if (a != null && b != null && b > a) get(startDate).mindful_sec += b - a
      return
    }
    case 'HKQuantityTypeIdentifierRestingHeartRate':
      if (!Number.isNaN(value)) push(get(startDate).rhr, value)
      return
    case 'HKQuantityTypeIdentifierHeartRateVariabilitySDNN':
      if (!Number.isNaN(value)) push(get(startDate).hrv, value)
      return
    case 'HKQuantityTypeIdentifierRespiratoryRate':
      if (!Number.isNaN(value)) push(get(startDate).resp, value)
      return
    case 'HKQuantityTypeIdentifierOxygenSaturation':
      if (!Number.isNaN(value)) push(get(startDate).spo2, value <= 1 ? value * 100 : value)
      return
    case 'HKQuantityTypeIdentifierVO2Max':
      if (!Number.isNaN(value)) get(startDate).vo2max = value
      return
    case 'HKQuantityTypeIdentifierBodyMassIndex':
      if (!Number.isNaN(value)) get(startDate).bmi = value
      return
    case 'HKQuantityTypeIdentifierBodyMass':
      if (!Number.isNaN(value)) {
        // Normalize to kg (exports may use lb).
        get(startDate).bodymass_kg = /lb/i.test(unit) ? value * 0.453592 : value
      }
      return
    case 'HKQuantityTypeIdentifierBodyFatPercentage':
      if (!Number.isNaN(value)) get(startDate).bodyfat_pct = value <= 1 ? value * 100 : value
      return
    case 'HKCategoryTypeIdentifierSleepAnalysis': {
      const a = tsToSec(start)
      const end = attr(attrs, RE_END)
      const b = tsToSec(end)
      if (a == null || b == null || b <= a) return
      const dur = b - a
      // Sleep belongs to the morning you woke up on.
      const wakeDate = (end ?? start).slice(0, 10)
      const day = get(wakeDate)
      const v = valueRaw ?? ''
      if (v.includes('InBed')) {
        day.inbed_sec += dur
      } else if (v.includes('Awake')) {
        day.awake_sec += dur
      } else if (v.includes('Asleep') || v.includes('Core') || v.includes('Deep') || v.includes('REM')) {
        day.asleep_sec += dur
        if (v.includes('Deep')) day.deep_sec += dur
        else if (v.includes('REM')) day.rem_sec += dur
      }
      return
    }
    default:
      return
  }
}

function push(a: Avg, v: number): void {
  a.sum += v
  a.count++
}

const clampPct = (n: number) => Math.max(0, Math.min(100, n))

/** Fold a day's aggregate into the Lumen metric keys (only keys with data). */
function aggToDay(a: DayAgg): DayEntry {
  const metrics: Record<string, number | null> = {}
  const set = (k: string, v: number | null) => {
    if (v != null && !Number.isNaN(v)) metrics[k] = Math.round(v * 100) / 100
  }

  if (a.steps > 0) set('steps', a.steps)
  if (a.active_energy > 0) set('active_energy', a.active_energy)
  if (a.exercise_minutes > 0) set('exercise_minutes', a.exercise_minutes)
  if (a.stand_hours > 0) set('stand_hours', a.stand_hours)
  if (a.flights > 0) set('flights_climbed', a.flights)
  if (a.daylight_min > 0) set('daylight_minutes', a.daylight_min)
  if (a.hydration_ml > 0) set('hydration', a.hydration_ml / 1000)
  if (a.mindful_sec > 0) set('mindful_minutes', a.mindful_sec / 60)

  set('resting_hr', avg(a.rhr))
  set('hrv', avg(a.hrv))
  set('resp_rate', avg(a.resp))
  const spo2 = avg(a.spo2)
  if (spo2 != null) set('blood_oxygen', spo2)
  set('vo2max', a.vo2max)
  set('bmi', a.bmi)
  set('body_mass', a.bodymass_kg)
  set('body_fat', a.bodyfat_pct)

  if (a.asleep_sec > 0) {
    const inbed = a.inbed_sec > 0 ? a.inbed_sec : a.asleep_sec + a.awake_sec
    set('sleep_hours', a.asleep_sec / 3600)
    if (inbed > 0) set('sleep_efficiency', clampPct((a.asleep_sec / inbed) * 100))
    set('deep_rem_pct', clampPct(((a.deep_sec + a.rem_sec) / a.asleep_sec) * 100))
  }

  return {
    id: a.date,
    date: a.date,
    label: longDate(a.date),
    metrics,
    notes: '',
    source: 'import',
  }
}
