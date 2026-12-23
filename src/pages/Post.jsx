import { useEffect, useRef } from 'react'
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
  const bar = useRef(null)
  useEffect(() => {
    const update = () => {
      const max = document.documentElement.scrollHeight - innerHeight
      if (bar.current) bar.current.style.transform = `scaleX(${max > 0 ? Math.min(1, scrollY / max) : 1})`
    }
    update()
    addEventListener('scroll', update, { passive: true })
    addEventListener('resize', update)
    return () => {
      removeEventListener('scroll', update)
      removeEventListener('resize', update)
    }
  }, [post])
  if (!post) return <NotFound />

  return (
    <article className="page">
      {/* Reading progress, pinned under the header. */}
      <div ref={bar} aria-hidden className="fixed inset-x-0 top-header z-10 h-0.5 origin-left scale-x-0 bg-signal" />
      <Link
        to={`/${section.slug}`}
        className="back label"
      >
        ← {section.label}
      </Link>
      <h1 className="title mt-4">{post.title}</h1>
      <p className="mt-4 label text-muted-foreground">{formatDate(post.date)}</p>
      {/* Post bodies are the site owner's own Markdown files, rendered at build time. */}
      <div className="prose datum mt-8 pt-8" dangerouslySetInnerHTML={{ __html: renderPost(post) }} />
    </article>
  )
}
