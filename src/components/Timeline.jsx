import * as d3 from 'd3'
import { useEffect, useRef, useState } from 'react'
import { companies, lookFor, roles } from '@/lib/career'
import { TILE, TILE_RADIUS, shapes } from '@/lib/shapes'

const ROW = 40
const GAP = 8
const AXIS = 28
// Most recent company on the top row.
const rows = [...companies].reverse()

// Career as blocks: one row per company, one block per role, width = time in the role.
export function Timeline({ active, onActive }) {
  const ref = useRef(null)
  const [width, setWidth] = useState(0)
  const drawn = useRef(false)
  const bodyHeight = rows.length * (ROW + GAP) - GAP
  const height = bodyHeight + AXIS

  useEffect(() => {
    const observer = new ResizeObserver(([entry]) => setWidth(entry.contentRect.width))
    observer.observe(ref.current)
    return () => observer.disconnect()
  }, [])

  useEffect(() => {
    if (!width) return
    const svg = d3.select(ref.current).select('svg')
    const x = d3
      .scaleTime()
      .domain([d3.min(roles, (d) => d.from), d3.max(roles, (d) => d.to)])
      .range([0, width])
    const y = d3
      .scaleBand()
      .domain(rows)
      .range([0, bodyHeight + GAP])
      .paddingInner(GAP / (ROW + GAP))
    const bh = y.bandwidth()
    const blockWidth = (d) => Math.max(bh * 0.5, x(d.to) - x(d.from) - 3)
    // Short blocks near the end keep their minimum width without running past the chart.
    const blockX = (d) => Math.min(x(d.from), width - blockWidth(d))

    const blocks = svg
      .select('.blocks')
      .selectAll('g')
      .data(roles, (d) => d.id)
      .join((enter) => {
        const g = enter.append('g')
        g.append('rect').attr('width', 0)
        g.append('path').attr('opacity', 0)
        return g
      })
      .attr('class', 'cursor-pointer transition-opacity duration-150')
      .on('pointerenter', (_, d) => onActive(d.id))
      .on('pointerleave', () => onActive(null))

    // Grow in once on first draw; later resizes redraw in place without replaying the animation.
    const intro = !drawn.current
    drawn.current = true
    const rects = blocks
      .select('rect')
      .interrupt()
      .attr('x', blockX)
      .attr('y', (d) => y(d.company))
      .attr('height', bh)
      .attr('rx', 6)
      .style('fill', (d) => lookFor(d.company).fill)
    if (intro) {
      rects
        .transition()
        .delay((_, i) => i * 140)
        .duration(700)
        .ease(d3.easeCubicOut)
        .attr('width', blockWidth)
    } else rects.attr('width', blockWidth)

    const markSize = bh * 0.8
    const marks = blocks
      .select('path')
      .interrupt()
      .attr('fill-rule', 'evenodd')
      .attr('d', (d) => shapes[lookFor(d.company).shape])
      .attr('clip-path', 'url(#mark-clip)')
      .attr('transform', (d) => `translate(${blockX(d) + bh * 0.1},${y(d.company) + bh * 0.1}) scale(${markSize / TILE})`)
      .style('fill', (d) => lookFor(d.company).mark)
    const markOpacity = (d) => (blockWidth(d) > bh * 1.2 ? 1 : 0)
    if (intro) {
      marks
        .transition()
        .delay((_, i) => 400 + i * 140)
        .duration(400)
        .attr('opacity', markOpacity)
    } else marks.attr('opacity', markOpacity)

    const years = x.ticks(d3.timeYear.every(1))
    svg
      .select('.axis')
      .selectAll('text')
      .data(years)
      .join('text')
      .attr('x', (d) => x(d))
      .attr('y', bodyHeight + 20)
      .attr('class', 'fill-muted-foreground text-[11px] tabular-nums')
      .text(d3.timeFormat('%Y'))
    svg
      .select('.axis')
      .selectAll('line')
      .data(years)
      .join('line')
      .attr('x1', (d) => x(d))
      .attr('x2', (d) => x(d))
      .attr('y1', bodyHeight + 4)
      .attr('y2', bodyHeight + 8)
      .attr('class', 'stroke-muted-foreground')
  }, [width, bodyHeight, onActive])

  useEffect(() => {
    d3.select(ref.current)
      .selectAll('.blocks g')
      .style('opacity', (d) => (active && d.id !== active ? 0.3 : 1))
  }, [active, width])

  return (
    <div ref={ref} className="w-full">
      <svg width={width} height={height} className="block overflow-visible" role="img" aria-label="Career timeline">
        <clipPath id="mark-clip">
          <rect width={TILE} height={TILE} rx={TILE_RADIUS * 1.5} />
        </clipPath>
        <g className="blocks" />
        <g className="axis" />
      </svg>
    </div>
  )
}
