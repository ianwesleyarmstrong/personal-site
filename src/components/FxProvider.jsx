import { useState } from 'react'
import { FxContext, KEY, stored } from '@/lib/fx'

// Holds the interactive mode for the whole app.
export function FxProvider({ children }) {
  const [fx, set] = useState(stored)
  const setFx = (value) => {
    set(value)
    try {
      localStorage.setItem(KEY, value)
    } catch {
      // Storage can be blocked; the choice lasts for this visit.
    }
  }
  return <FxContext.Provider value={{ fx, setFx }}>{children}</FxContext.Provider>
}
