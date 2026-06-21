import type { DayEntry } from '../engine/types'
import { longDate } from '../lib/format'

// Screen Time has no official iPhone export, so Lumen accepts it three ways:
//   1. Manual entry (handled in the Import view UI).
//   2. A JSON array — the format the bundled macOS tool (tools/screentime_mac.py)
//      emits from the local Screen Time database.
//   3. A CSV with a header row.
//
// Recognized fields per day: date, screen_hours (or screen_minutes), pickups,
// social_minutes, notifications.

interface RawScreen {
  date?: string
  day?: string
  screen_hours?: number | string
  screen_minutes?: number | string
  pickups?: number | string
  social_minutes?: number | string
  notifications?: number | string
}

function toDay(r: RawScreen): DayEntry | null {
  const date = (r.date ?? r.day ?? '').toString().slice(0, 10)
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) return null
  const metrics: Record<string, number | null> = {}
  const num = (v: unknown): number | null => {
    if (v == null || v === '') return null
    const n = Number(v)
    return Number.isNaN(n) ? null : n
  }

  let hours = num(r.screen_hours)
  if (hours == null) {
    const mins = num(r.screen_minutes)
    if (mins != null) hours = mins / 60
  }
  if (hours != null) metrics.screen_hours = Math.round(hours * 100) / 100
  const pickups = num(r.pickups)
  if (pickups != null) metrics.pickups = pickups
  const social = num(r.social_minutes)
  if (social != null) metrics.social_minutes = social
  const notifs = num(r.notifications)
  if (notifs != null) metrics.notifications = notifs

  if (Object.keys(metrics).length === 0) return null
  return { id: date, date, label: longDate(date), metrics, notes: '', source: 'import' }
}

export function parseScreenTimeText(text: string): DayEntry[] {
  const trimmed = text.trim()
  if (!trimmed) return []

  // JSON path.
  if (trimmed.startsWith('[') || trimmed.startsWith('{')) {
    const parsed = JSON.parse(trimmed)
    const rows: RawScreen[] = Array.isArray(parsed)
      ? parsed
      : Array.isArray(parsed.days)
        ? parsed.days
        : [parsed]
    return rows.map(toDay).filter((d): d is DayEntry => d !== null)
  }

  // CSV path.
  const lines = trimmed.split(/\r?\n/).filter((l) => l.trim())
  if (lines.length < 2) return []
  const header = lines[0].split(',').map((h) => h.trim().toLowerCase())
  const rows: RawScreen[] = []
  for (let i = 1; i < lines.length; i++) {
    const cells = lines[i].split(',')
    const row: Record<string, string> = {}
    header.forEach((h, j) => (row[h] = (cells[j] ?? '').trim()))
    rows.push(row as RawScreen)
  }
  return rows.map(toDay).filter((d): d is DayEntry => d !== null)
}

export async function parseScreenTimeFile(file: File): Promise<DayEntry[]> {
  return parseScreenTimeText(await file.text())
}

/** Build a single day's Screen Time entry from the manual-entry form. */
export function manualScreenDay(
  date: string,
  screenHours: number | null,
  pickups: number | null,
  socialMinutes: number | null,
): DayEntry {
  const metrics: Record<string, number | null> = {}
  if (screenHours != null) metrics.screen_hours = screenHours
  if (pickups != null) metrics.pickups = pickups
  if (socialMinutes != null) metrics.social_minutes = socialMinutes
  return { id: date, date, label: longDate(date), metrics, notes: '', source: 'manual' }
}
