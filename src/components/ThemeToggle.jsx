import { useEffect, useRef, useState } from 'react'
import { reducedMotion, useFx } from '@/lib/fx'
import { cn } from '@/lib/utils'

const TOKENS = ['background', 'foreground', 'card', 'muted', 'muted-foreground', 'border', 'block', 'signal', 'highlight', 'ring']
const HOLD_MS = 280
const STEP_MS = 60

// Read every token's value for one theme. Toggling the class and reading styles in one
// synchronous block never paints, so the page does not flash.
function readTokens(dark) {
  const el = document.documentElement
  const had = el.classList.contains('dark')
  el.classList.toggle('dark', dark)
  const cs = getComputedStyle(el)
  const values = Object.fromEntries(TOKENS.map((t) => [t, cs.getPropertyValue(`--${t}`).trim()]))
  el.classList.toggle('dark', had)
  return values
}

// A two-position slide switch: knob left for light, right for dark.
// In Plan mode, press and hold to see the token diff; release to apply it, drag off to discard.
export function ThemeToggle() {
  const { fx } = useFx()
  const [dark, setDark] = useState(() => document.documentElement.classList.contains('dark'))
  const [planState, setPlan] = useState(null) // { changes, state: plan | apply | applied | discarded, applied }
  // Leaving Plan mode hides a plan that was never applied.
  const plan = fx === 'plan' || (planState && planState.state !== 'plan') ? planState : null
  const hold = useRef(null)
  const timers = useRef([])

  useEffect(() => () => timers.current.forEach(clearTimeout), [])

  function commit(next) {
    document.documentElement.classList.toggle('dark', next)
    try {
      localStorage.setItem('theme', next ? 'dark' : 'light')
    } catch {
      // Storage can be blocked; the switch still works for this visit.
    }
    setDark(next)
  }

  const later = (fn, ms) => timers.current.push(setTimeout(fn, ms))
  const close = (ms) => later(() => setPlan(null), ms)

  function openPlan() {
    hold.current = null
    const from = readTokens(dark)
    const to = readTokens(!dark)
    const changes = TOKENS.filter((t) => from[t] !== to[t]).map((t) => ({ name: t, from: from[t], to: to[t] }))
    setPlan({ changes, state: 'plan', applied: 0 })
  }

  function apply() {
    const { changes } = plan
    const el = document.documentElement
    const step = reducedMotion() ? 0 : STEP_MS
    setPlan((p) => ({ ...p, state: 'apply' }))
    changes.forEach((c, i) =>
      later(() => {
        el.style.setProperty(`--${c.name}`, c.to)
        setPlan((p) => p && { ...p, applied: i + 1 })
      }, i * step),
    )
    later(() => {
      commit(!dark)
      for (const c of changes) el.style.removeProperty(`--${c.name}`)
      setPlan((p) => p && { ...p, state: 'applied' })
      close(1100)
    }, changes.length * step + 40)
  }

  const onPointerDown = (e) => {
    if (fx !== 'plan' || e.button !== 0 || plan) return
    hold.current = setTimeout(openPlan, HOLD_MS)
  }
  const onPointerUp = () => {
    if (fx !== 'plan') return
    if (hold.current) {
      clearTimeout(hold.current)
      hold.current = null
      commit(!dark) // a quick tap still switches at once
    } else if (plan?.state === 'plan') apply()
  }
  const onPointerLeave = () => {
    clearTimeout(hold.current)
    hold.current = null
    if (plan?.state !== 'plan') return
    setPlan((p) => ({ ...p, state: 'discarded' }))
    close(1100)
  }
  // Keyboard, and every mode except Plan, switch on click.
  const onClick = (e) => {
    if (fx === 'plan' && e.detail > 0) return
    commit(!dark)
  }

  const footer = {
    plan: 'Release to apply · drag off to discard',
    apply: `Applying · ${plan?.applied ?? 0}/${plan?.changes.length ?? 0}`,
    applied: `Applied · ${plan?.changes.length ?? 0} changed`,
    discarded: 'Plan discarded · 0 changed',
  }[plan?.state]

  return (
    <div className="relative">
      <button
        type="button"
        role="switch"
        aria-checked={dark}
        aria-label="Dark mode"
        title={fx === 'plan' ? 'Press and hold to plan' : dark ? 'Light mode' : 'Dark mode'}
        onClick={onClick}
        onPointerDown={onPointerDown}
        onPointerUp={onPointerUp}
        onPointerLeave={onPointerLeave}
        onPointerCancel={onPointerLeave}
        onContextMenu={(e) => fx === 'plan' && e.preventDefault()}
        className="group flex touch-none items-center gap-2 font-mono text-[10px] tracking-[0.14em] text-muted-foreground uppercase select-none hover:text-foreground"
      >
        <span className="hidden sm:inline">{dark ? 'Dark' : 'Light'}</span>
        <span className="relative h-4 w-8 border border-foreground/40 transition-colors group-hover:border-foreground">
          <span
            className={`absolute top-0.5 left-0.5 size-2.5 bg-foreground transition-transform duration-200 ease-out ${dark ? 'translate-x-4' : ''}`}
          />
        </span>
      </button>

      {plan && (
        <div
          role="status"
          className="absolute top-full right-0 mt-4 w-80 max-w-[calc(100vw-2rem)] border border-foreground/25 bg-background p-3 font-mono text-[10px] tracking-[0.06em] text-muted-foreground"
        >
          <div className="mb-2 flex justify-between tracking-[0.14em] text-foreground uppercase">
            <span>Plan</span>
            <span>
              {plan.changes.length} to change → {dark ? 'light' : 'dark'}
            </span>
          </div>
          <ul className="flex flex-col gap-1 border-t border-foreground/15 pt-2">
            {plan.changes.map((c, i) => (
              <li
                key={c.name}
                className={cn(
                  'grid grid-cols-[1ch_9rem_1fr] items-center gap-2 transition-colors',
                  i < plan.applied && 'text-foreground',
                  plan.state === 'discarded' && 'line-through opacity-50',
                )}
              >
                <span>{i < plan.applied ? '✓' : '~'}</span>
                <span className="truncate">--{c.name}</span>
                <span className="flex items-center gap-1.5">
                  <span className="size-2 border border-foreground/20" style={{ background: c.from }} />→
                  <span className="size-2 border border-foreground/20" style={{ background: c.to }} />
                  <span className="truncate">{c.to}</span>
                </span>
              </li>
            ))}
          </ul>
          <div className="mt-2 border-t border-foreground/15 pt-2 tracking-[0.14em] uppercase">{footer}</div>
        </div>
      )}
    </div>
  )
}
