import { useEffect, useRef, useState } from 'react'
import { reducedMotion } from '@/lib/motion'
import { addSpan, endSpan, startTrace } from '@/lib/trace'
import { cn } from '@/lib/utils'

const TOKENS = ['background', 'foreground', 'card', 'muted', 'muted-foreground', 'border', 'block', 'signal', 'highlight', 'ring']
const PLAN_MS = 700 // how long the plan shows before apply starts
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

const pad = (name) => name.padEnd(17)

// A two-position slide switch: knob left for light, right for dark. Each switch is a
// `tofu apply` on the theme's tokens: the plan prints, then the tokens change one by one.
export function ThemeToggle() {
  const [dark, setDark] = useState(() => document.documentElement.classList.contains('dark'))
  const [run, setRun] = useState(null) // { from, to, changes, applied, phase: plan | apply | done, secs }
  const timers = useRef([])

  useEffect(() => () => timers.current.forEach(clearTimeout), [])
  const later = (fn, ms) => timers.current.push(setTimeout(fn, ms))

  function commit(next) {
    document.documentElement.classList.toggle('dark', next)
    try {
      localStorage.setItem('theme', next ? 'dark' : 'light')
    } catch {
      // Storage can be blocked; the switch still works for this visit.
    }
    setDark(next)
  }

  function apply() {
    if (run && run.phase !== 'done') return
    timers.current.forEach(clearTimeout)
    timers.current = []
    const next = !dark
    const el = document.documentElement
    const trace = startTrace('tofu apply', 'theme')

    const planSpan = addSpan(trace, { name: 'plan' })
    const refresh = addSpan(trace, { name: 'refresh theme.tokens', parent: planSpan })
    const from = readTokens(dark)
    const to = readTokens(next)
    endSpan(trace, refresh)
    const changes = TOKENS.filter((t) => from[t] !== to[t]).map((t) => ({ name: t, from: from[t], to: to[t] }))
    const modes = { from: dark ? 'dark' : 'light', to: next ? 'dark' : 'light' }
    endSpan(trace, planSpan, performance.now(), `plan · 1 to change`)
    setRun({ modes, changes, applied: 0, phase: 'plan' })

    const quick = reducedMotion()
    const step = quick ? 0 : STEP_MS
    const wait = quick ? 0 : PLAN_MS
    const started = performance.now() + wait
    let applySpan = null
    let modify = null

    later(() => {
      applySpan = addSpan(trace, { name: 'apply' })
      modify = addSpan(trace, { name: 'theme.tokens: modify', parent: applySpan })
      setRun((r) => ({ ...r, phase: 'apply' }))
    }, wait)
    changes.forEach((c, i) =>
      later(() => {
        const t = performance.now()
        el.style.setProperty(`--${c.name}`, c.to)
        addSpan(trace, { name: `set ${c.name}`, parent: modify, start: t, end: t + step })
        setRun((r) => ({ ...r, applied: i + 1 }))
      }, wait + i * step),
    )
    later(
      () => {
        const t = performance.now()
        commit(next)
        for (const c of changes) el.style.removeProperty(`--${c.name}`)
        addSpan(trace, { name: 'commit .dark', parent: applySpan, start: t, end: performance.now() })
        endSpan(trace, modify)
        endSpan(trace, applySpan)
        setRun((r) => ({ ...r, phase: 'done', secs: ((performance.now() - started) / 1000).toFixed(1) }))
        later(() => setRun(null), HOLD_MS)
      },
      wait + changes.length * step + 20,
    )
  }

  return (
    <div className="relative">
      <button
        type="button"
        role="switch"
        aria-checked={dark}
        aria-label="Dark mode"
        title={dark ? 'Light mode' : 'Dark mode'}
        onClick={apply}
        className="group flex items-center gap-2 font-mono text-[10px] tracking-[0.14em] text-muted-foreground uppercase hover:text-foreground"
      >
        <span className="hidden sm:inline">{dark ? 'Dark' : 'Light'}</span>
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
          <span className="text-foreground">$ tofu apply -auto-approve</span>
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
          {run.phase !== 'plan' && (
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
