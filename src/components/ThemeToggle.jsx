import { useEffect, useRef, useState } from 'react'
import { flushSync } from 'react-dom'
import { reducedMotion } from '@/lib/motion'
import { addSpan, endSpan, startTrace } from '@/lib/trace'
import { cn } from '@/lib/utils'

const TOKENS = ['background', 'foreground', 'card', 'muted', 'muted-foreground', 'border', 'block', 'signal', 'highlight', 'ring']
const STEP_MS = 50 // per token during apply; the cross-fade lasts tokens × this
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

const pad = (name) => name.padEnd(17)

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

    // The page changes once, in a cross-fade that lasts exactly as long as the plan rows take
    // to tick, so the last row lands as the fade ends. (Changing the live tokens one at a time
    // showed broken half-light, half-dark states.)
    const quick = reducedMotion() || !document.startViewTransition
    const step = quick ? 0 : STEP_MS
    const total = changes.length * step
    const started = performance.now()
    const applySpan = addSpan(trace, { name: 'apply' })
    const modify = addSpan(trace, { name: 'theme.tokens: modify', parent: applySpan })
    setRun((r) => ({ ...r, phase: 'apply' }))
    // Rows tick on the fade's clock: they start when the fade's animation starts.
    const tick = () =>
      changes.forEach((c, i) =>
        later(() => {
          const t = performance.now()
          addSpan(trace, { name: `set ${c.name}`, parent: modify, start: t - step, end: t })
          setRun((r) => ({ ...r, applied: i + 1 }))
        }, (i + 1) * step),
      )

    const finish = () => {
      endSpan(trace, modify)
      endSpan(trace, applySpan)
      setRun((r) => r && { ...r, applied: changes.length, phase: 'done', secs: ((performance.now() - started) / 1000).toFixed(1) })
      later(() => setRun(null), HOLD_MS)
    }
    // flushSync so the switch's own label and knob change inside the same transition.
    const change = () => flushSync(() => commit(next))
    if (quick) {
      change()
      finish()
      return
    }
    document.documentElement.style.setProperty('--theme-fade', `${total}ms`)
    const transition = document.startViewTransition(change)
    transition.ready.then(tick, tick)
    transition.finished.finally(finish)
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
        <pre
          role="status"
          aria-live="polite"
          className="absolute top-full right-0 mt-4 w-[27rem] max-w-[calc(100vw-2rem)] overflow-x-auto border border-foreground/25 bg-background p-3 font-mono text-[10px] leading-[1.55] whitespace-pre text-muted-foreground"
        >
          <span className="text-foreground">$ tofu apply</span>
          {'\n\n'}
          OpenTofu will perform the following actions:{'\n\n'}
          <span className="text-foreground">  # theme.tokens</span> will be updated in-place{'\n'}
          <span className="text-signal">  ~</span> resource <span className="text-foreground">&quot;theme&quot; &quot;tokens&quot;</span> {'{'}
          {'\n'}
          <span className="text-signal">      ~</span> {pad('mode')}= &quot;{run.modes.from}&quot; -&gt;{' '}
          <span className="text-foreground">&quot;{run.modes.to}&quot;</span>
          {'\n'}
          {run.changes.map((c, i) => (
            <span key={c.name} className={cn(i < run.applied && 'text-foreground')}>
              <span className="text-signal">      ~</span> {pad(c.name)}= &quot;{c.from}&quot; -&gt; &quot;{c.to}&quot;{'\n'}
            </span>
          ))}
          {'    }\n\n'}
          <span className="text-foreground">Plan:</span> 0 to add, 1 to change, 0 to destroy.
          {'\n\n'}
          <span className="text-foreground">Do you want to perform these actions?</span>
          {'\n'}
          {"  OpenTofu will perform the actions described above.\n  Only 'yes' will be accepted to approve.\n\n"}
          {'  '}
          <span className="text-foreground">Enter a value:</span>{' '}
          {waiting ? (
            <span className="inline-flex gap-1.5 align-middle">
              <button
                type="button"
                autoFocus
                onClick={() => answer(true)}
                className="bg-foreground px-2 text-background hover:opacity-85"
              >
                yes
              </button>
              <button
                type="button"
                onClick={() => answer(false)}
                className="border border-foreground/40 px-2 text-foreground hover:border-foreground"
              >
                no
              </button>
            </span>
          ) : (
            <span className="text-foreground">{run.phase === 'cancelled' ? 'no' : 'yes'}</span>
          )}
          {run.phase === 'cancelled' && (
            <>
              {'\n\n'}
              <span className="text-foreground">Apply cancelled.</span>
            </>
          )}
          {(run.phase === 'apply' || run.phase === 'done') && (
            <>
              {'\n\n'}
              theme.tokens: Modifying...
              {run.phase === 'done' && (
                <>
                  {'\n'}theme.tokens: Modifications complete after {run.secs}s{'\n\n'}
                  <span className="text-foreground">Apply complete! Resources: 0 added, 1 changed, 0 destroyed.</span>
                </>
              )}
            </>
          )}
        </pre>
      )}
    </div>
  )
}
