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
    <section className="pt-10 pb-20 sm:pt-14">
      <h1 className="text-4xl font-semibold tracking-[-0.03em] sm:text-5xl">{section.label}</h1>
      <ul className="mt-12 border-t">
        {posts.map((post) => (
          <li key={post.slug} className="border-b">
            <Link
              to={`/${section.slug}/${post.slug}`}
              className="group -mx-3 grid grid-cols-[1fr_auto] gap-x-6 gap-y-0.5 px-3 py-4 transition-colors hover:bg-muted sm:grid-cols-[11rem_1fr_auto]"
            >
              <span className="col-span-2 font-mono text-xs tracking-[0.06em] text-muted-foreground uppercase sm:col-span-1 sm:pt-1">
                {formatDate(post.date)}
              </span>
              <span className="font-medium">{post.title}</span>
              <span
                aria-hidden
                className="-translate-x-1 text-muted-foreground opacity-0 transition-[opacity,translate] group-hover:translate-x-0 group-hover:opacity-100"
              >
                →
              </span>
            </Link>
          </li>
        ))}
        {posts.length === 0 && (
          <li className="border-b py-4 font-mono text-xs tracking-[0.06em] text-muted-foreground uppercase">
            Nothing here yet
          </li>
        )}
      </ul>
    </section>
  )
}
