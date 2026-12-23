import { useEffect, useLayoutEffect, useState } from 'react'
import { Route, Routes, useLocation } from 'react-router'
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
  { to: '/', label: 'Work', end: true },
  { to: '/about', label: 'About' },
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
      <div className="flex min-h-svh flex-col pl-[57px] xl:pl-0">
        <header className="sticky top-0 z-10 border-b bg-background/90 backdrop-blur">
          <div className="mx-auto flex h-14 max-w-3xl items-center justify-between px-4 sm:px-6">
            <TabKeys tabs={TABS} />
            <div className="flex items-center gap-1.5 sm:gap-2">
              <ThemeToggle />
            </div>
          </div>
        </header>

        {/* Traces of this page, docked full height on the left. Collapses to a rail. */}
        <TraceDock open={tracesOpen} onOpen={() => setOpen(true)} onClose={() => setOpen(false)} />

        <main className="mx-auto w-full max-w-3xl flex-1 px-4 sm:px-6">
          <Routes>
            <Route path="/" element={<Home />} />
            <Route path="/about" element={<About />} />
            <Route path="/:section" element={<Section />} />
            <Route path="/:section/:slug" element={<Post />} />
            <Route path="*" element={<NotFound />} />
          </Routes>
        </main>

        <footer className="border-t">
          <div className="mx-auto flex max-w-3xl items-center justify-between gap-4 px-4 py-6 font-mono text-[11px] tracking-[0.08em] text-muted-foreground uppercase sm:px-6">
            <span>
              © {YEAR} {profile.name}
            </span>
            <span className="flex gap-4">
              {profile.links.map((link) => (
                <a key={link.label} href={link.href} target="_blank" rel="noreferrer" className="hover:text-foreground">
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
