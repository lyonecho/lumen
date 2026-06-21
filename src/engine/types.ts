// Core domain types for Lumen — a personal life operating system.
// Existence.io's idea, pointed at one human body: weighted health pillars roll
// up into a single daily Life Score. Quantitative attainment (vs a target) is
// blended with the occasional 0–10 felt-quality rating (energy, mood).

export type PillarKey =
  | 'sleep'
  | 'activity'
  | 'heart'
  | 'mind'
  | 'focus'
  | 'body'

export type Direction = 'higher_better' | 'lower_better' | 'target_band'

export type MetricFormat =
  | 'number'
  | 'percent'
  | 'rating10'
  | 'hours'
  | 'minutes'
  | 'bpm'
  | 'ms'
  | 'steps'
  | 'kcal'
  | 'kg'
  | 'liters'
  | 'vo2'
  | 'count'

/** Where a metric comes from — drives the "auto / manual" hint in the UI. */
export type MetricSource = 'apple_health' | 'screen_time' | 'manual'

export interface MetricDef {
  key: string
  name: string
  unit: string
  direction: Direction
  /** The numeric target. For target_band this is the band midpoint (display only). */
  target: number
  bandLow?: number
  bandHigh?: number
  /** Tolerance outside the band before attainment hits 0. Defaults to half the band width. */
  tolerance?: number
  /** Relative weight within the pillar (default 1). Keystone metrics weigh more. */
  weight?: number
  why: string
  format: MetricFormat
  /** Human-readable target, e.g. "≥ 10,000". */
  targetText: string
  source: MetricSource
}

export interface PillarDef {
  key: PillarKey
  name: string
  /** Why the pillar exists and what it guards. */
  description: string
  /** Default weight in the composite (0–100; all pillars sum to 100). */
  weight: number
  /** CSS custom property reference, e.g. "var(--pillar-sleep)". */
  colorVar: string
  metrics: MetricDef[]
}

export interface ScoreBand {
  min: number
  max: number
  label: string
  colorVar: string
}

/** A single day of data. The day is the atomic unit Lumen scores. */
export interface DayEntry {
  /** ISO date, also the id, e.g. "2026-06-21". */
  id: string
  date: string
  /** Display label, e.g. "Sat Jun 21". */
  label: string
  /** Per-metric values keyed by MetricDef.key. null = data gap (excluded from scoring). */
  metrics: Record<string, number | null>
  notes: string
  /** Where this day's data came from (informational). */
  source?: 'seed' | 'import' | 'manual'
}

/** A curated metric the app suggests the user add, with provenance. */
export interface MetricSuggestion {
  name: string
  pillar: PillarKey | 'cross'
  source: 'Apple Health' | 'Screen Time' | 'Manual / scale'
  why: string
}

export interface Profile {
  name: string
  units: 'imperial' | 'metric'
}

export interface LifeData {
  profile: Profile
  startDate: string
  days: DayEntry[]
  principles: string[]
}

// ── Computed results ────────────────────────────────────────────────────────

export interface MetricResult {
  def: MetricDef
  actual: number | null
  /** 0–100, or null if the metric has no data this day. */
  attainment: number | null
  gap: boolean
}

export interface PillarResult {
  def: PillarDef
  /** 0–100 weighted mean of metric attainments (gaps excluded). */
  score: number
  metrics: MetricResult[]
  /** At least one metric in the pillar has data (score is meaningful). */
  hasData: boolean
  /** At least one metric is missing data. */
  hasGap: boolean
}

export interface DayScore {
  day: DayEntry
  pillars: PillarResult[]
  /** Weighted composite before the recovery cap. */
  rawScore: number
  /** Final composite after the recovery cap. */
  score: number
  band: ScoreBand
  /** A recovery flag fired (severe sleep debt / low SpO₂) — score is capped. */
  flagged: boolean
  flagReason?: string
  /** Lowest-scoring pillar — the diagnosis headline. */
  worstPillar: PillarResult
  /** Highest-scoring pillar — the bright spot. */
  bestPillar: PillarResult
  /** Single worst-attaining metric across all pillars (null if all gaps). */
  worstMetric: MetricResult | null
}
