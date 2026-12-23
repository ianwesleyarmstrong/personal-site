import { useState, useSyncExternalStore } from 'react'
import { getTraces, getVersion, subscribe } from '@/lib/trace'
import { cn } from '@/lib/utils'

// One color per service, from the theme's own tokens.
const SERVICE_COLORS = {
  network: 'color-mix(in oklab, var(--muted-foreground) 50%, transparent)',
  browser: 'var(--muted-foreground)',
  router: 'var(--foreground)',
  react: 'color-mix(in oklab, var(--foreground) 55%, transparent)',
  timeline: 'color-mix(in oklab, var(--signal) 45%, transparent)',
  policy: 'var(--signal)',
  theme: 'color-mix(in oklab, var(--signal) 70%, var(--foreground))',
}
const color = (service) => SERVICE_COLORS[service] ?? 'var(--muted-foreground)'
const ms = (v) => (v < 1 ? v.toFixed(2) : v < 10 ? v.toFixed(1) : Math.round(v)) + 'ms'
const NAME_COL = '46%'

// Depth-first span order with depth, skipping the children of collapsed spans.
function flatten(trace, collapsed) {
  const children = new Map()
  for (const s of trace.spans) {
    if (s.parent == null) continue
    if (!children.has(s.parent)) children.set(s.parent, [])
    children.get(s.parent).push(s)
  }
  for (const list of children.values()) list.sort((a, b) => a.start - b.start)
  const rows = []
  let depth = 0
  const walk = (span, d) => {
    const kids = children.get(span.id) ?? []
    rows.push({ span, depth: d, hasKids: kids.length > 0 })
    depth = Math.max(depth, d + 1)
    if (!collapsed.has(span.id)) for (const k of kids) walk(k, d + 1)
  }
  walk(trace.root, 0)
  return { rows, depth }
}

