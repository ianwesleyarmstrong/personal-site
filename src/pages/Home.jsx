import { useEffect, useState } from 'react'
import { Timeline } from '@/components/Timeline'
import { roles } from '@/lib/career'
import { profile } from '@/profile.js'

const NOW = roles.find((r) => r.current)

export function Home() {
  const [active, setActive] = useState(null)
  useEffect(() => {
    document.title = profile.name
  }, [])

  return (
    <>
      <section className="pt-20 pb-16 sm:pt-28">
        <h1 className="text-5xl leading-[1.05] font-semibold tracking-[-0.035em] sm:text-7xl">{profile.name}</h1>
        {NOW && (
          <p className="mt-6 flex items-center gap-3 text-muted-foreground">
            <span className="size-2 bg-signal" />
            {NOW.title}, {NOW.company}
          </p>
        )}
        <p className="mt-2 pl-5 font-mono text-[11px] tracking-[0.14em] text-muted-foreground uppercase">
          {profile.location}
        </p>
      </section>

      <section className="border-t pt-10 pb-20">
        <h2 className="mb-8 font-mono text-[11px] tracking-[0.14em] text-muted-foreground uppercase">Experience</h2>

        <Timeline active={active} onActive={setActive} />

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
