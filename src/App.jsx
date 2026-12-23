import { ArrowUpRight } from 'lucide-react'
import { useState } from 'react'
import { DotField } from '@/components/DotField'
import { ThemeToggle } from '@/components/ThemeToggle'
import { Timeline } from '@/components/Timeline'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import { TooltipProvider } from '@/components/ui/tooltip'
import { roles } from '@/lib/career'
import { profile } from '@/profile.js'

const YEAR = new Date().getFullYear()
const YEARS = Math.floor((Date.now() - roles.at(-1).from) / (365.25 * 864e5))
const NOW = roles.find((r) => r.current)
const INITIALS = profile.name
  .split(' ')
  .map((w) => w[0])
  .join('')
  .toLowerCase()

export default function App() {
  const [active, setActive] = useState(null)
  const { name, tagline, links } = profile

  return (
    <TooltipProvider>
      <div className="mx-auto max-w-3xl px-4 sm:px-6">
        <header className="flex items-center justify-between py-6">
          <span className="font-mono text-sm text-muted-foreground">{INITIALS}</span>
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

        <section className="relative -mx-4 flex h-[28rem] items-end overflow-hidden px-4 pb-10 sm:-mx-6 sm:px-6">
          <DotField />
          <div className="relative">
            {NOW && (
              <Badge variant="outline" className="mb-5 gap-2 bg-background/70 font-mono backdrop-blur">
                <span className="relative flex size-2">
                  <span className="absolute inline-flex size-full animate-ping rounded-full bg-brand opacity-75" />
                  <span className="relative inline-flex size-2 rounded-full bg-brand" />
                </span>
                {NOW.title} · {NOW.company}
              </Badge>
            )}
            <h1 className="text-5xl font-semibold tracking-tighter sm:text-7xl">{name}</h1>
            <p className="mt-3 text-lg text-muted-foreground">{tagline}</p>
          </div>
          <span className="absolute right-6 bottom-10 hidden font-mono text-xs text-muted-foreground/70 sm:block">
            move your cursor ↖
          </span>
        </section>

        <section className="py-16">
          <div className="mb-6 flex items-baseline justify-between">
            <h2 className="font-mono text-xs tracking-widest text-muted-foreground uppercase">Experience</h2>
            <span className="font-mono text-xs text-muted-foreground">{YEARS}+ years</span>
          </div>

          <Card>
            <CardContent>
              <Timeline active={active} onActive={setActive} />
            </CardContent>
          </Card>

          <ul className="mt-6 divide-y">
            {roles.map((role) => (
              <li
                key={role.id}
                onPointerEnter={() => setActive(role.id)}
                onPointerLeave={() => setActive(null)}
                className="-mx-3 flex items-center justify-between gap-4 rounded-lg px-3 py-3 transition-colors data-[active=true]:bg-muted"
                data-active={active === role.id}
              >
                <div>
                  <p className="font-medium">{role.title}</p>
                  <p className="text-sm text-muted-foreground">{role.company}</p>
                </div>
                <span className="font-mono text-xs whitespace-nowrap text-muted-foreground tabular-nums">
                  {role.start} – {role.end}
                </span>
              </li>
            ))}
          </ul>
        </section>

        <footer className="flex justify-between border-t py-8 font-mono text-xs text-muted-foreground">
          <span>
            © {YEAR} {name}
          </span>
          <span>react · shadcn/ui · d3</span>
        </footer>
      </div>
    </TooltipProvider>
  )
}
