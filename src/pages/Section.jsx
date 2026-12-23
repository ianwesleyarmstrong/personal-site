import { useEffect } from 'react'
import { Link, useParams } from 'react-router'
import { formatDate, postsIn } from '@/lib/posts'
import { NotFound } from '@/pages/NotFound'
import { profile } from '@/profile.js'
import { sections } from '@/sections'

export function Section() {
  const { section: slug } = useParams()
  const section = sections.find((s) => s.slug === slug)
  useEffect(() => {
    document.title = section ? `${section.label} · ${profile.name}` : profile.name
  }, [section])
  if (!section) return <NotFound />
  const posts = postsIn(section.slug)

  return (
    <section className="pt-20 pb-20 sm:pt-28">
      <h1 className="text-4xl font-semibold tracking-[-0.03em] sm:text-5xl">{section.label}</h1>
      <ul className="mt-12 border-t">
        {posts.map((post) => (
          <li key={post.slug} className="border-b">
            <Link
              to={`/${section.slug}/${post.slug}`}
              className="-mx-3 grid grid-cols-1 gap-x-6 gap-y-0.5 px-3 py-4 transition-colors hover:bg-muted sm:grid-cols-[11rem_1fr]"
            >
              <span className="text-sm text-muted-foreground tabular-nums sm:pt-px">{formatDate(post.date)}</span>
              <span className="font-medium">{post.title}</span>
            </Link>
          </li>
        ))}
        {posts.length === 0 && <li className="border-b py-4 text-muted-foreground">Nothing here yet.</li>}
      </ul>
    </section>
  )
}