// Traces in the style of Jaeger: a list of traces, then the selected one as a span waterfall
// on a shared time ruler, with a collapsible service/operation tree on the left.
export function TraceView() {
  useSyncExternalStore(subscribe, getVersion)
  const traces = getTraces()
  const [selected, setSelected] = useState(null) // null follows the latest trace
  const [collapsed, setCollapsed] = useState(() => new Set())
  const trace = traces.find((t) => t.id === selected) ?? traces.at(-1)
  if (!trace) return null

  const dur = Math.max(trace.end - trace.start, 0.01)
  const pct = (t) => ((t - trace.start) / dur) * 100
  const { rows, depth } = flatten(trace, collapsed)
  const services = [...new Set(trace.spans.map((s) => s.service))]
  const toggle = (id) =>
    setCollapsed((prev) => {
      const next = new Set(prev)
      if (next.has(id)) next.delete(id)
      else next.add(id)
      return next
    })

  return (
    <div className="flex flex-col gap-5 font-mono text-[10px] tracking-normal normal-case">
      {/* Trace list, newest first */}
      <div>
        <div className="mb-1.5 flex justify-between tracking-[0.14em] uppercase">
          <span>Recent · {traces.length}</span>
          <button
            type="button"
            onClick={() => setSelected(null)}
            className={cn('uppercase hover:text-foreground', selected == null && 'text-foreground')}
          >
            {selected == null ? '● Latest' : '○ Latest'}
          </button>
        </div>
        <ul className="border-t border-foreground/15">
          {[...traces].reverse().map((t) => (
            <li key={t.id}>
              <button
                type="button"
                onClick={() => setSelected(t.id)}
                className={cn(
                  'grid w-full grid-cols-[0.5rem_1fr_auto_3.5rem] items-center gap-2 border-b border-foreground/10 py-1 text-left hover:bg-muted',
                  t.id === trace.id && 'bg-muted text-foreground',
                )}
              >
                <span className="size-2" style={{ background: color(t.service) }} />
                <span className="truncate">{t.name}</span>
                <span>{t.spans.length}</span>
                <span className="text-right tabular-nums">{ms(t.end - t.start)}</span>
              </button>
            </li>
          ))}
        </ul>
      </div>

      {/* Trace detail */}
      <div>
        <div className="mb-1 truncate text-[11px] text-foreground">{trace.name}</div>
        <div className="mb-2 flex flex-wrap gap-x-3 gap-y-0.5">
          <span>
            Start <span className="text-foreground">+{(trace.start / 1000).toFixed(2)}s</span>
          </span>
          <span>
            Duration <span className="text-foreground">{ms(dur)}</span>
          </span>
          <span>
            Spans <span className="text-foreground">{trace.spans.length}</span>
          </span>
          <span>
            Depth <span className="text-foreground">{depth}</span>
          </span>
        </div>
        <div className="mb-2 flex flex-wrap gap-x-3 gap-y-0.5">
          {services.map((s) => (
            <span key={s} className="flex items-center gap-1">
              <span className="size-2" style={{ background: color(s) }} />
              {s}
            </span>
          ))}
        </div>

        {/* Ruler */}
        <div className="grid border-y border-foreground/15" style={{ gridTemplateColumns: `${NAME_COL} 1fr` }}>
          <span className="py-1 uppercase tracking-[0.14em]">Service · op</span>
          <span className="relative h-full">
            {[0, 0.25, 0.5, 0.75].map((f) => (
              <span key={f} className="absolute top-1 border-l border-foreground/25 pl-0.5" style={{ left: `${f * 100}%` }}>
                {f === 0 ? '0' : ms(dur * f)}
              </span>
            ))}
          </span>
        </div>

        {/* Span rows */}
        <ul>
          {rows.map(({ span, depth: d, hasKids }) => {
            const left = pct(span.start)
            const width = Math.max(pct(span.end) - left, 0)
            // Duration label: inside a long bar, else after the bar, else before it.
            const inside = width > 35
            const after = left + width < 62
            const d0 = span.end - span.start
            return (
              <li
                key={span.id}
                title={`${span.service} · ${span.name}\nstart +${ms(span.start - trace.start)} · duration ${ms(d0)}`}
                className="grid h-[18px] items-center hover:bg-muted"
                style={{ gridTemplateColumns: `${NAME_COL} 1fr` }}
              >
                <span className="flex min-w-0 items-center gap-1" style={{ paddingLeft: d * 8 }}>
                  {hasKids ? (
                    <button
                      type="button"
                      onClick={() => toggle(span.id)}
                      aria-label={collapsed.has(span.id) ? 'Expand' : 'Collapse'}
                      className="w-2 shrink-0 text-foreground"
                    >
                      {collapsed.has(span.id) ? '▸' : '▾'}
                    </button>
                  ) : (
                    <span className="w-2 shrink-0" />
                  )}
                  <span className="h-3 w-0.5 shrink-0" style={{ background: color(span.service) }} />
                  <span className={cn('truncate', d === 0 && 'text-foreground')}>{span.name}</span>
                </span>
                <span
                  className="relative h-full"
                  style={{
                    background:
                      'linear-gradient(to right, color-mix(in oklab, var(--foreground) 12%, transparent) 1px, transparent 1px) 0 0 / 25% 100%',
                  }}
                >
                  <span
                    className="absolute top-1/2 h-3 -translate-y-1/2"
                    style={{ left: `${left}%`, width: `max(1px, ${width}%)`, background: color(span.service) }}
                  />
                  <span
                    className="absolute top-1/2 -translate-y-1/2 leading-none whitespace-nowrap tabular-nums"
                    style={
                      inside
                        ? { right: `calc(${100 - left - width}% + 3px)`, color: 'var(--background)' }
                        : after
                          ? { left: `calc(${left + width}% + 4px)` }
                          : { right: `calc(${100 - left}% + 4px)` }
                    }
                  >
                    {ms(d0)}
                  </span>
                </span>
              </li>
            )
          })}
        </ul>
      </div>
    </div>
  )
}
