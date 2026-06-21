import {
  createContext,
  useContext,
  useEffect,
  useMemo,
  useReducer,
  type ReactNode,
} from 'react'
import type { DayEntry, DayScore, LifeData, Profile } from '../engine/types'
import { DEFAULT_WEIGHTS } from '../engine/pillars'
import { scoreAll } from '../engine/score'
import { mergeDays } from '../parse/merge'
import seedJson from '../data/seed.json'

const seed = seedJson as unknown as LifeData

export type Theme = 'dark' | 'light'
export type Density = 'comfortable' | 'compact'

export interface AppState {
  profile: Profile
  startDate: string
  days: DayEntry[]
  principles: string[]
  weights: Record<string, number>
  currentDayId: string
  theme: Theme
  density: Density
  sidebarCollapsed: boolean
}

type Action =
  | { type: 'SET_CURRENT_DAY'; dayId: string }
  | { type: 'UPDATE_METRIC'; dayId: string; metricKey: string; value: number | null }
  | { type: 'UPDATE_NOTES'; dayId: string; value: string }
  | { type: 'MERGE_DAYS'; days: DayEntry[] }
  | { type: 'SET_WEIGHTS'; weights: Record<string, number> }
  | { type: 'SET_PROFILE'; profile: Partial<Profile> }
  | { type: 'SET_THEME'; theme: Theme }
  | { type: 'SET_DENSITY'; density: Density }
  | { type: 'TOGGLE_SIDEBAR' }
  | { type: 'RESET' }

const STORAGE_KEY = 'lumen.v1'

function lastDayId(days: DayEntry[]): string {
  return days[days.length - 1]?.id ?? ''
}

function freshState(): AppState {
  return {
    profile: { ...seed.profile },
    startDate: seed.startDate,
    days: structuredClone(seed.days),
    principles: [...seed.principles],
    weights: { ...DEFAULT_WEIGHTS },
    currentDayId: lastDayId(seed.days),
    theme: 'dark',
    density: 'comfortable',
    sidebarCollapsed: false,
  }
}

function loadState(): AppState {
  const base = freshState()
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (!raw) return base
    const saved = JSON.parse(raw) as Partial<AppState>
    const days = Array.isArray(saved.days) && saved.days.length ? saved.days : base.days
    return {
      ...base,
      ...saved,
      profile: { ...base.profile, ...(saved.profile ?? {}) },
      weights: { ...DEFAULT_WEIGHTS, ...(saved.weights ?? {}) },
      days,
      principles:
        Array.isArray(saved.principles) && saved.principles.length
          ? saved.principles
          : base.principles,
      // A persisted currentDayId may point at a day that no longer exists.
      currentDayId: days.some((d) => d.id === saved.currentDayId)
        ? (saved.currentDayId as string)
        : lastDayId(days),
    }
  } catch {
    return base
  }
}

function reducer(state: AppState, action: Action): AppState {
  switch (action.type) {
    case 'SET_CURRENT_DAY':
      return { ...state, currentDayId: action.dayId }
    case 'UPDATE_METRIC':
      return {
        ...state,
        days: state.days.map((d) =>
          d.id === action.dayId
            ? { ...d, metrics: { ...d.metrics, [action.metricKey]: action.value } }
            : d,
        ),
      }
    case 'UPDATE_NOTES':
      return {
        ...state,
        days: state.days.map((d) =>
          d.id === action.dayId ? { ...d, notes: action.value } : d,
        ),
      }
    case 'MERGE_DAYS': {
      const days = mergeDays(state.days, action.days)
      return { ...state, days, currentDayId: lastDayId(days) }
    }
    case 'SET_WEIGHTS':
      return { ...state, weights: action.weights }
    case 'SET_PROFILE':
      return { ...state, profile: { ...state.profile, ...action.profile } }
    case 'SET_THEME':
      return { ...state, theme: action.theme }
    case 'SET_DENSITY':
      return { ...state, density: action.density }
    case 'TOGGLE_SIDEBAR':
      return { ...state, sidebarCollapsed: !state.sidebarCollapsed }
    case 'RESET':
      return freshState()
    default:
      return state
  }
}

interface StoreValue {
  state: AppState
  dispatch: React.Dispatch<Action>
  scores: DayScore[]
  currentIndex: number
  currentScore: DayScore
}

const StoreContext = createContext<StoreValue | null>(null)

export function StoreProvider({ children }: { children: ReactNode }) {
  const [state, dispatch] = useReducer(reducer, undefined, loadState)

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state))
    } catch {
      /* storage may be unavailable; ignore */
    }
  }, [state])

  useEffect(() => {
    document.documentElement.dataset.theme = state.theme
    document.documentElement.dataset.density = state.density
  }, [state.theme, state.density])

  const value = useMemo<StoreValue>(() => {
    const scores = scoreAll(state.days, state.weights)
    let currentIndex = state.days.findIndex((d) => d.id === state.currentDayId)
    if (currentIndex < 0) currentIndex = Math.max(0, state.days.length - 1)
    return {
      state,
      dispatch,
      scores,
      currentIndex,
      currentScore: scores[currentIndex] ?? scores[scores.length - 1],
    }
  }, [state])

  return <StoreContext.Provider value={value}>{children}</StoreContext.Provider>
}

export function useStore(): StoreValue {
  const ctx = useContext(StoreContext)
  if (!ctx) throw new Error('useStore must be used within StoreProvider')
  return ctx
}
