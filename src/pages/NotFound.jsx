import { useEffect } from 'react'
import { Link } from 'react-router'
import { profile } from '@/profile.js'

export function NotFound() {
  useEffect(() => {
    document.title = `Not found · ${profile.name}`
  }, [])
  return (
    <section className="pt-20 pb-20 sm:pt-28">
      <h1 className="text-4xl font-semibold tracking-[-0.03em]">Not found</h1>
      <Link to="/" className="mt-6 inline-block font-mono text-[11px] tracking-[0.1em] text-muted-foreground uppercase hover:text-foreground">
        ← Work
      </Link>
    </section>
  )
}
