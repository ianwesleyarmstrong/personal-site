import { useEffect, useState } from 'react'
import { timeFormat } from 'd3'
import { Timeline } from '@/components/Timeline'
import { roles } from '@/lib/career'
import { MODES, useFx } from '@/lib/fx'
import { profile } from '@/profile.js'

const NOW = roles.find((r) => r.current)
const monthLabel = timeFormat('%b %Y')
// The role held on a date: the latest one that started by then.
const roleAt = (date) => roles.filter((r) => r.from <= date).sort((a, b) => b.from - a.from)[0] ?? roles.at(-1)
// Modes that act on the timeline show their hint next to the heading.
const CHART_MODES = ['scrub', 'policy', 'drift']

export function Home() {
  const [active, setActive] = useState(null)
  const [asOf, setAsOf] = useState(null)
  const { fx } = useFx()
  const shown = asOf ? roleAt(asOf) : NOW
  const hint = CHART_MODES.includes(fx) && MODES.find((m) => m.id === fx)?.hint
  useEffect(() => {
    document.title = profile.name
  }, [])

  return (
    <>
      <section className="pt-10 pb-12 sm:pt-14">
        <h1 className="text-5xl leading-[1.05] font-semibold tracking-[-0.035em] sm:text-7xl">{profile.name}</h1>
        {shown && (
          <p className="mt-6 flex items-center gap-3 text-muted-foreground">
            <span className={shown.current ? 'size-2 bg-signal' : 'size-2 border border-foreground/50'} />
            {shown.title}, {shown.company}
            {asOf && (
              <span className="font-mono text-[11px] tracking-[0.08em] uppercase">· {monthLabel(asOf)}</span>
            )}
          </p>
        )}
      </section>

      <section className="border-t pt-10 pb-20">
        <div className="mb-8 flex flex-wrap items-baseline justify-between gap-x-6 gap-y-1 font-mono text-[11px] tracking-[0.14em] text-muted-foreground uppercase">
          <h2>Experience</h2>
          {hint && <span className="normal-case tracking-normal">{hint}</span>}
        </div>

        <Timeline active={active} onActive={setActive} onScrub={setAsOf} />

        <ul className="mt-12 border-t">
          {roles.map((role) => (
            <li
              key={role.id}
              onPointerEnter={() => setActive(role.id)}
              onPointerLeave={() => setActive(null)}
              data-active={active === role.id}
              className="-mx-3 grid grid-cols-1 gap-x-6 gap-y-0.5 border-b px-3 py-4 transition-colors data-[active=true]:bg-muted sm:grid-cols-[11rem_1fr]"
            >
              <span className="font-mono text-xs tracking-[0.06em] text-muted-foreground uppercase sm:pt-1">
                {role.start} — {role.end}
              </span>
              <span>
                <span className="font-medium">{role.title}</span>
                <span className="text-muted-foreground"> · {role.company}</span>
              </span>
            </li>
          ))}
        </ul>
      </section>
    </>
  )
}
