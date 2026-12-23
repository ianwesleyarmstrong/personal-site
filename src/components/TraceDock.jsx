import { useEffect, useState } from 'react'
import { TraceView } from '@/components/TraceView'
import { ScrollArea } from '@/components/ui/scroll-area'
import { cn } from '@/lib/utils'

const KEY = 'traces-width'
const MIN = 240
const max = () => Math.round(window.innerWidth * 0.9)
const clamp = (w) => Math.max(MIN, Math.min(max(), w))

function storedWidth() {
  try {
    const w = Number(localStorage.getItem(KEY))
    return w ? clamp(w) : null
  } catch {
    return null
  }
}

// The trace panel, docked full height to the left edge. Its top row lines up with the site
// header. It has a reserved column on xl screens and is a drawer below that. Drag its
// right edge (or use the arrow keys on it) to resize; double-click the edge to reset.
export function TraceDock({ open, onOpen, onClose }) {
  const [width, setWidth] = useState(storedWidth) // null: the default dock width
  // The page is inset by the dock's width on wide screens, so share a resized width with it.
  useEffect(() => {
    const root = document.documentElement.style
    if (width == null) root.removeProperty('--dock-w')
    else root.setProperty('--dock-w', `${width}px`)
  }, [width])
  const save = (w) => {
    setWidth(w)
    try {
      if (w == null) localStorage.removeItem(KEY)
      else localStorage.setItem(KEY, String(w))
    } catch {
      // Storage can be blocked; the width lasts for this visit.
    }
  }

  const onPointerDown = (e) => {
    if (e.button !== 0) return
    e.preventDefault()
    const handle = e.currentTarget
    handle.focus()
    handle.setPointerCapture(e.pointerId)
    const move = (ev) => setWidth(clamp(ev.clientX))
    const up = (ev) => {
      handle.removeEventListener('pointermove', move)
      handle.removeEventListener('pointerup', up)
      save(clamp(ev.clientX))
    }
    handle.addEventListener('pointermove', move)
    handle.addEventListener('pointerup', up)
  }
  const onKeyDown = (e) => {
    const step = { ArrowLeft: -16, ArrowRight: 16 }[e.key]
    if (!step) return
    e.preventDefault()
    save(clamp((width ?? e.currentTarget.parentElement.offsetWidth) + step))
  }

  useEffect(() => {
    if (!open) return
    const onKey = (e) => e.key === 'Escape' && window.innerWidth < 1280 && onClose()
    addEventListener('keydown', onKey)
    return () => removeEventListener('keydown', onKey)
  }, [open, onClose])

  // Collapsed: a full-height rail as wide as the header is tall, so its top cell is square.
  if (!open)
    return (
      <aside aria-label="Traces" className="fixed inset-y-0 left-0 z-30 flex w-rail flex-col border-r bg-background">
        <div className="toolbar box-content justify-start border-b pl-3">
          <button
            type="button"
            onClick={onOpen}
            aria-label="Show traces"
            aria-expanded={false}
            aria-controls="traces-drawer"
            title="Show traces (Ctrl+B)"
            className="key frame w-control px-0 text-muted-foreground hover:text-foreground"
          >
            ›
          </button>
        </div>
        <button
          type="button"
          onClick={onOpen}
          tabIndex={-1}
          aria-hidden
          className="group flex flex-1 items-start justify-center pt-4 hover:bg-muted"
        >
          <span className="label text-muted-foreground [writing-mode:vertical-rl] group-hover:text-foreground">
            Traces
          </span>
        </button>
      </aside>
    )

  return (
    <aside
      id="traces-drawer"
      aria-label="Traces"
      className={cn(
        'fixed inset-y-0 left-0 z-30 flex max-w-full flex-col border-r bg-background text-muted-foreground',
        width == null && 'w-full sm:w-dock',
      )}
      style={width == null ? undefined : { width }}
    >
      {/* Same height as the site header (plus its 1px rule), so the rules line up. The toggle
          sits where it sits on the collapsed rail (12px in on every side), so it never moves. */}
      <div className="toolbar box-content justify-start gap-3 border-b pl-3">
        <button
          type="button"
          onClick={onClose}
          aria-label="Hide traces"
          aria-expanded
          aria-controls="traces-drawer"
          title="Hide traces (Ctrl+B)"
          className="key frame w-control px-0 hover:text-foreground"
        >
          ‹
        </button>
        <span className="label text-foreground">Traces</span>
        <kbd className="label ml-auto mr-4 font-normal text-muted-foreground" title="Ctrl+B">^B</kbd>
      </div>
      <ScrollArea className="min-h-0 flex-1" contentClassName="p-4 pr-5">
        <TraceView />
      </ScrollArea>
      <div
        role="separator"
        aria-orientation="vertical"
        aria-label="Resize traces"
        aria-valuenow={width ?? undefined}
        tabIndex={0}
        onPointerDown={onPointerDown}
        onKeyDown={onKeyDown}
        onDoubleClick={() => save(null)}
        className="absolute inset-y-0 -right-1 w-2 cursor-col-resize touch-none outline-none after:absolute after:inset-y-0 after:left-1/2 after:w-px after:-translate-x-1/2 after:transition-colors hover:after:bg-foreground focus-visible:after:bg-ring active:after:bg-foreground"
      />
    </aside>
  )
}
