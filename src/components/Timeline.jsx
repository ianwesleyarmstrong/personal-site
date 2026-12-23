import * as d3 from 'd3'
// d3 is marked side-effect free, so the build drops the patch that adds
// selection.transition/.interrupt. Import it directly to keep it.
import 'd3-transition'
import { useEffect, useRef, useState } from 'react'
import { blockFill, companies, roles } from '@/lib/career'
import { reducedMotion } from '@/lib/motion'
import { createAgent } from '@/lib/policy'
import { addSpan, currentTrace, endSpan, startTrace } from '@/lib/trace'

const ROW = 32
const GAP = 8
const TOP = 32 // room for the labels above the chart
const AXIS = 32
const EPISODES = 360
const BATCH = 40 // episodes per trace span
// Most recent company on the top row.
const rows = [...companies].reverse()

// Career as blocks on a tuning scale: one row per company, one block per role, width = time in the role.
// On top, an agent learns by Q-learning a path from the first job to NOW. Cells inside a block are
// cheap, empty cells are costly. Click a block to take it out of the environment; the agent learns again.
export function Timeline({ active, onActive }) {
  const ref = useRef(null)
  const [width, setWidth] = useState(0)
  const drawn = useRef(false)
  const geo = useRef(null)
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
    const t0 = performance.now()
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
    geo.current = { x, y, bh }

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

    svg
      .select('.guides')
      .selectAll('line')
      .data(rows)
      .join('line')
      .attr('x2', width)
      .attr('y1', (d) => y(d) + bh / 2)
      .attr('y2', (d) => y(d) + bh / 2)
      .attr('stroke-dasharray', '4 4')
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
    const intro = !drawn.current && !reducedMotion()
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
      .attr('class', 'stroke-muted-foreground')
    axis
      .selectAll('line')
      .data(months)
      .join('line')
      .attr('x1', (d) => Math.round(x(d)) + 0.5)
      .attr('x2', (d) => Math.round(x(d)) + 0.5)
      .attr('y1', base)
      .attr('y2', (d) => base + (d.getMonth() === 0 ? 8 : 4))
      .attr('class', (d) => (d.getMonth() === 0 ? 'stroke-muted-foreground' : 'stroke-border'))
    axis
      .selectAll('text')
      .data(years)
      .join('text')
      .attr('x', (d) => Math.min(x(d) + 4, width - 32))
      .attr('y', base + 24)
      .attr('class', 'fill-muted-foreground label')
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
      .attr('y2', base + 8)
      .style('stroke', 'var(--signal)')
    now
      .selectAll('text')
      .data([0])
      .join('text')
      .attr('x', width - 8)
      .attr('y', -TOP + 12)
      .attr('text-anchor', 'end')
      .attr('class', 'fill-signal label')
      .text('NOW')

    addSpan(currentTrace(), { name: 'timeline.draw', service: 'timeline', start: t0, end: performance.now() })
  }, [width, base, onActive])

  useEffect(() => {
    d3.select(ref.current)
      .selectAll('.blocks g')
      .style('opacity', (d) => (active && d.id !== active ? 0.3 : 1))
  }, [active, width])

  // The agent. Each training run is a trace: one span per batch of episodes, then the rollout.
  useEffect(() => {
    if (!width || !geo.current) return
    const { x, y, bh } = geo.current
    const svg = d3.select(ref.current).select('svg')
    const layer = svg.select('.overlay')
    const [lo, hi] = x.domain()
    const first = d3.timeMonth.floor(lo)
    const months = d3.timeMonth.range(first, hi)
    const cols = months.length
    const monthIndex = (d) => d3.timeMonth.count(first, d)
    const removed = new Set()
    const cx = (c) => Math.min(x(months[c]) + (x(d3.timeMonth.offset(months[c], 1)) - x(months[c])) / 2, width - 4)
    const cy = (r) => y(rows[r]) + bh / 2
    const line = d3
      .line()
      .x(([, c]) => cx(c))
      .y(([r]) => cy(r))
      .curve(d3.curveStepAfter)

    let timer = null
    let startDelay = null
    const label = layer
      .append('text')
      .attr('x', 0)
      .attr('y', -TOP + 12)
      .attr('class', 'fill-muted-foreground font-mono text-detail')
    const trails = layer.append('g')
    const best = layer.append('path').attr('class', 'fill-none').style('stroke', 'var(--foreground)')
    const agent = layer.append('rect').attr('class', 'stroke-background').attr('width', 8).attr('height', 8).style('fill', 'var(--foreground)')
    const moveAgent = ([r, c]) => agent.attr('x', cx(c) - 4).attr('y', cy(r) - 4)

    function train(traceName, change) {
      clearInterval(timer)
      trails.selectAll('*').remove()
      best.attr('d', null)
      agent.interrupt()
      const trace = startTrace(traceName, 'policy')
      if (change) addSpan(trace, { name: change, service: 'policy' })

      const envSpan = addSpan(trace, { name: 'env.build', service: 'policy' })
      const open = Array.from(rows, () => new Uint8Array(cols))
      for (const role of roles) {
        if (removed.has(role.id)) continue
        const r = rows.indexOf(role.company)
        for (let c = monthIndex(role.from); c <= Math.min(cols - 1, monthIndex(role.to)); c++) open[r][c] = 1
      }
      const env = createAgent({ rows: rows.length, cols, open: (r, c) => open[r][c] === 1 })
      endSpan(trace, envSpan)

      const epsilon = (ep) => Math.max(0.02, 0.4 * (1 - ep / 260))
      const trainSpan = addSpan(trace, { name: 'train', service: 'policy' })
      let batch = null
      let ep = 0
      let paths = []
      let sum = 0

      const runEpisode = () => {
        if (ep % BATCH === 0) batch = addSpan(trace, { name: `episodes ${ep + 1}–${ep + BATCH}`, parent: trainSpan })
        const result = env.episode(epsilon(ep++))
        sum += result.ret
        if (ep % BATCH === 0) {
          endSpan(trace, batch, performance.now(), `${batch.name} · return ${(sum / BATCH).toFixed(2)}`)
          sum = 0
        }
        return result
      }

      const finish = () => {
        clearInterval(timer)
        endSpan(trace, trainSpan)
        const rollout = addSpan(trace, { name: 'rollout.greedy', service: 'policy' })
        const g = env.greedy()
        endSpan(trace, rollout, performance.now(), `rollout.greedy · return ${g.ret.toFixed(2)}`)
        trails.selectAll('*').remove()
        best.attr('d', line(g.path)).attr('stroke-width', 1.5)
        label.text(`EP ${ep} · RETURN ${g.ret.toFixed(2)}`)
        if (reducedMotion()) return moveAgent(g.path.at(-1))
        moveAgent(g.path[0])
        const duration = g.path.length * 30
        addSpan(trace, { name: 'agent.walk', service: 'timeline', end: performance.now() + duration })
        agent
          .transition()
          .duration(duration)
          .ease(d3.easeLinear)
          .tween('walk', () => (t) => moveAgent(g.path[Math.min(g.path.length - 1, Math.floor(t * g.path.length))]))
      }

      if (reducedMotion()) {
        while (ep < EPISODES) runEpisode()
        return finish()
      }
      timer = setInterval(() => {
        let latest
        for (let k = 0; k < 4; k++) latest = runEpisode()
        paths = [...paths.slice(-9), latest.path]
        trails
          .selectAll('path')
          .data(paths)
          .join('path')
          .attr('d', line)
          .attr('class', 'fill-none')
          .style('stroke', 'var(--foreground)')
          .style('opacity', (_, i) => 0.06 + (i / paths.length) * 0.3)
        moveAgent(latest.path.at(-1))
        const separator = width < 280 ? '·' : ' · '
        label.text([`EP ${ep}`, `ε ${epsilon(ep).toFixed(2)}`, `RETURN ${latest.ret.toFixed(2)}`].join(separator))
        if (ep >= EPISODES) finish()
      }, 90)
    }

    const blocks = svg.selectAll('.blocks g')
    blocks.on('click.policy', (_, d) => {
      const verb = removed.has(d.id) ? 'restore' : 'remove'
      if (verb === 'restore') removed.delete(d.id)
      else removed.add(d.id)
      blocks.select('rect').style('fill-opacity', (b) => (removed.has(b.id) ? 0.15 : null))
      train('policy.retrain', `env.${verb} ${d.company}`)
    })
    // Let the blocks grow in before the agent starts.
    startDelay = setTimeout(() => train('policy.train'), reducedMotion() ? 0 : 900)

    return () => {
      clearTimeout(startDelay)
      clearInterval(timer)
      agent.interrupt()
      layer.selectAll('*').remove()
      blocks.on('click.policy', null).select('rect').style('fill-opacity', null)
    }
  }, [width])

  return (
    <div ref={ref} className="w-full">
      <svg width={width} height={height} className="block overflow-visible" role="img" aria-label="Career timeline">
        <g transform={`translate(0,${TOP})`}>
          <g className="grid" />
          <g className="guides" />
          <g className="blocks" />
          <g className="axis" />
          <g className="overlay pointer-events-none" />
          <g className="now" />
        </g>
      </svg>
    </div>
  )
}
