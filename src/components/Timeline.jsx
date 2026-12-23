import * as d3 from 'd3'
import { useEffect, useRef, useState } from 'react'
import { blockFill, companies, roles } from '@/lib/career'

const ROW = 32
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
    const blockWidth = (d) => Math.max(bh * 0.5, x(d.to) - x(d.from) - 2)
    // Short blocks near the end keep their minimum width without running past the chart.
    const blockX = (d) => Math.min(x(d.from), width - blockWidth(d))

    const blocks = svg
      .select('.blocks')
      .selectAll('g')
      .data(roles, (d) => d.id)
      .join((enter) => {
        const g = enter.append('g')
        g.append('rect').attr('width', 0)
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
      .style('fill', (d) => blockFill(d.company))
    if (intro) {
      rects
        .transition()
        .delay((_, i) => i * 140)
        .duration(700)
        .ease(d3.easeCubicOut)
        .attr('width', blockWidth)
    } else rects.attr('width', blockWidth)

    const years = x.ticks(d3.timeYear.every(1))
    svg
      .select('.axis')
      .selectAll('text')
      .data(years)
      .join('text')
      .attr('x', (d) => x(d) + 4)
      .attr('y', bodyHeight + GAP + 16)
      .attr('class', 'fill-muted-foreground text-[11px] tabular-nums')
      .text(d3.timeFormat('%Y'))
    svg
      .select('.axis')
      .selectAll('line')
      .data(years)
      .join('line')
      .attr('x1', (d) => x(d))
      .attr('x2', (d) => x(d))
      .attr('y1', bodyHeight + GAP)
      .attr('y2', bodyHeight + GAP + 5)
      .attr('class', 'stroke-muted-foreground')
    svg
      .select('.axis')
      .selectAll('path')
      .data([0])
      .join('path')
      .attr('d', `M0,${bodyHeight + GAP}H${width}`)
      .attr('class', 'stroke-border')
  }, [width, bodyHeight, onActive])

  useEffect(() => {
    d3.select(ref.current)
      .selectAll('.blocks g')
      .style('opacity', (d) => (active && d.id !== active ? 0.3 : 1))
  }, [active, width])

  return (
    <div ref={ref} className="w-full">
      <svg width={width} height={height} className="block overflow-visible" role="img" aria-label="Career timeline">
        <g className="blocks" />
        <g className="axis" />
      </svg>
    </div>
  )
}
