import { useEffect } from 'react'
import { profile } from '@/profile.js'

const label = 'font-mono text-[11px] tracking-[0.14em] text-muted-foreground uppercase'

export function About() {
  useEffect(() => {
    document.title = `About · ${profile.name}`
  }, [])

  return (
    <section className="pt-10 pb-20 sm:pt-14">
      <h1 className="text-4xl font-semibold tracking-[-0.03em] sm:text-5xl">About</h1>
      <p className="mt-6 flex items-center gap-3 text-xl sm:text-2xl">
        <span className="size-2 shrink-0 bg-signal" />
        {profile.role}, {profile.location}
      </p>

      <h2 className={`mt-16 mb-4 ${label}`}>Interested in</h2>
      <ul className="border-t">
        {profile.interests.map((interest) => (
          <li key={interest.title} className="grid gap-x-6 gap-y-1 border-b py-4 sm:grid-cols-[14rem_1fr]">
            <span className="text-lg font-medium">{interest.title}</span>
            {interest.body && <span className="text-muted-foreground sm:pt-0.5">{interest.body}</span>}
          </li>
        ))}
      </ul>

      <h2 className={`mt-16 mb-4 ${label}`}>Elsewhere</h2>
      <ul className="border-t">
        {profile.links.map((link) => (
          <li key={link.label} className="border-b">
            <a
              href={link.href}
              target="_blank"
              rel="noreferrer"
              className="group -mx-3 flex items-center justify-between px-3 py-4 text-lg font-medium transition-colors hover:bg-muted"
            >
              {link.label}
              <span className="text-muted-foreground transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5">
                ↗
              </span>
            </a>
          </li>
        ))}
      </ul>
    </section>
  )
}
