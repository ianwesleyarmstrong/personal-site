import { useEffect } from 'react'
import { profile } from '@/profile.js'

export function About() {
  useEffect(() => {
    document.title = `About · ${profile.name}`
  }, [])

  return (
    <section className="page">
      <h1 className="title">About</h1>
      <p className="subtitle">
        {profile.role}, {profile.location}
      </p>

      <h2 className="section-label datum mt-8">Interested in</h2>
      <ul className="border-t">
        {profile.interests.map((interest) => (
          <li key={interest.title} className="entry border-b sm:grid-cols-[12rem_1fr]">
            <span className="font-medium">{interest.title}</span>
            {interest.body && <span className="text-muted-foreground">{interest.body}</span>}
          </li>
        ))}
      </ul>

      <h2 className="section-label datum mt-8">Elsewhere</h2>
      <ul className="border-t">
        {profile.links.map((link) => (
          <li key={link.label} className="border-b">
            <a
              href={link.href}
              target="_blank"
              rel="noreferrer"
              className="entry group grid-cols-[1fr_auto] font-medium hover:bg-muted"
            >
              {link.label}
              <span className="text-muted-foreground transition-transform group-hover:translate-x-1 group-hover:-translate-y-1">
                ↗
              </span>
            </a>
          </li>
        ))}
      </ul>
    </section>
  )
}
