import { useEffect, useRef, useState } from 'react'
import { flushSync } from 'react-dom'
import { ScrollArea } from '@/components/ui/scroll-area'
import { reducedMotion } from '@/lib/motion'
import { addSpan, endSpan, startTrace } from '@/lib/trace'
import { cn } from '@/lib/utils'

const TOKENS = ['background', 'foreground', 'card', 'muted', 'muted-foreground', 'border', 'block', 'signal', 'highlight', 'ring']
const STEP_MS = 50 // per token during apply; the cross-fade lasts tokens × this
const HOLD_MS = 1800 // how long the result stays
const FADE_MS = 400 // close fade duration after hold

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
  const scheduleClose = () => {
    if (reducedMotion()) {
      later(() => setRun(null), HOLD_MS)
      return
    }
    later(() => setRun((r) => r && { ...r, closing: true }), HOLD_MS)
    later(() => setRun(null), HOLD_MS + FADE_MS)
  }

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
      scheduleClose()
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
      scheduleClose()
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
          'group key frame',
          waiting
            ? 'border-foreground text-foreground'
            : 'text-muted-foreground hover:text-foreground',
        )}
      >
        {/* The call to action: what a press does. */}
        <span className="whitespace-nowrap">
          <span className="hidden sm:inline">Plan → </span>{dark ? 'Light' : 'Dark'}
        </span>
        <span className="relative hidden h-4 w-8 outline outline-offset-[-1px] outline-muted-foreground transition-colors min-[23rem]:block group-hover:outline-foreground">
          <span
            className={`absolute top-1/2 left-1 size-2 -translate-y-1/2 bg-foreground transition-transform duration-200 ease-out ${dark ? 'translate-x-4' : ''}`}
          />
        </span>
      </button>

      {run && (
        <div
          className={cn(
            'absolute top-full right-0 mt-4 w-[30rem] max-w-[calc(100vw-var(--spacing-rail)-2*var(--gutter))] border border-muted-foreground bg-card transition-[opacity,transform] ease-out',
            run.closing
              ? 'pointer-events-none -translate-y-1 opacity-0 duration-400'
              : 'duration-150 motion-safe:animate-in motion-safe:fade-in-0 motion-safe:slide-in-from-top-1',
          )}
        >
          <ScrollArea viewportClassName="max-h-[calc(100dvh-5rem)]">
            <pre
              role="status"
              aria-live="polite"
              className="p-4 pr-5 font-mono text-detail whitespace-pre-wrap text-muted-foreground wrap-anywhere"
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
            <span className="inline-flex gap-2 align-middle">
              <button
                type="button"
                autoFocus
                onClick={() => answer(true)}
                className="key bg-signal text-background normal-case hover:opacity-85"
              >
                yes
              </button>
              <button
                type="button"
                onClick={() => answer(false)}
                className="key frame text-foreground normal-case"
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
          </ScrollArea>
        </div>
      )}
    </div>
  )
}
