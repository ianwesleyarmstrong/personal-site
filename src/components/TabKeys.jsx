import { useLayoutEffect, useRef, useState } from 'react'
import { NavLink, useLocation } from 'react-router'
import { cn } from '@/lib/utils'

// A row of square keys. A filled block slides under the key for the open tab.
export function TabKeys({ tabs }) {
  const { pathname } = useLocation()
  const keys = useRef({})
  const [block, setBlock] = useState(null)
  const activeTo = tabs.find((t) => (t.end ? pathname === t.to : pathname.startsWith(t.to)))?.to

  useLayoutEffect(() => {
    const measure = () => {
      const node = keys.current[activeTo]
      setBlock(node ? { left: node.offsetLeft, width: node.offsetWidth } : null)
    }
    measure()
    // Fonts load after first paint and change key widths.
    document.fonts?.ready.then(measure)
    addEventListener('resize', measure)
    return () => removeEventListener('resize', measure)
  }, [activeTo])

  return (
    <nav className="relative flex text-muted-foreground">
      {block && (
        <span
          aria-hidden
          className="absolute inset-y-0 bg-signal transition-[left,width] duration-300 ease-[cubic-bezier(0.2,0.8,0.2,1)]"
          style={{ left: block.left, width: block.width }}
        />
      )}
      {tabs.map((tab, i) => (
        <NavLink
          key={tab.to}
          to={tab.to}
          end={tab.end}
          ref={(node) => {
            keys.current[tab.to] = node
          }}
          className={({ isActive }) =>
            cn(
              'key relative border border-muted-foreground duration-200',
              i > 0 && 'border-l-0',
              isActive ? 'text-background' : 'hover:text-foreground',
            )
          }
        >
          <span aria-hidden className="hidden sm:inline">{String(i + 1).padStart(2, '0')}</span>
          {tab.label}
        </NavLink>
      ))}
    </nav>
  )
}
