import { useLayoutEffect, useRef, useState } from 'react'
import { MODES, useFx } from '@/lib/fx'
import { cn } from '@/lib/utils'

// Mode selector: the same square keys and sliding block as the top tabs, in mono.
export function FxKeys() {
  const { fx, setFx } = useFx()
  const keys = useRef({})
  const [block, setBlock] = useState(null)
  const mode = MODES.find((m) => m.id === fx)

  useLayoutEffect(() => {
    const measure = () => {
      const node = keys.current[fx]
      setBlock(node ? { left: node.offsetLeft, width: node.offsetWidth } : null)
    }
    measure()
    document.fonts?.ready.then(measure)
    addEventListener('resize', measure)
    return () => removeEventListener('resize', measure)
  }, [fx])

  return (
    <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:gap-5">
      <div role="radiogroup" aria-label="Interactive mode" className="relative flex h-7 w-fit border border-foreground/25">
        {block && (
          <span
            aria-hidden
            className="absolute inset-y-0 bg-foreground transition-[left,width] duration-300 ease-[cubic-bezier(0.2,0.8,0.2,1)]"
            style={{ left: block.left, width: block.width }}
          />
        )}
        {MODES.map((m, i) => (
          <button
            key={m.id}
            type="button"
            role="radio"
            aria-checked={fx === m.id}
            ref={(node) => {
              keys.current[m.id] = node
            }}
            onClick={() => setFx(m.id)}
            className={cn(
              'relative px-2.5 transition-colors duration-200',
              i > 0 && 'border-l border-foreground/25',
              fx === m.id ? 'text-background' : 'hover:text-foreground',
            )}
          >
            {m.label}
          </button>
        ))}
      </div>
      <span className="normal-case tracking-normal">{mode?.hint}</span>
    </div>
  )
}
