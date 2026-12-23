import { useEffect } from 'react'
import { Link, useParams } from 'react-router'
import { findPost, formatDate, renderPost } from '@/lib/posts'
import { NotFound } from '@/pages/NotFound'
import { profile } from '@/profile.js'
import { sections } from '@/sections'

export function Post() {
  const params = useParams()
  const section = sections.find((s) => s.slug === params.section)
  const post = section && findPost(section.slug, params.slug)
  useEffect(() => {
    document.title = post ? `${post.title} · ${profile.name}` : profile.name
  }, [post])
  if (!post) return <NotFound />

  return (
    <article className="pt-12 pb-20 sm:pt-16">
      <Link to={`/${section.slug}`} className="text-sm text-muted-foreground hover:text-foreground">
        ← {section.label}
      </Link>
      <h1 className="mt-10 text-4xl leading-[1.1] font-semibold tracking-[-0.03em] sm:text-5xl">{post.title}</h1>
      <p className="mt-4 text-sm text-muted-foreground tabular-nums">{formatDate(post.date)}</p>
      {/* Post bodies are the site owner's own Markdown files, rendered at build time. */}
      <div className="prose mt-12 border-t pt-10" dangerouslySetInnerHTML={{ __html: renderPost(post) }} />
    </article>
  )
}
