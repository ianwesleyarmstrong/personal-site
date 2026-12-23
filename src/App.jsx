import { useEffect } from 'react'
import { NavLink, Route, Routes, useLocation } from 'react-router'
import { ThemeToggle } from '@/components/ThemeToggle'
import { TooltipProvider } from '@/components/ui/tooltip'
import { cn } from '@/lib/utils'
import { Home } from '@/pages/Home'
import { NotFound } from '@/pages/NotFound'
import { Post } from '@/pages/Post'
import { Section } from '@/pages/Section'
import { profile } from '@/profile.js'
import { sections } from '@/sections'

const YEAR = new Date().getFullYear()
const TABS = [{ to: '/', label: 'Work', end: true }, ...sections.map((s) => ({ to: `/${s.slug}`, label: s.label }))]

function Tab({ to, label, end }) {
  return (
    <NavLink
      to={to}
      end={end}
      className={({ isActive }) =>
        cn(
          'relative flex items-center px-3 text-sm transition-colors',
          'after:absolute after:inset-x-3 after:-bottom-px after:h-0.5 after:bg-foreground after:transition-opacity',
          isActive ? 'text-foreground after:opacity-100' : 'text-muted-foreground after:opacity-0 hover:text-foreground',
        )
      }
    >
      {label}
    </NavLink>
  )
}

export default function App() {
  const { pathname } = useLocation()
  useEffect(() => {
    window.scrollTo(0, 0)
  }, [pathname])

  return (
    <TooltipProvider>
      <div className="flex min-h-svh flex-col">
        <header className="sticky top-0 z-10 border-b bg-background/90 backdrop-blur">
          <div className="mx-auto flex h-12 max-w-3xl items-stretch justify-between px-4 sm:px-6">
            <nav className="-ml-3 flex">
              {TABS.map((tab) => (
                <Tab key={tab.to} {...tab} />
              ))}
            </nav>
            <div className="-mr-2 flex items-center">
              <ThemeToggle />
            </div>
          </div>
        </header>

        <main className="mx-auto w-full max-w-3xl flex-1 px-4 sm:px-6">
          <Routes>
            <Route path="/" element={<Home />} />
            <Route path="/:section" element={<Section />} />
            <Route path="/:section/:slug" element={<Post />} />
            <Route path="*" element={<NotFound />} />
          </Routes>
        </main>

        <footer className="border-t">
          <div className="mx-auto flex max-w-3xl items-center justify-between gap-4 px-4 py-6 text-xs text-muted-foreground sm:px-6">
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
