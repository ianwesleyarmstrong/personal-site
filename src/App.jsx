import { useEffect, useLayoutEffect } from 'react'
import { Route, Routes, useLocation } from 'react-router'
import { FxKeys } from '@/components/FxKeys'
import { TabKeys } from '@/components/TabKeys'
import { ThemeToggle } from '@/components/ThemeToggle'
import { TracePanel } from '@/components/TracePanel'
import { TooltipProvider } from '@/components/ui/tooltip'
import { About } from '@/pages/About'
import { Home } from '@/pages/Home'
import { NotFound } from '@/pages/NotFound'
import { Post } from '@/pages/Post'
import { Section } from '@/pages/Section'
import { useFx } from '@/lib/fx'
import { addSpan, recordLoad, setCurrent, startGroup } from '@/lib/trace'
import { profile } from '@/profile.js'
import { sections } from '@/sections'

const YEAR = new Date().getFullYear()
const TABS = [
  { to: '/', label: 'Work', end: true },
  { to: '/about', label: 'About' },
  ...sections.map((s) => ({ to: `/${s.slug}`, label: s.label }))]

// Time of the last click, so a route span can start at the input that caused it.
let lastClick = 0
let tracedPath = null
if (typeof window !== 'undefined') addEventListener('click', () => (lastClick = performance.now()), true)

export default function App() {
  const { pathname } = useLocation()
  const { fx } = useFx()
  useEffect(() => {
    window.scrollTo(0, 0)
  }, [pathname])

  // Trace: the page load once, then one span group per route change.
  useLayoutEffect(() => {
    const commit = performance.now()
    const first = tracedPath === null
    if (tracedPath === pathname) return // StrictMode runs effects twice in dev
    tracedPath = pathname
    if (first) return recordLoad()
    const start = commit - lastClick < 1000 ? lastClick : commit
    const group = startGroup(`route ${pathname}`, start)
    setCurrent(group)
    addSpan(group, 'click → commit', start, commit)
    requestAnimationFrame(() => addSpan(group, 'paint', commit, performance.now()))
  }, [pathname])

  return (
    <TooltipProvider>
      <div className="flex min-h-svh flex-col">
        <header className="sticky top-0 z-10 border-b bg-background/90 backdrop-blur">
          <div className="mx-auto flex h-14 max-w-3xl items-center justify-between px-4 sm:px-6">
            <TabKeys tabs={TABS} />
            <ThemeToggle />
          </div>
        </header>

        {/* Trace sits in the left margin on wide screens, and above the mode keys otherwise. */}
        {fx === 'trace' && (
          <aside
            aria-label="Page trace"
            className="fixed top-14 bottom-0 left-0 hidden w-[calc((100vw-48rem)/2)] max-w-80 overflow-y-auto border-r px-5 py-6 font-mono text-[10px] tracking-[0.08em] text-muted-foreground uppercase xl:block"
          >
            <div className="mb-4 tracking-[0.14em] text-foreground">Trace</div>
            <TracePanel />
          </aside>
        )}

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
          <div className="mx-auto max-w-3xl px-4 pt-6 font-mono text-[11px] tracking-[0.08em] text-muted-foreground uppercase sm:px-6">
            {fx === 'trace' && (
              <div className="mb-6 xl:hidden">
                <TracePanel />
              </div>
            )}
            <FxKeys />
          </div>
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
