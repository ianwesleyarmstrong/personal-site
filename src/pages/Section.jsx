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
    <section className="page">
      <h1 className="title">{section.label}</h1>
      <ul className="datum mt-8">
        {posts.map((post) => (
          <li key={post.slug} className="border-b">
            <Link
              to={`/${section.slug}/${post.slug}`}
              className="entry group grid-cols-[1fr_auto] wrap-anywhere hover:bg-muted sm:grid-cols-[12rem_1fr_auto]"
            >
              <span className="col-span-2 label text-muted-foreground sm:col-span-1">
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
          <li className="border-b py-4 label text-muted-foreground">
            Nothing here yet
          </li>
        )}
      </ul>
    </section>
  )
}
