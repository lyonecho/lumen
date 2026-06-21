# Lumen — your personal Life OS

An Existence.io-style dashboard for **one body**: your Apple Watch / iPhone
health data and Screen Time fold into six weighted pillars and a single daily
**Life Score** (0–100). Built for personal use — everything runs locally in your
browser, and no data ever leaves your machine.

> Why a dashboard and not a live app? Apple locks Health data (HealthKit) to
> native iOS apps only — a web app can't read it live. So Lumen reads an
> **export** instead. It's the same pattern that keeps your data 100% on your
> device, with none of the App Store / Xcode overhead.

## Run it

```bash
cd lumen
npm install      # already installed if cloned from the workspace
npm run dev      # → http://localhost:5193
```

It opens on **demo data** (45 realistic days) so every view is alive before you
import anything. Replace it with your real numbers from the **Import** tab.

## The six pillars

| Pillar | Weight | What it watches | Source |
|---|---|---|---|
| **Sleep & Recovery** | 22% | hours asleep, efficiency, deep+REM share, bedtime regularity | Apple Health |
| **Activity & Movement** | 18% | steps, exercise minutes, active energy, stand hours | Apple Health |
| **Heart & Cardio** | 18% | resting HR, HRV, VO₂ max | Apple Health |
| **Mind & Stress** | 16% | energy/mood (you rate it), mindful minutes, daylight | mixed |
| **Focus & Screen Time** | 14% | screen time, pickups, social/entertainment minutes | Screen Time |
| **Body & Vitals** | 12% | BMI, hydration, blood oxygen | Apple Health |

Weights are yours to retune in **Settings** — "good" is judged against the
balance you choose. The score always normalizes to 100%, and **pillars you
haven't synced yet are excluded** rather than counted as zero, so a partial
import is scored fairly on what's known.

### The recovery flag

Like a WHOOP/Oura readiness cap: a day with **severe sleep debt (< 5 h)** or a
**low blood-oxygen reading (< 92%)** gets its Life Score capped — a busy,
high-activity day shouldn't read as "Peak" when the body is clearly
under-recovered.

## Getting your data in (Import tab)

### 1. Apple Health (the full picture)
iPhone → **Health** → tap your photo → **Export All Health Data** → AirDrop the
`export.zip` to this Mac → unzip → pick `export.xml`. Lumen **streams** the file,
so multi-hundred-MB exports are fine. It parses steps, sleep stages, HR/HRV,
VO₂ max, SpO₂, daylight, mindful minutes, hydration, BMI, and more.

### 2. Health Auto Export (stay current automatically)
The iOS app **Health Auto Export** can write a daily JSON to iCloud Drive on a
schedule. Point it at a folder and re-import the JSON here to keep Lumen fresh
without manual exports — the closest thing to live sync a web app can do.

### 3. Screen Time
No clean iPhone export exists, so either:
- type today's numbers into the **manual form**, or
- run the bundled tool and import its JSON:
  ```bash
  python3 tools/screentime_mac.py --days 90 > screentime.json
  ```
  (Needs **Full Disk Access** for your terminal — see the script header.)

## Want a true native app instead?

If live, automatic sync matters more than the zero-setup web app, the real
Existence-equivalent is a **SwiftUI + HealthKit** iOS app you build in Xcode.
Lumen's pillar/scoring model ports over directly; the catch is Apple still keeps
**Screen Time data opaque** even to native apps. Ask and I'll scaffold it.

## Project layout

```
src/
  engine/     types, pillars, scoring (Life Score + recovery cap), suggestions
  parse/      appleHealth.ts (streaming), healthAutoExport.ts, screenTime.ts, merge.ts
  state/      store.tsx (reducer + localStorage persistence)
  views/      Today, Daily Log, Pillars, Trends, Import, Settings
  components/ App, Sidebar, Topbar, charts, ui, icons
  styles/     design tokens (dark/light), base, app
tools/
  gen-seed.mjs        regenerate the demo data
  screentime_mac.py   export macOS Screen Time → Lumen JSON
```

Built with Vite + React + TypeScript, zero runtime dependencies beyond React.
Reset to demo data any time from **Settings → Reset**.
