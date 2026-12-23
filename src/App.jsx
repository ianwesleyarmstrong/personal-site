import { ArrowUpRight } from 'lucide-react'
import { useRef, useState } from 'react'
import { KeyGrid } from '@/components/KeyGrid'
import { KeyIcon } from '@/components/KeyIcon'
import { ThemeToggle } from '@/components/ThemeToggle'
import { Timeline } from '@/components/Timeline'
import { Button } from '@/components/ui/button'
import { TooltipProvider } from '@/components/ui/tooltip'
import { roles } from '@/lib/career'
import { profile } from '@/profile.js'

const YEAR = new Date().getFullYear()
const NOW = roles.find((r) => r.current)

export default function App() {
  const [active, setActive] = useState(null)
  const titleRef = useRef(null)
  const { name, links } = profile

  return (
    <TooltipProvider>
      <div className="mx-auto max-w-3xl px-4 sm:px-6">
        <header className="flex items-center justify-end py-6">
          <nav className="flex items-center gap-1">
            {links.map((link) => (
              <Button
                key={link.label}
                variant="ghost"
                size="sm"
                nativeButton={false}
                render={<a href={link.href} target="_blank" rel="noreferrer" />}
              >
                {link.label}
                <ArrowUpRight className="text-muted-foreground" />
              </Button>
            ))}
            <ThemeToggle />
          </nav>
        </header>

        <section className="relative h-[22rem] overflow-hidden sm:h-[26rem]">
          <KeyGrid clearRef={titleRef} />
          <div ref={titleRef} className="absolute bottom-0 left-0 pt-6 pr-8 pb-2">
            {NOW && (
              <p className="mb-3 flex items-center gap-2 text-xs font-medium tracking-[0.14em] text-muted-foreground uppercase">
                <span className="size-2 rounded-full bg-rams-orange" />
                {NOW.title} · {NOW.company}
              </p>
            )}
            <h1 className="text-5xl leading-[1.15] font-medium tracking-tight sm:text-7xl">{name}</h1>
          </div>
        </section>

        <section className="py-16">
          <h2 className="mb-8 text-xs font-medium tracking-[0.14em] text-muted-foreground uppercase">Experience</h2>

          <Timeline active={active} onActive={setActive} />

          <ul className="mt-10 divide-y border-t">
            {roles.map((role) => (
              <li
                key={role.id}
                onPointerEnter={() => setActive(role.id)}
                onPointerLeave={() => setActive(null)}
                className="-mx-3 flex items-center justify-between gap-4 rounded-md px-3 py-3 transition-colors data-[active=true]:bg-muted"
                data-active={active === role.id}
              >
                <div className="flex items-center gap-3">
                  <KeyIcon company={role.company} />
                  <div>
                    <p className="font-medium">{role.title}</p>
                    <p className="text-sm text-muted-foreground">{role.company}</p>
                  </div>
                </div>
                <span className="text-xs whitespace-nowrap text-muted-foreground tabular-nums">
                  {role.start} – {role.end}
                </span>
              </li>
            ))}
          </ul>
        </section>

        <footer className="border-t py-8 text-xs text-muted-foreground">
          © {YEAR} {name}
        </footer>
      </div>
    </TooltipProvider>
  )
}
