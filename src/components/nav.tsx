import type { ReactNode } from 'react'
import {
  IconToday,
  IconLog,
  IconPillars,
  IconTrends,
  IconImport,
  IconSettings,
} from '../icons'

export type ViewKey =
  | 'today'
  | 'log'
  | 'pillars'
  | 'trends'
  | 'import'
  | 'settings'

export interface NavEntry {
  key: ViewKey
  label: string
  title: string
  icon: ReactNode
}

export const NAV: NavEntry[] = [
  { key: 'today', label: 'Today', title: 'Today', icon: <IconToday /> },
  { key: 'log', label: 'Daily Log', title: 'Daily Log', icon: <IconLog /> },
  { key: 'pillars', label: 'Pillars', title: 'Pillars', icon: <IconPillars /> },
  { key: 'trends', label: 'Trends', title: 'Trends', icon: <IconTrends /> },
  { key: 'import', label: 'Import', title: 'Connect your data', icon: <IconImport /> },
  { key: 'settings', label: 'Settings', title: 'Settings', icon: <IconSettings /> },
]

export const VIEW_TITLE: Record<ViewKey, string> = Object.fromEntries(
  NAV.map((n) => [n.key, n.title]),
) as Record<ViewKey, string>
