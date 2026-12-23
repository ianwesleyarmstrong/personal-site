import { createContext, useContext } from 'react'

// The interactive modes. One is on at a time; the choice persists per browser.
export const MODES = [
  { id: 'scrub', label: 'Scrub', hint: 'Drag the NOW needle back in time' },
  { id: 'policy', label: 'Policy', hint: 'An agent learns a path to NOW. Click a block to remove it' },
  { id: 'trace', label: 'Trace', hint: 'Spans for this page, recorded in your browser' },
  { id: 'plan', label: 'Plan', hint: 'Press and hold the theme switch' },
  { id: 'drift', label: 'Drift', hint: 'Leave the page idle, then come back' },
]

export const KEY = 'fx'
export const FxContext = createContext({ fx: 'scrub', setFx: () => {} })

export function stored() {
  try {
    const value = localStorage.getItem(KEY)
    return MODES.some((m) => m.id === value) ? value : 'scrub'
  } catch {
    return 'scrub'
  }
}

export const useFx = () => useContext(FxContext)

export const reducedMotion = () => window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false
