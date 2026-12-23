import { useState } from 'react'
import { TraceView } from '@/components/TraceView'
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

// The trace panel, docked to the left edge. On xl screens it always shows in the margin;
// below that it opens as a drawer. Drag its right edge (or use the arrow keys on it) to
// resize; double-click the edge to reset.
export function TraceDock({ open }) {
  const [width, setWidth] = useState(storedWidth) // null: fit the margin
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

  return (
    <aside
      id="traces-drawer"
      aria-label="Traces"
      className={cn(
        'fixed top-14 bottom-0 left-0 z-20 border-r bg-background text-muted-foreground',
        width == null && 'w-[min(28rem,100vw)] xl:w-[calc((100vw-48rem)/2)] xl:max-w-[28rem]',
        open ? 'block' : 'hidden xl:block',
      )}
      style={width == null ? undefined : { width }}
    >
      <div className="h-full overflow-y-auto px-5 py-6">
        <TraceView />
      </div>
      <div
        role="separator"
        aria-orientation="vertical"
        aria-label="Resize traces"
        aria-valuenow={width ?? undefined}
        tabIndex={0}
        onPointerDown={onPointerDown}
        onKeyDown={onKeyDown}
        onDoubleClick={() => save(null)}
        className="absolute inset-y-0 -right-1.5 w-3 cursor-col-resize touch-none outline-none after:absolute after:inset-y-0 after:left-1/2 after:w-px after:-translate-x-1/2 after:transition-colors hover:after:bg-foreground focus-visible:after:bg-ring active:after:bg-foreground"
      />
    </aside>
  )
}
