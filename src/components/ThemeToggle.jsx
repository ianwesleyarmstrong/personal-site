import { useState } from 'react'

// A two-position slide switch: knob left for light, right for dark.
export function ThemeToggle() {
  const [dark, setDark] = useState(() => document.documentElement.classList.contains('dark'))

  function toggle() {
    const next = !dark
    document.documentElement.classList.toggle('dark', next)
    try {
      localStorage.setItem('theme', next ? 'dark' : 'light')
    } catch {
      // Storage can be blocked; the switch still works for this visit.
    }
    setDark(next)
  }

  return (
    <button
      type="button"
      role="switch"
      aria-checked={dark}
      aria-label="Dark mode"
      title={dark ? 'Light mode' : 'Dark mode'}
      onClick={toggle}
      className="group flex items-center gap-2 font-mono text-[10px] tracking-[0.14em] text-muted-foreground uppercase hover:text-foreground"
    >
      <span className="hidden sm:inline">{dark ? 'Dark' : 'Light'}</span>
      <span className="relative h-4 w-8 border border-foreground/40 transition-colors group-hover:border-foreground">
        <span
          className={`absolute top-0.5 left-0.5 size-2.5 bg-foreground transition-transform duration-200 ease-out ${dark ? 'translate-x-4' : ''}`}
        />
      </span>
    </button>
  )
}
