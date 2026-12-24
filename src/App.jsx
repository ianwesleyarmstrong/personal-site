import { useEffect, useLayoutEffect, useState } from 'react'
import { Navigate, Route, Routes, useLocation } from 'react-router'
import { TabKeys } from '@/components/TabKeys'
import { ThemeToggle } from '@/components/ThemeToggle'
import { TraceDock } from '@/components/TraceDock'
import { TooltipProvider } from '@/components/ui/tooltip'
import { About } from '@/pages/About'
import { Home } from '@/pages/Home'
import { NotFound } from '@/pages/NotFound'
import { Post } from '@/pages/Post'
import { Section } from '@/pages/Section'
import { addSpan, recordLoad, setCurrent, startTrace } from '@/lib/trace'
import { profile } from '@/profile.js'
import { sections } from '@/sections'

const YEAR = new Date().getFullYear()
const TABS = [
  { to: '/', label: 'About', end: true },
  { to: '/work', label: 'Work' },
  ...sections.map((s) => ({ to: `/${s.slug}`, label: s.label }))]

// Traces start open where there is a margin for them (xl), unless the viewer chose otherwise.
function initialTracesOpen() {
  try {
    const v = localStorage.getItem('traces-open')
    if (v != null) return v === '1'
  } catch {
    // Fall through to the default.
  }
  return window.innerWidth >= 1280
}

// Time of the last click, so a route span can start at the input that caused it.
let lastClick = 0
let tracedPath = null
if (typeof window !== 'undefined') addEventListener('click', () => (lastClick = performance.now()), true)

export default function App() {
  const { pathname } = useLocation()
  const [tracesOpen, setTracesOpen] = useState(initialTracesOpen)
  const setOpen = (open) => {
    setTracesOpen(open)
    try {
      localStorage.setItem('traces-open', open ? '1' : '0')
    } catch {
      // Storage can be blocked; the choice lasts for this visit.
    }
  }
  useEffect(() => {
    window.scrollTo(0, 0)
  }, [pathname])

  // Ctrl+B toggles the trace sidebar, as in an editor.
  useEffect(() => {
    const onKey = (e) => {
      if (!e.ctrlKey || e.metaKey || e.altKey || e.key.toLowerCase() !== 'b') return
      if (e.target.closest?.('input, textarea, [contenteditable="true"]')) return
      e.preventDefault()
      setTracesOpen((open) => {
        try {
          localStorage.setItem('traces-open', open ? '0' : '1')
        } catch {
          // Storage can be blocked; the choice lasts for this visit.
        }
        return !open
      })
    }
    addEventListener('keydown', onKey)
    return () => removeEventListener('keydown', onKey)
  }, [])

  // Trace: the page load once, then one span group per route change.
  useLayoutEffect(() => {
    const commit = performance.now()
    const first = tracedPath === null
    if (tracedPath === pathname) return // StrictMode runs effects twice in dev
    tracedPath = pathname
    if (first) return recordLoad()
    const start = commit - lastClick < 1000 ? lastClick : commit
    const trace = startTrace(`GET ${pathname}`, 'router', start)
    setCurrent(trace)
    addSpan(trace, { name: 'react.commit', service: 'react', start, end: commit })
    requestAnimationFrame(() => addSpan(trace, { name: 'paint', service: 'browser', start: commit, end: performance.now() }))
  }, [pathname])

  return (
    <TooltipProvider>
      <div data-traces={tracesOpen} className="flex min-h-svh flex-col pl-rail min-[900px]:data-[traces=true]:pl-dock">
        <header className="sticky top-0 z-10 border-b bg-background">
          <div className="sheet toolbar">
            <TabKeys tabs={TABS} />
            <ThemeToggle />
          </div>
        </header>

        {/* Traces of this page, docked full height on the left. Collapses to a rail. */}
        <TraceDock open={tracesOpen} onOpen={() => setOpen(true)} onClose={() => setOpen(false)} />

        <main className="sheet flex-1">
          <Routes>
            <Route path="/" element={<About />} />
            <Route path="/work" element={<Home />} />
            {/* About used to live here; keep old links working. */}
            <Route path="/about" element={<Navigate to="/" replace />} />
            <Route path="/:section" element={<Section />} />
            <Route path="/:section/:slug" element={<Post />} />
            <Route path="*" element={<NotFound />} />
          </Routes>
        </main>

        <footer className="border-t">
          <div className="sheet label flex flex-wrap items-center justify-between gap-x-4 gap-y-1 py-4 text-muted-foreground">
            <span>
              © {YEAR} {profile.name}
            </span>
            <span className="flex gap-4">
              {profile.links.map((link) => (
                <a key={link.label} href={link.href} target="_blank" rel="noreferrer" className="back">
                  {link.label} ↗
                </a>
              ))}
            </span>
          </div>
        </footer>
      </div>
    </TooltipProvider>
  )
}
