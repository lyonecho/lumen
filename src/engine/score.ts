import type {
  DayEntry,
  DayScore,
  MetricDef,
  MetricResult,
  PillarDef,
  PillarResult,
  ScoreBand,
} from './types'
import { BANDS, PILLARS } from './pillars'

const EPS = 1e-6
const clamp = (n: number, lo = 0, hi = 100) => Math.max(lo, Math.min(hi, n))

/** Cap the final Life Score at this when a recovery flag fires (top of "Steady"). */
export const RECOVERY_CAP = 49

/**
 * Per-metric attainment, 0–100. Returns null when there is no data (a "gap"),
 * so a missing reading never silently tanks or inflates a pillar.
 */
export function attainment(def: MetricDef, actual: number | null): number | null {
  if (actual == null || Number.isNaN(actual)) return null

  switch (def.direction) {
    case 'higher_better': {
      if (def.target <= 0) return actual > 0 ? 100 : 0
      return clamp((100 * actual) / def.target)
    }
    case 'lower_better': {
      if (actual <= def.target) return 100
      return clamp((100 * def.target) / Math.max(actual, EPS))
    }
    case 'target_band': {
      const low = def.bandLow ?? def.target
      const high = def.bandHigh ?? def.target
      if (actual >= low && actual <= high) return 100
      const distance = actual < low ? low - actual : actual - high
      const tol = def.tolerance ?? Math.max((high - low) / 2, EPS)
      return clamp(100 - (distance / tol) * 100)
    }
  }
}

/** Roll a pillar's metric attainments into a 0–100 score (weighted mean, gaps excluded). */
export function scorePillar(
  def: PillarDef,
  metrics: Record<string, number | null>,
): PillarResult {
  const results: MetricResult[] = def.metrics.map((m) => {
    const actual = metrics[m.key] ?? null
    const att = attainment(m, actual)
    return { def: m, actual, attainment: att, gap: att == null }
  })

  const scored = results.filter((r) => r.attainment != null)
  let score = 0
  if (scored.length > 0) {
    const wsum = scored.reduce((s, r) => s + (r.def.weight ?? 1), 0)
    const num = scored.reduce(
      (s, r) => s + (r.def.weight ?? 1) * (r.attainment as number),
      0,
    )
    score = Math.round(num / Math.max(wsum, EPS))
  }

  return {
    def,
    score: clamp(score),
    metrics: results,
    hasData: scored.length > 0,
    hasGap: results.some((r) => r.gap),
  }
}

export function bandFor(score: number, bands: ScoreBand[] = BANDS): ScoreBand {
  const s = clamp(score)
  const sorted = [...bands].sort((a, b) => a.min - b.min)
  let match = sorted[0]
  for (const b of sorted) {
    if (s >= b.min) match = b
  }
  return match
}

/** Normalize a weight map so the provided pillars sum to 100. */
function normalizedWeights(
  pillars: PillarDef[],
  weights: Record<string, number>,
): Record<string, number> {
  const total = pillars.reduce((s, p) => s + (weights[p.key] ?? p.weight), 0)
  const out: Record<string, number> = {}
  for (const p of pillars) {
    out[p.key] = total > 0 ? ((weights[p.key] ?? p.weight) / total) * 100 : 0
  }
  return out
}

/**
 * Score a full day: each pillar, the weighted composite, the recovery cap, the
 * band, and the diagnosis (worst pillar + worst metric, plus the bright spot).
 *
 * The recovery cap is the health analogue of a hard veto: when the body is
 * clearly under-recovered (severe sleep debt) or a vital reads low (SpO₂), a
 * high activity or focus score should not let the day read "Peak."
 */
export function scoreDay(
  day: DayEntry,
  weights: Record<string, number>,
  pillars: PillarDef[] = PILLARS,
  bands: ScoreBand[] = BANDS,
): DayScore {
  const pillarResults = pillars.map((p) => scorePillar(p, day.metrics))
  const w = normalizedWeights(pillars, weights)

  // Only pillars that carry data count toward the composite. A pillar with no
  // readings at all (e.g. Screen Time before you've imported it) is excluded and
  // the remaining weights are renormalized — a partial day is scored on what's
  // known, never penalized to zero for what simply hasn't synced yet.
  const active = pillarResults.filter((pr) => pr.hasData)
  const activeWeight = active.reduce((s, pr) => s + w[pr.def.key], 0)
  const rawScore =
    activeWeight > 0
      ? Math.round(active.reduce((s, pr) => s + (w[pr.def.key] / activeWeight) * pr.score, 0))
      : 0

  // Recovery flag: severe sleep debt, or a low blood-oxygen reading.
  const sleep = day.metrics['sleep_hours']
  const spo2 = day.metrics['blood_oxygen']
  let flagged = false
  let flagReason: string | undefined
  if (sleep != null && sleep < 5) {
    flagged = true
    flagReason = `Severe sleep debt (${sleep.toFixed(1)} h) — prioritize recovery`
  } else if (spo2 != null && spo2 < 92) {
    flagged = true
    flagReason = `Low blood oxygen (${Math.round(spo2)}%) — worth checking`
  }
  const score = flagged ? Math.min(rawScore, RECOVERY_CAP) : rawScore

  // Rank only pillars with data so an un-synced pillar isn't always "weakest at 0".
  const ranked = (active.length ? active : pillarResults).slice().sort((a, b) => a.score - b.score)
  const worstPillar = ranked[0]
  const bestPillar = ranked[ranked.length - 1]
  const allMetrics = pillarResults.flatMap((pr) => pr.metrics)
  const scoredMetrics = allMetrics.filter((m) => m.attainment != null)
  const worstMetric =
    scoredMetrics.length > 0
      ? [...scoredMetrics].sort(
          (a, b) => (a.attainment as number) - (b.attainment as number),
        )[0]
      : null

  return {
    day,
    pillars: pillarResults,
    rawScore: clamp(rawScore),
    score: clamp(score),
    band: bandFor(score, bands),
    flagged,
    flagReason,
    worstPillar,
    bestPillar,
    worstMetric,
  }
}

/** Score every day in order. */
export function scoreAll(
  days: DayEntry[],
  weights: Record<string, number>,
): DayScore[] {
  return days.map((d) => scoreDay(d, weights))
}

/** Day-over-day composite delta for the day at index i (null for the first day). */
export function compositeDelta(scores: DayScore[], i: number): number | null {
  if (i <= 0 || i >= scores.length) return null
  return scores[i].score - scores[i - 1].score
}

/** Trailing mean of the composite over the last `n` days up to and including i. */
export function trailingAvg(scores: DayScore[], i: number, n = 7): number | null {
  if (i < 0 || i >= scores.length) return null
  const start = Math.max(0, i - n + 1)
  const slice = scores.slice(start, i + 1)
  if (slice.length === 0) return null
  return Math.round(slice.reduce((s, x) => s + x.score, 0) / slice.length)
}
