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
    <article className="pt-12 pb-20 sm:pt-16">
      {/* Reading progress, pinned under the header. */}
      <div ref={bar} aria-hidden className="fixed inset-x-0 top-14 z-10 h-0.5 origin-left scale-x-0 bg-signal" />
      <Link
        to={`/${section.slug}`}
        className="font-mono text-[11px] tracking-[0.1em] text-muted-foreground uppercase hover:text-foreground"
      >
        ← {section.label}
      </Link>
      <h1 className="mt-10 text-4xl leading-[1.1] font-semibold tracking-[-0.03em] sm:text-5xl">{post.title}</h1>
      <p className="mt-4 font-mono text-xs tracking-[0.06em] text-muted-foreground uppercase">{formatDate(post.date)}</p>
      {/* Post bodies are the site owner's own Markdown files, rendered at build time. */}
      <div className="prose mt-12 border-t pt-10" dangerouslySetInnerHTML={{ __html: renderPost(post) }} />
    </article>
  )
}
