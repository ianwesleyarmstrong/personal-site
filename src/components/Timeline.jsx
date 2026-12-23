import * as d3 from 'd3'
// d3 is marked side-effect free, so the build drops the patch that adds
// selection.transition/.interrupt. Import it directly to keep it.
import 'd3-transition'
import { useEffect, useRef, useState } from 'react'
import { blockFill, companies, roles } from '@/lib/career'

const ROW = 32
const GAP = 8
const TOP = 22 // room for the NOW needle's label
const AXIS = 30
// Most recent company on the top row.
const rows = [...companies].reverse()

// Career as blocks on a tuning scale: one row per company, one block per role, width = time in the role.
export function Timeline({ active, onActive }) {
  const ref = useRef(null)
  const [width, setWidth] = useState(0)
  const drawn = useRef(false)
  const bodyHeight = rows.length * (ROW + GAP) - GAP
  const base = bodyHeight + GAP // y of the scale's baseline
  const height = TOP + base + AXIS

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
    const y = d3.scaleBand().domain(rows).range([0, base]).paddingInner(GAP / (ROW + GAP))
    const bh = y.bandwidth()
    const blockWidth = (d) => Math.max(bh * 0.5, x(d.to) - x(d.from) - 2)
    // Short blocks near the end keep their minimum width without running past the chart.
    const blockX = (d) => Math.min(x(d.from), width - blockWidth(d))
    const years = x.ticks(d3.timeYear.every(1))
    const months = x.ticks(d3.timeMonth.every(1))

    // Year grid behind the blocks.
    svg
      .select('.grid')
      .selectAll('line')
      .data(years)
      .join('line')
      .attr('x1', (d) => Math.round(x(d)) + 0.5)
      .attr('x2', (d) => Math.round(x(d)) + 0.5)
      .attr('y1', 0)
      .attr('y2', base)
      .attr('class', 'stroke-border')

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
        .delay((_, i) => i * 120)
        .duration(650)
        .ease(d3.easeCubicOut)
        .attr('width', blockWidth)
    } else rects.attr('width', blockWidth)

    // The scale: a baseline, a short tick per month, a long tick and a label per year.
    const axis = svg.select('.axis')
    axis
      .selectAll('path')
      .data([0])
      .join('path')
      .attr('d', `M0,${base + 0.5}H${width}`)
      .attr('class', 'stroke-foreground/40')
    axis
      .selectAll('line')
      .data(months)
      .join('line')
      .attr('x1', (d) => Math.round(x(d)) + 0.5)
      .attr('x2', (d) => Math.round(x(d)) + 0.5)
      .attr('y1', base)
      .attr('y2', (d) => base + (d.getMonth() === 0 ? 9 : 4))
      .attr('class', (d) => (d.getMonth() === 0 ? 'stroke-foreground/60' : 'stroke-foreground/25'))
    axis
      .selectAll('text')
      .data(years)
      .join('text')
      .attr('x', (d) => x(d) + 4)
      .attr('y', base + 21)
      .attr('class', 'fill-muted-foreground font-mono text-[10px] tracking-[0.06em]')
      .text(d3.timeFormat('%Y'))

    // NOW needle at the right edge of the scale.
    const now = svg.select('.now')
    now
      .selectAll('line')
      .data([0])
      .join('line')
      .attr('x1', width - 0.5)
      .attr('x2', width - 0.5)
      .attr('y1', -TOP + 4)
      .attr('y2', base + 9)
      .style('stroke', 'var(--signal)')
    now
      .selectAll('text')
      .data([0])
      .join('text')
      .attr('x', width - 6)
      .attr('y', -TOP + 12)
      .attr('text-anchor', 'end')
      .attr('class', 'fill-foreground font-mono text-[10px] tracking-[0.14em]')
      .text('NOW')
  }, [width, base, onActive])

  useEffect(() => {
    d3.select(ref.current)
      .selectAll('.blocks g')
      .style('opacity', (d) => (active && d.id !== active ? 0.3 : 1))
  }, [active, width])

  return (
    <div ref={ref} className="w-full">
      <svg width={width} height={height} className="block overflow-visible" role="img" aria-label="Career timeline">
        <g transform={`translate(0,${TOP})`}>
          <g className="grid" />
          <g className="blocks" />
          <g className="axis" />
          <g className="now" />
        </g>
      </svg>
    </div>
  )
}
