import { useRef, useState } from 'react'
import { useStore } from '../state/store'
import { Card } from '../components/ui'
import { SUGGESTIONS } from '../engine/suggestions'
import { PILLARS } from '../engine/pillars'
import { parseAppleHealthExport } from '../parse/appleHealth'
import { parseHealthAutoExportFile } from '../parse/healthAutoExport'
import { parseScreenTimeFile, manualScreenDay } from '../parse/screenTime'
import { metricCoverage } from '../parse/merge'
import type { DayEntry } from '../engine/types'
import { shortDate } from '../lib/format'
import { IconApple, IconImport, IconFocus, IconSpark, IconCheck, IconAlert } from '../icons'

type Status = 'idle' | 'parsing' | 'done' | 'error'

interface Result {
  days: number
  metrics: number
  range: string
  detail?: string
}

function summarize(days: DayEntry[], detail?: string): Result {
  const range =
    days.length > 0 ? `${shortDate(days[0].date)} – ${shortDate(days[days.length - 1].date)}` : '—'
  return { days: days.length, metrics: metricCoverage(days), range, detail }
}

const PILLAR_NAME: Record<string, string> = Object.fromEntries(
  PILLARS.map((p) => [p.key, p.name.split(' ')[0].replace('&', '')]),
)

export function ImportView() {
  const { state, dispatch } = useStore()
  const lastDay = state.days[state.days.length - 1]?.date ?? ''

  const ahRef = useRef<HTMLInputElement>(null)
  const haeRef = useRef<HTMLInputElement>(null)
  const stRef = useRef<HTMLInputElement>(null)

  const [ah, setAh] = useState<{ status: Status; progress: number; result?: Result; error?: string }>({
    status: 'idle',
    progress: 0,
  })
  const [hae, setHae] = useState<{ status: Status; result?: Result; error?: string }>({ status: 'idle' })
  const [st, setSt] = useState<{ status: Status; result?: Result; error?: string }>({ status: 'idle' })

  // Manual Screen Time form.
  const [mDate, setMDate] = useState(lastDay)
  const [mScreen, setMScreen] = useState('')
  const [mPickups, setMPickups] = useState('')
  const [mSocial, setMSocial] = useState('')
  const [mDone, setMDone] = useState(false)

  async function onAppleHealth(file: File) {
    setAh({ status: 'parsing', progress: 0 })
    try {
      const res = await parseAppleHealthExport(file, {
        onProgress: (f) => setAh((s) => ({ ...s, progress: f })),
      })
      if (res.days.length === 0) {
        setAh({ status: 'error', progress: 1, error: 'No health records found. Make sure you picked export.xml (not the .zip).' })
        return
      }
      dispatch({ type: 'MERGE_DAYS', days: res.days })
      setAh({
        status: 'done',
        progress: 1,
        result: summarize(res.days, `${res.recordCount.toLocaleString()} records · ${res.typesSeen.length} data types`),
      })
    } catch (e) {
      setAh({ status: 'error', progress: 1, error: e instanceof Error ? e.message : 'Parse failed' })
    }
  }

  async function onHAE(file: File) {
    setHae({ status: 'parsing' })
    try {
      const res = await parseHealthAutoExportFile(file)
      if (res.days.length === 0) {
        setHae({ status: 'error', error: 'No recognized metrics in that JSON.' })
        return
      }
      dispatch({ type: 'MERGE_DAYS', days: res.days })
      setHae({ status: 'done', result: summarize(res.days, `${res.metricsSeen.length} metric streams`) })
    } catch (e) {
      setHae({ status: 'error', error: e instanceof Error ? e.message : 'Parse failed' })
    }
  }

  async function onScreenTimeFile(file: File) {
    setSt({ status: 'parsing' })
    try {
      const days = await parseScreenTimeFile(file)
      if (days.length === 0) {
        setSt({ status: 'error', error: 'No rows found. Expecting JSON or CSV with date + screen_hours/pickups.' })
        return
      }
      dispatch({ type: 'MERGE_DAYS', days })
      setSt({ status: 'done', result: summarize(days) })
    } catch (e) {
      setSt({ status: 'error', error: e instanceof Error ? e.message : 'Parse failed' })
    }
  }

  function applyManual() {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(mDate)) return
    const num = (s: string) => (s.trim() === '' ? null : Number(s))
    const day = manualScreenDay(mDate, num(mScreen), num(mPickups), num(mSocial))
    if (Object.keys(day.metrics).length === 0) return
    dispatch({ type: 'MERGE_DAYS', days: [day] })
    setMDone(true)
    setTimeout(() => setMDone(false), 2400)
    setMScreen('')
    setMPickups('')
    setMSocial('')
  }

  const bySource = {
    'Apple Health': SUGGESTIONS.filter((s) => s.source === 'Apple Health'),
    'Screen Time': SUGGESTIONS.filter((s) => s.source === 'Screen Time'),
    'Manual / scale': SUGGESTIONS.filter((s) => s.source === 'Manual / scale'),
  }

  return (
    <div className="stack" style={{ gap: 'var(--sp-9)' }}>
      <div>
        <h1 className="section-title">Connect your data</h1>
        <p className="section-lead">
          Apple locks Health data to the device, so Lumen reads an export rather than syncing live.
          It all stays in this browser — nothing is uploaded anywhere. Import once to replace the
          demo data with yours; re-import any time to update.
        </p>
      </div>

      {/* Apple Health */}
      <Card
        eyebrow={
          <span className="row" style={{ gap: 'var(--sp-3)' }}>
            <IconApple width={15} height={15} /> Apple Health
          </span>
        }
        title="Import your Health export"
      >
        <ol className="howto">
          <li>On your iPhone, open <b>Health</b> → tap your photo (top-right) → <b>Export All Health Data</b>.</li>
          <li>Save / AirDrop the <code>export.zip</code> to this Mac and unzip it.</li>
          <li>Select the <code>export.xml</code> inside (often large — Lumen streams it, so big files are fine).</li>
        </ol>
        <input
          ref={ahRef}
          type="file"
          accept=".xml,text/xml"
          hidden
          onChange={(e) => e.target.files?.[0] && onAppleHealth(e.target.files[0])}
        />
        <div className="row" style={{ gap: 'var(--sp-5)', marginTop: 'var(--sp-5)', flexWrap: 'wrap' }}>
          <button
            className="btn btn-primary"
            onClick={() => ahRef.current?.click()}
            disabled={ah.status === 'parsing'}
          >
            <IconImport width={16} height={16} />
            {ah.status === 'parsing' ? 'Parsing…' : 'Choose export.xml'}
          </button>
          {ah.status === 'parsing' && (
            <div className="progress" style={{ flex: 1, minWidth: 160 }}>
              <div className="progress-fill" style={{ width: `${Math.round(ah.progress * 100)}%` }} />
            </div>
          )}
        </div>
        {ah.status === 'done' && ah.result && <ResultBanner result={ah.result} />}
        {ah.status === 'error' && <ErrorBanner message={ah.error} />}
      </Card>

      {/* Health Auto Export + Screen Time, side by side */}
      <div className="grid-2">
        <Card
          eyebrow="Stay current automatically"
          title="Health Auto Export (JSON)"
        >
          <p className="muted" style={{ fontSize: 'var(--fs-sm)', marginBottom: 'var(--sp-5)' }}>
            The iOS app <b>Health Auto Export</b> can drop a daily JSON to iCloud Drive on a schedule —
            point it at a folder and re-import here to keep Lumen fresh without manual exports.
          </p>
          <input
            ref={haeRef}
            type="file"
            accept=".json,application/json"
            hidden
            onChange={(e) => e.target.files?.[0] && onHAE(e.target.files[0])}
          />
          <button className="btn btn-ghost" onClick={() => haeRef.current?.click()} disabled={hae.status === 'parsing'}>
            <IconImport width={16} height={16} />
            {hae.status === 'parsing' ? 'Parsing…' : 'Choose JSON'}
          </button>
          {hae.status === 'done' && hae.result && <ResultBanner result={hae.result} />}
          {hae.status === 'error' && <ErrorBanner message={hae.error} />}
        </Card>

        <Card
          eyebrow={
            <span className="row" style={{ gap: 'var(--sp-3)' }}>
              <IconFocus width={15} height={15} /> Screen Time
            </span>
          }
          title="Add today's screen numbers"
        >
          <p className="muted" style={{ fontSize: 'var(--fs-sm)', marginBottom: 'var(--sp-5)' }}>
            Screen Time has no clean export, so glance at <b>Settings → Screen Time</b> and type it in —
            or import a JSON/CSV (e.g. from the bundled <code>tools/screentime_mac.py</code>).
          </p>
          <div className="field-grid">
            <label className="field">
              <span>Date</span>
              <input className="input" type="date" value={mDate} onChange={(e) => setMDate(e.target.value)} />
            </label>
            <label className="field">
              <span>Screen time (h)</span>
              <input className="input tnum" type="number" step="0.1" placeholder="3.2" value={mScreen} onChange={(e) => setMScreen(e.target.value)} />
            </label>
            <label className="field">
              <span>Pickups</span>
              <input className="input tnum" type="number" placeholder="48" value={mPickups} onChange={(e) => setMPickups(e.target.value)} />
            </label>
            <label className="field">
              <span>Social (min)</span>
              <input className="input tnum" type="number" placeholder="40" value={mSocial} onChange={(e) => setMSocial(e.target.value)} />
            </label>
          </div>
          <div className="row" style={{ gap: 'var(--sp-4)', marginTop: 'var(--sp-5)' }}>
            <button className="btn btn-primary btn-sm" onClick={applyManual}>
              {mDone ? <><IconCheck width={15} height={15} /> Saved</> : 'Save day'}
            </button>
            <input
              ref={stRef}
              type="file"
              accept=".json,.csv,text/csv,application/json"
              hidden
              onChange={(e) => e.target.files?.[0] && onScreenTimeFile(e.target.files[0])}
            />
            <button className="btn btn-ghost btn-sm" onClick={() => stRef.current?.click()} disabled={st.status === 'parsing'}>
              {st.status === 'parsing' ? 'Parsing…' : 'Import JSON / CSV'}
            </button>
          </div>
          {st.status === 'done' && st.result && <ResultBanner result={st.result} />}
          {st.status === 'error' && <ErrorBanner message={st.error} />}
        </Card>
      </div>

      {/* Suggested metrics */}
      <Card
        eyebrow={
          <span className="row" style={{ gap: 'var(--sp-3)' }}>
            <IconSpark width={15} height={15} /> Grow the picture
          </span>
        }
        title="Other metrics worth pulling in"
      >
        <p className="muted" style={{ fontSize: 'var(--fs-sm)', marginBottom: 'var(--sp-6)' }}>
          Everything below already records on an Apple Watch / iPhone, a smart scale, or a quick
          manual log — high-signal additions if you want to deepen a pillar. Tell me which appeal and
          I'll wire them into the score.
        </p>
        <div className="stack" style={{ gap: 'var(--sp-8)' }}>
          {(Object.keys(bySource) as Array<keyof typeof bySource>).map((src) => (
            <div key={src}>
              <div className="eyebrow" style={{ marginBottom: 'var(--sp-4)' }}>{src}</div>
              <div className="suggest-grid">
                {bySource[src].map((s) => (
                  <div className="suggest" key={s.name}>
                    <div className="suggest-head">
                      <span className="suggest-name">{s.name}</span>
                      {s.pillar !== 'cross' && (
                        <span className="suggest-pillar">{PILLAR_NAME[s.pillar] ?? s.pillar}</span>
                      )}
                    </div>
                    <p className="suggest-why">{s.why}</p>
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>
      </Card>
    </div>
  )
}

function ResultBanner({ result }: { result: Result }) {
  return (
    <div className="import-result">
      <span className="import-result-icon"><IconCheck width={16} height={16} /></span>
      <span>
        Imported <b className="tnum">{result.days}</b> days ({result.range}) ·{' '}
        <b className="tnum">{result.metrics}</b> metrics
        {result.detail ? ` · ${result.detail}` : ''}. Merged into your timeline.
      </span>
    </div>
  )
}

function ErrorBanner({ message }: { message?: string }) {
  return (
    <div className="veto-flag" style={{ marginTop: 'var(--sp-5)' }}>
      <IconAlert width={16} height={16} />
      <span>{message ?? 'Something went wrong reading that file.'}</span>
    </div>
  )
}
