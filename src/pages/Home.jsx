import { useEffect, useState } from 'react'
import { MarkovChain } from '@/components/MarkovChain'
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
    <div className="page">
      <section className="grid grid-cols-[1fr_min(32%,100%-12rem)] md:grid-cols-[1fr_16rem] items-center gap-y-4 pb-8 sm:pb-12">
        <h1 className="title md:text-display">{profile.name}</h1>
        <div className="col-start-2 row-start-1 sm:row-span-2">
          <MarkovChain />
        </div>
        {NOW && (
          <p className="subtitle col-span-full mt-0 self-start sm:col-span-1">
            {NOW.title}, {NOW.company}
          </p>
        )}
      </section>

      <section className="datum">
        <h2 className="section-label">Experience</h2>
        <Timeline active={active} onActive={setActive} />

        <ul className="datum mt-8 divide-y">
          {roles.map((role) => (
            <li
              key={role.id}
              onPointerEnter={() => setActive(role.id)}
              onPointerLeave={() => setActive(null)}
              data-active={active === role.id}
              className="entry data-[active=true]:bg-muted md:grid-cols-[12rem_1fr_auto]"
            >
              <span className="label text-muted-foreground">{role.start} — {role.end}</span>
              <span className="font-medium">{role.title}</span>
              <span className="text-muted-foreground">{role.company}</span>
            </li>
          ))}
        </ul>
      </section>
    </div>
  )
}
