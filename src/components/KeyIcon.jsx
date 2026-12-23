import { lookFor } from '@/lib/career'
import { shapes } from '@/lib/shapes'

const SIZE = 20

// The company's key from the timeline, at icon size.
export function KeyIcon({ company }) {
  const look = lookFor(company)
  return (
    <svg width={SIZE} height={SIZE} aria-hidden className="shrink-0">
      <rect width={SIZE} height={SIZE} rx={4} style={{ fill: look.fill }} />
      <path d={shapes[look.shape](SIZE)} fillRule="evenodd" style={{ fill: look.mark }} />
    </svg>
  )
}
