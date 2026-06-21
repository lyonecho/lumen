// Generates src/data/seed.json — ~6 weeks of realistic personal health + screen
// time so Lumen is alive on first load. Deterministic (seeded RNG) so re-runs
// produce the same demo. Replace by importing your real Apple Health export.
import { writeFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { dirname, join } from 'node:path'

const here = dirname(fileURLToPath(import.meta.url))
const OUT = join(here, '..', 'src', 'data', 'seed.json')

// Mulberry32 seeded PRNG.
function rng(seed) {
  let a = seed >>> 0
  return () => {
    a |= 0
    a = (a + 0x6d2b79f5) | 0
    let t = Math.imul(a ^ (a >>> 15), 1 | a)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}
const rand = rng(424242)
const gauss = () => (rand() + rand() + rand() + rand() - 2) / 2 // ~N(0,~0.4), bounded
const clamp = (n, lo, hi) => Math.max(lo, Math.min(hi, n))
const r1 = (n) => Math.round(n * 10) / 10
const r2 = (n) => Math.round(n * 100) / 100

const MONTHS = ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec']
const DOW = ['Sun','Mon','Tue','Wed','Thu','Fri','Sat']

const DAYS = 45
const END = Date.UTC(2026, 5, 21, 12) // Sun Jun 21 2026
const dayMs = 86400000

const days = []
for (let i = 0; i < DAYS; i++) {
  const t = i / (DAYS - 1) // 0 → 1 improvement ramp
  const dt = new Date(END - (DAYS - 1 - i) * dayMs)
  const y = dt.getUTCFullYear(), mo = dt.getUTCMonth(), d = dt.getUTCDate()
  const iso = `${y}-${String(mo + 1).padStart(2, '0')}-${String(d).padStart(2, '0')}`
  const dow = dt.getUTCDay()
  const weekend = dow === 0 || dow === 6
  const label = `${DOW[dow]} ${MONTHS[mo]} ${d}`

  const m = {}

  // Sleep — gentle improvement, weekend lie-ins, one rough night.
  let sleepH = 7.1 + t * 0.7 + (weekend ? 0.5 : 0) + gauss() * 0.9
  const roughNight = i === 31
  if (roughNight) sleepH = 4.6
  sleepH = clamp(sleepH, 4.3, 9.4)
  m.sleep_hours = r1(sleepH)
  m.sleep_efficiency = r1(clamp(88 + t * 4 + gauss() * 3 - (roughNight ? 8 : 0), 78, 97))
  m.deep_rem_pct = r1(clamp(36 + t * 5 + gauss() * 4 - (roughNight ? 7 : 0), 26, 49))
  m.sleep_consistency = Math.round(clamp(42 - t * 18 + gauss() * 14, 8, 75))

  // Activity — weekends a bit higher, rough-night day lower.
  const energyHit = roughNight ? 0.6 : 1
  m.steps = Math.round(clamp((7600 + t * 2600 + (weekend ? 1500 : 0) + gauss() * 2600) * energyHit, 3200, 16000))
  m.exercise_minutes = Math.round(clamp((24 + t * 16 + (weekend ? 8 : 0) + gauss() * 18) * energyHit, 0, 78))
  m.active_energy = Math.round(clamp((420 + t * 180 + gauss() * 170) * energyHit, 180, 940))
  m.stand_hours = Math.round(clamp(10 + t * 2.5 + gauss() * 2.5, 6, 15))

  // Heart — resting HR drifts down, HRV up, VO2max slowly up.
  m.resting_hr = Math.round(clamp(63 - t * 5 + gauss() * 2.2 + (roughNight ? 6 : 0), 51, 74))
  m.hrv = Math.round(clamp(42 + t * 14 + gauss() * 8 - (roughNight ? 10 : 0), 26, 78))
  m.vo2max = r1(clamp(40.2 + t * 2.6 + gauss() * 0.5, 38, 45))

  // Mind — subjective rating tracks sleep; mindfulness & daylight have gaps.
  m.energy_rating = Math.round(clamp(5.5 + (sleepH - 7) * 1.1 + t * 0.8 + gauss() * 1.4, 2, 10))
  m.mindful_minutes = rand() < 0.45 ? null : Math.round(clamp(6 + t * 8 + gauss() * 7, 0, 25))
  m.daylight_minutes = rand() < 0.15 ? null : Math.round(clamp(22 + t * 16 + (weekend ? 18 : 0) + gauss() * 18, 0, 95))

  // Focus & Screen Time — total trends down, weekends higher.
  m.screen_hours = r1(clamp(4.6 - t * 1.6 + (weekend ? 0.9 : 0) + gauss() * 1.0, 1.6, 7.2))
  m.pickups = Math.round(clamp(78 - t * 26 + gauss() * 18 + (weekend ? 10 : 0), 28, 130))
  m.social_minutes = Math.round(clamp(70 - t * 30 + (weekend ? 22 : 0) + gauss() * 22, 8, 130))

  // Body — BMI eases down; hydration & SpO2 mostly present.
  m.bmi = r1(clamp(24.2 - t * 0.7 + gauss() * 0.12, 22.8, 24.6))
  m.hydration = rand() < 0.25 ? null : r1(clamp(1.9 + t * 0.7 + gauss() * 0.5, 1.0, 3.4))
  m.blood_oxygen = Math.round(clamp(97 + gauss() * 1.1, 93, 100))

  days.push({
    id: iso,
    date: iso,
    label,
    metrics: m,
    notes: roughNight ? 'Terrible sleep — late call + too much coffee. Easy day tomorrow.' : '',
    source: 'seed',
  })
}

const seed = {
  profile: { name: 'You', units: 'imperial' },
  startDate: days[0].date,
  days,
  principles: [
    'Protect sleep first — almost everything downstream rides on it.',
    'Move every day; consistency beats intensity.',
    'Sunlight early, screens late.',
    'Recovery is a metric, not a reward for working hard.',
    'Track to notice, not to obsess — read the trend, not the dot.',
  ],
}

writeFileSync(OUT, JSON.stringify(seed, null, 2) + '\n')
console.log(`Wrote ${days.length} days → ${OUT}`)
console.log(`Latest day (${days.at(-1).date}) sample:`, JSON.stringify(days.at(-1).metrics))
