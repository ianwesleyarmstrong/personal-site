import { useEffect } from 'react'
import { Link } from 'react-router'
import { profile } from '@/profile.js'

export function NotFound() {
  useEffect(() => {
    document.title = `Not found · ${profile.name}`
  }, [])
  return (
    <section className="page">
      <h1 className="title">Not found</h1>
      <Link to="/" className="back label mt-4">
        ← Work
      </Link>
    </section>
  )
}
