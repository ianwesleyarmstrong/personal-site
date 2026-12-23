import { useSyncExternalStore } from 'react'
import { getGroups, subscribe } from '@/lib/trace'

let version = 0
const subscribeVersioned = (fn) =>
  subscribe(() => {
    version++
    fn()
  })
const getVersion = () => version

const ms = (v) => (v < 10 ? v.toFixed(1) : Math.round(v)) + 'ms'

// A trace waterfall of this page: one block per group, bars on the group's own time scale.
export function TracePanel() {
  useSyncExternalStore(subscribeVersioned, getVersion)
  const groups = getGroups()

  return (
    <div className="flex flex-col gap-5">
      {groups.map((g) => {
        const total = Math.max(g.end - g.start, 0.1)
        return (
          <div key={g.id} className="flex flex-col gap-1">
            <div className="flex justify-between text-foreground">
              <span>{g.name}</span>
              <span>{ms(total)}</span>
            </div>
            {g.spans.map((s, i) => {
              const left = ((s.start - g.start) / total) * 100
              const width = Math.max(((s.end - s.start) / total) * 100, 0.4)
              return (
                <div key={i} className="grid grid-cols-[6.5rem_1fr_3rem] items-center gap-2 normal-case tracking-normal">
                  <span className="truncate">{s.name}</span>
                  <span className="relative h-2 border-b border-foreground/15">
                    <span
                      className="absolute inset-y-0 bg-signal"
                      style={{ left: `${left}%`, width: `${Math.min(width, 100 - left)}%` }}
                    />
                  </span>
                  <span className="text-right tabular-nums">{ms(s.end - s.start)}</span>
                </div>
              )
            })}
          </div>
        )
      })}
    </div>
  )
}
