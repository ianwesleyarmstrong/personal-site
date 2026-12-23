import { useEffect, useRef, useState } from 'react'
import { reducedMotion } from '@/lib/motion'
import { addSpan, endSpan, startTrace } from '@/lib/trace'
import { cn } from '@/lib/utils'

const TOKENS = ['background', 'foreground', 'card', 'muted', 'muted-foreground', 'border', 'block', 'signal', 'highlight', 'ring']
const STEP_MS = 45 // per token during apply
const HOLD_MS = 1800 // how long the result stays

// Every token's value for one theme. Toggling the class and reading styles in one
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


// A two-position slide switch: knob left for light, right for dark. Pressing it runs a
// `tofu apply` on the theme's tokens: the plan prints and waits for yes or no. On yes,
// the tokens change one by one.
export function ThemeToggle() {
  const [dark, setDark] = useState(() => document.documentElement.classList.contains('dark'))
  const [run, setRun] = useState(null) // { modes, changes, applied, phase: plan | apply | done | cancelled, secs }
  const timers = useRef([])
  const pending = useRef(null) // { trace, wait, next, changes } while the plan waits for an answer
  const box = useRef(null)

  useEffect(() => () => timers.current.forEach(clearTimeout), [])
  const later = (fn, ms) => timers.current.push(setTimeout(fn, ms))

  // While the plan waits: Enter approves, Escape or a click outside cancels.
  const waiting = run?.phase === 'plan'
  useEffect(() => {
    if (!waiting) return
    const onKey = (e) => {
      if (e.key === 'Escape') answer(false)
    }
    const onDown = (e) => {
      if (!box.current?.contains(e.target)) answer(false)
    }
    addEventListener('keydown', onKey)
    addEventListener('pointerdown', onDown)
    return () => {
      removeEventListener('keydown', onKey)
      removeEventListener('pointerdown', onDown)
    }
  })

  function commit(next) {
    document.documentElement.classList.toggle('dark', next)
    try {
      localStorage.setItem('theme', next ? 'dark' : 'light')
    } catch {
      // Storage can be blocked; the switch still works for this visit.
    }
    setDark(next)
  }

  function plan() {
    if (run && run.phase !== 'done' && run.phase !== 'cancelled') return
    timers.current.forEach(clearTimeout)
    timers.current = []
    const next = !dark
    const trace = startTrace('tofu apply', 'theme')
    const planSpan = addSpan(trace, { name: 'plan' })
    const refresh = addSpan(trace, { name: 'refresh theme.tokens', parent: planSpan })
    const from = readTokens(dark)
    const to = readTokens(next)
    endSpan(trace, refresh)
    const changes = TOKENS.filter((t) => from[t] !== to[t]).map((t) => ({ name: t, from: from[t], to: to[t] }))
    endSpan(trace, planSpan, performance.now(), 'plan · 1 to change')
    const wait = addSpan(trace, { name: 'await approval' })
    pending.current = { trace, wait, next, changes }
    setRun({ modes: { from: dark ? 'dark' : 'light', to: next ? 'dark' : 'light' }, changes, applied: 0, phase: 'plan' })
  }

  function answer(yes) {
    const p = pending.current
    if (!p) return
    pending.current = null
    const { trace, wait, next, changes } = p
    endSpan(trace, wait, performance.now(), yes ? 'approve · yes' : 'approve · no')
    if (!yes) {
      setRun((r) => ({ ...r, phase: 'cancelled' }))
      later(() => setRun(null), HOLD_MS)
      return
    }

    const el = document.documentElement
    const step = reducedMotion() ? 0 : STEP_MS
    const started = performance.now()
    const applySpan = addSpan(trace, { name: 'apply' })
    const modify = addSpan(trace, { name: 'theme.tokens: modify', parent: applySpan })
    setRun((r) => ({ ...r, phase: 'apply' }))
    changes.forEach((c, i) =>
      later(() => {
        const t = performance.now()
        el.style.setProperty(`--${c.name}`, c.to)
        addSpan(trace, { name: `set ${c.name}`, parent: modify, start: t, end: t + step })
        setRun((r) => ({ ...r, applied: i + 1 }))
      }, i * step),
    )
    later(() => {
      const t = performance.now()
      commit(next)
      for (const c of changes) el.style.removeProperty(`--${c.name}`)
      addSpan(trace, { name: 'commit .dark', parent: applySpan, start: t, end: performance.now() })
      endSpan(trace, modify)
      endSpan(trace, applySpan)
      setRun((r) => ({ ...r, phase: 'done', secs: ((performance.now() - started) / 1000).toFixed(1) }))
      later(() => setRun(null), HOLD_MS)
    }, changes.length * step + 20)
  }

  return (
    <div ref={box} className="relative">
      <button
        type="button"
        role="switch"
        aria-checked={dark}
        aria-expanded={waiting}
        aria-label={`Plan a switch to ${dark ? 'light' : 'dark'} mode`}
        onClick={() => (waiting ? answer(false) : plan())}
        className={cn(
          'group flex h-8 items-center gap-2 border px-2 font-mono sm:gap-2.5 sm:px-2.5 text-[10px] tracking-[0.14em] uppercase transition-colors',
          waiting
            ? 'border-foreground text-foreground'
            : 'border-foreground/25 text-muted-foreground hover:border-foreground hover:text-foreground',
        )}
      >
        {/* The call to action: what a press does. */}
        <span className="whitespace-nowrap">
          <span className="hidden sm:inline">Plan </span>→ {dark ? 'Light' : 'Dark'}
        </span>
        <span className="relative h-4 w-8 border border-foreground/40 transition-colors group-hover:border-foreground">
          <span
            className={`absolute top-0.5 left-0.5 size-2.5 bg-foreground transition-transform duration-200 ease-out ${dark ? 'translate-x-4' : ''}`}
          />
        </span>
      </button>

      {run && (
        <div
          role="status"
          aria-live="polite"
          className="absolute top-full right-0 mt-3 w-80 max-w-[calc(100vw-2rem)] border border-foreground/25 bg-background font-mono text-[11px] text-muted-foreground"
        >
          {/* Command and the one resource it changes */}
          <div className="flex h-8 items-center justify-between border-b border-foreground/15 px-3">
            <span className="text-foreground">$ tofu apply</span>
            <span>
              <span className="text-signal">~</span> theme.tokens
            </span>
          </div>

          {/* The diff: one row per attribute, old → new */}
          <ul className="px-3 py-2">
            {[{ name: 'mode', from: run.modes.from, to: run.modes.to, text: true }, ...run.changes].map((c, i) => {
              const done = c.text ? run.phase === 'done' : i - 1 < run.applied
              return (
                <li
                  key={c.name}
                  className={cn(
                    'grid h-5 grid-cols-[8.5rem_1fr] items-center transition-colors',
                    done && run.phase !== 'cancelled' && 'text-foreground',
                  )}
                >
                  <span className="truncate">{c.name}</span>
                  {c.text ? (
                    <span>
                      {c.from} → {c.to}
                    </span>
                  ) : (
                    <span className="flex items-center gap-1.5">
                      <span className="size-2.5 border border-foreground/20" style={{ background: c.from }} />
                      <span>→</span>
                      <span className="size-2.5 border border-foreground/20" style={{ background: c.to }} />
                      <span className="ml-1">{c.to}</span>
                    </span>
                  )}
                </li>
              )
            })}
          </ul>

          {/* Prompt, then status */}
          <div className="flex h-11 items-center justify-between gap-3 border-t border-foreground/15 px-3">
            {waiting ? (
              <>
                <span>Plan: 1 to change</span>
                <span className="flex gap-1.5">
                  <button
                    type="button"
                    autoFocus
                    onClick={() => answer(true)}
                    className="h-8 bg-foreground px-3 text-background hover:opacity-85"
                  >
                    yes
                  </button>
                  <button
                    type="button"
                    onClick={() => answer(false)}
                    className="h-8 border border-foreground/25 px-3 text-foreground hover:border-foreground"
                  >
                    no
                  </button>
                </span>
              </>
            ) : (
              <span className={cn(run.phase !== 'apply' && 'text-foreground')}>
                {run.phase === 'apply' && `Applying… ${run.applied}/${run.changes.length}`}
                {run.phase === 'done' && `Apply complete · 1 changed · ${run.secs}s`}
                {run.phase === 'cancelled' && 'Apply cancelled · 0 changed'}
              </span>
            )}
          </div>
        </div>
      )}
    </div>
  )
}
