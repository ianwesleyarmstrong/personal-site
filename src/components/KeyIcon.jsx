import { useId } from 'react'
import { lookFor } from '@/lib/career'
import { TILE, TILE_RADIUS, shapes } from '@/lib/shapes'

const SIZE = 20

// The company's square from the timeline, at icon size.
export function KeyIcon({ company }) {
  const clip = useId()
  const look = lookFor(company)
  return (
    <svg width={SIZE} height={SIZE} viewBox={`0 0 ${TILE} ${TILE}`} aria-hidden className="shrink-0">
      <clipPath id={clip}>
        <rect width={TILE} height={TILE} rx={TILE_RADIUS * 2} />
      </clipPath>
      <g clipPath={`url(#${clip})`}>
        <rect width={TILE} height={TILE} style={{ fill: look.fill }} />
        <path d={shapes[look.shape]} fillRule="evenodd" style={{ fill: look.mark }} />
      </g>
    </svg>
  )
}
