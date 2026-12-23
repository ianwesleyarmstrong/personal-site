import * as d3 from 'd3'
import { useEffect, useRef, useState } from 'react'
import { companies, roles } from '@/lib/career'

const ROW = 44
const BAR = 10
const AXIS = 28

const barClass = (d, active) =>
  'cursor-pointer transition-[fill] duration-200 ' +
  (active ? (d.id === active ? 'fill-brand' : 'fill-foreground/15') : d.current ? 'fill-brand' : 'fill-foreground/35')

const labelClass = (company, active) =>
  'font-mono text-[11px] transition-[fill] duration-200 ' +
  (active?.startsWith(`${company}:`) ? 'fill-foreground' : 'fill-muted-foreground')

// Career as a Gantt chart: one row per company, one bar per role.
export function Timeline({ active, onActive }) {
  const ref = useRef(null)
  const [width, setWidth] = useState(0)
  const height = companies.length * ROW + AXIS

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
      .domain([d3.timeMonth.offset(d3.min(roles, (d) => d.from), -1), d3.max(roles, (d) => d.to)])
      .range([0, width - 6])
    const y = d3.scaleBand().domain(companies).range([0, companies.length * ROW])
    const barY = (d) => y(d.company) + ROW - BAR - 8

    svg
      .select('.grid')
      .selectAll('line')
      .data(x.ticks(d3.timeYear.every(1)))
      .join('line')
      .attr('x1', x)
      .attr('x2', x)
      .attr('y1', 0)
      .attr('y2', companies.length * ROW)
      .attr('class', 'stroke-border')
      .attr('stroke-dasharray', '2 4')

    svg
      .select('.axis')
      .attr('transform', `translate(0,${companies.length * ROW + 16})`)
      .call(d3.axisBottom(x).ticks(d3.timeYear.every(1)).tickFormat(d3.timeFormat('%Y')).tickSize(0))
      .call((g) => g.select('.domain').remove())
      .selectAll('text')
      .attr('class', 'fill-muted-foreground font-mono text-[10px]')

    svg
      .select('.labels')
      .selectAll('text')
      .data(companies)
      .join('text')
      .each(function (c) {
        // Labels near the right edge hang left from the end of the company's span.
        const span = roles.filter((r) => r.company === c)
        const start = x(d3.min(span, (r) => r.from))
        const nearEnd = start > x.range()[1] * 0.8
        d3.select(this)
          .attr('x', nearEnd ? x(d3.max(span, (r) => r.to)) : start)
          .attr('text-anchor', nearEnd ? 'end' : 'start')
      })
      .attr('y', (c) => y(c) + 16)
      .text((c) => c)

    svg
      .select('.bars')
      .selectAll('rect')
      .data(roles, (d) => d.id)
      .join((enter) => enter.append('rect').attr('width', 0))
      .attr('x', (d) => x(d.from))
      .attr('y', barY)
      .attr('height', BAR)
      .attr('rx', BAR / 2)
      .on('pointerenter', (_, d) => onActive(d.id))
      .on('pointerleave', () => onActive(null))
      .transition()
      .duration(900)
      .delay((_, i) => (roles.length - i) * 110)
      .ease(d3.easeCubicOut)
      .attr('width', (d) => Math.max(BAR, x(d.to) - x(d.from) - 3))

    svg
      .select('.now')
      .selectAll('circle')
      .data(roles.filter((d) => d.current))
      .join('circle')
      .attr('cx', (d) => x(d.to) - 2)
      .attr('cy', (d) => barY(d) + BAR / 2)
      .attr('r', BAR / 2)
      .attr('class', 'fill-brand animate-ping [transform-box:fill-box] origin-center')
  }, [width, onActive])

  useEffect(() => {
    const svg = d3.select(ref.current).select('svg')
    svg.selectAll('.bars rect').attr('class', (d) => barClass(d, active))
    svg.selectAll('.labels text').attr('class', (c) => labelClass(c, active))
  }, [active, width])

  return (
    <div ref={ref} className="w-full">
      <svg width={width} height={height} className="block overflow-visible" role="img" aria-label="Career timeline">
        <g className="grid" />
        <g className="labels" />
        <g className="bars" />
        <g className="now pointer-events-none" />
        <g className="axis" />
      </svg>
    </div>
  )
}
