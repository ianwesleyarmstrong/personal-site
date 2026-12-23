import * as d3 from 'd3'
// d3 is marked side-effect free, so the build drops the patch that adds
// selection.transition/.interrupt. Import it directly to keep it.
import 'd3-transition'
import { useEffect, useRef, useState } from 'react'
import { blockFill, companies, roles } from '@/lib/career'
import { reducedMotion, useFx } from '@/lib/fx'
import { createAgent } from '@/lib/policy'
import { addSpan, currentGroup } from '@/lib/trace'

const ROW = 32
const GAP = 8
const TOP = 22 // room for the NOW needle's label
const AXIS = 30
// Most recent company on the top row.
const rows = [...companies].reverse()
const monthLabel = (d) => d3.timeFormat('%b %Y')(d).toUpperCase()
// Role starts and ends: the scrub needle holds on these.
const boundaries = [...new Set(roles.flatMap((r) => [+d3.timeMonth.floor(r.from), +d3.timeMonth.floor(r.to)]))].map(
  (t) => new Date(t),
)

// Career as blocks on a tuning scale: one row per company, one block per role, width = time in the role.
// The interactive mode (see lib/fx) adds behaviour on top: scrub, policy or drift.
export function Timeline({ active, onActive, onScrub }) {
  const { fx } = useFx()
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

    // The needle, and the clip that hides blocks to its right. `date` null means NOW.
    function placeNeedle(date) {
      const px = date ? x(date) : width
      const now = svg.select('.now')
      now.select('line').attr('x1', px - 0.5).attr('x2', px - 0.5)
      now.select('rect').attr('x', px - 12)
      const left = px < 70
      now
        .select('text')
        .attr('x', left ? px + 6 : px - 6)
        .attr('text-anchor', left ? 'start' : 'end')
        .text(date ? monthLabel(date) : 'NOW')
      svg.select('#tl-clip rect').attr('width', Math.max(0, px + 2))
      svg.select('.ghost').style('opacity', date ? 1 : 0)
      now.attr('aria-valuetext', date ? monthLabel(date) : 'Now')
    }
    geo.current = { x, y, bh, blockX, blockWidth, placeNeedle }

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

    // Outlines of every block, shown while the needle is in the past.
    svg
      .select('.ghost')
      .selectAll('rect')
      .data(roles, (d) => d.id)
      .join('rect')
      .attr('x', (d) => blockX(d) + 0.5)
      .attr('y', (d) => y(d.company) + 0.5)
      .attr('width', (d) => blockWidth(d) - 1)
      .attr('height', bh - 1)
      .attr('class', 'fill-none stroke-foreground/25')
    svg.select('#tl-clip rect').attr('x', -2).attr('y', -2).attr('height', base + 4)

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

    // NOW needle. The wide transparent rect is its grab area in Scrub mode.
    const now = svg.select('.now')
    now
      .selectAll('rect')
      .data([0])
      .join('rect')
      .attr('y', -TOP)
      .attr('width', 24)
      .attr('height', TOP + base + 12)
      .attr('class', 'fill-transparent')
    now
      .selectAll('line')
      .data([0])
      .join('line')
      .attr('y1', -TOP + 4)
      .attr('y2', base + 9)
      .style('stroke', 'var(--signal)')
    now
      .selectAll('text')
      .data([0])
      .join('text')
      .attr('y', -TOP + 12)
      .attr('class', 'fill-foreground font-mono text-[10px] tracking-[0.14em]')
    placeNeedle(null)

    addSpan(currentGroup(), 'timeline draw', t0, performance.now())
  }, [width, base, onActive])

  useEffect(() => {
    d3.select(ref.current)
      .selectAll('.blocks g')
      .style('opacity', (d) => (active && d.id !== active ? 0.3 : 1))
  }, [active, width])

  // Scrub: drag anywhere on the chart to move the needle back in time. It holds on
  // month ticks and role boundaries, and springs back to NOW on release.
  useEffect(() => {
    if (fx !== 'scrub' || !width || !geo.current) return
    const { x, placeNeedle } = geo.current
    const svg = d3.select(ref.current).select('svg')
    const now = svg.select('.now')
    const [lo, hi] = x.domain()
    const last = d3.timeMonth.floor(hi)
    let date = null

    const clamp = (d) => (d >= last ? null : d < lo ? lo : d)
    const snap = (px) => {
      const near = boundaries.find((b) => Math.abs(x(b) - px) < 8)
      return clamp(near ?? d3.timeMonth.round(x.invert(Math.max(0, Math.min(width, px)))))
    }
    const set = (d) => {
      date = d
      placeNeedle(d)
      onScrub(d)
    }
    const release = () => {
      if (!date) return
      if (reducedMotion()) return set(null)
      const from = +date
      const to = +hi
      svg
        .transition('needle')
        .duration(520)
        .ease(d3.easeBackOut.overshoot(1.2))
        .tween('needle', () => (t) => {
          const v = from + (to - from) * t
          set(t >= 1 || v >= +last ? null : new Date(v))
        })
    }

    svg.style('touch-action', 'pan-y').style('cursor', 'ew-resize')
    svg.call(
      d3
        .drag()
        .container(svg.select('g').node())
        .on('start drag', (event) => {
          svg.interrupt('needle')
          set(snap(event.x))
        })
        .on('end', release),
    )

    // Keyboard: the needle is a slider.
    now
      .attr('tabindex', 0)
      .attr('role', 'slider')
      .attr('aria-label', 'Point in time')
      .on('keydown', (event) => {
        if (event.key === 'Escape' || event.key === 'End') return set(null)
        const step = { ArrowLeft: -1, ArrowRight: 1 }[event.key]
        if (!step) return
        event.preventDefault()
        svg.interrupt('needle')
        set(clamp(d3.timeMonth.offset(date ?? last, step)))
      })
      .on('blur', release)

    return () => {
      svg.interrupt('needle').on('.drag', null).style('touch-action', null).style('cursor', null)
      now.attr('tabindex', null).attr('role', null).attr('aria-label', null).on('keydown', null).on('blur', null)
      placeNeedle(null)
      onScrub(null)
    }
  }, [fx, width, onScrub])

  // Policy: an agent learns, by Q-learning, a path from the first job to NOW across the
  // career grid. Cells inside a block are cheap; empty cells are costly. Click a block to
  // remove it from the environment, and the agent learns again.
  useEffect(() => {
    if (fx !== 'policy' || !width || !geo.current) return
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
    const label = layer
      .append('text')
      .attr('x', 0)
      .attr('y', -TOP + 12)
      .attr('class', 'fill-muted-foreground font-mono text-[10px] tracking-[0.14em]')
    const trails = layer.append('g')
    const best = layer.append('path').attr('class', 'fill-none').style('stroke', 'var(--foreground)')
    const agent = layer.append('rect').attr('width', 8).attr('height', 8).style('fill', 'var(--foreground)')
    const moveAgent = ([r, c]) => agent.attr('x', cx(c) - 4).attr('y', cy(r) - 4)

    function train() {
      clearInterval(timer)
      trails.selectAll('*').remove()
      best.attr('d', null)
      agent.interrupt()
      const open = Array.from(rows, () => new Uint8Array(cols))
      for (const role of roles) {
        if (removed.has(role.id)) continue
        const r = rows.indexOf(role.company)
        for (let c = monthIndex(role.from); c <= Math.min(cols - 1, monthIndex(role.to)); c++) open[r][c] = 1
      }
      const env = createAgent({ rows: rows.length, cols, open: (r, c) => open[r][c] === 1 })
      const EPISODES = 360
      const epsilon = (ep) => Math.max(0.02, 0.4 * (1 - ep / 260))
      let ep = 0
      let paths = []

      const finish = () => {
        clearInterval(timer)
        const g = env.greedy()
        trails.selectAll('*').remove()
        best.attr('d', line(g.path)).attr('stroke-width', 1.5)
        label.text(`EP ${ep} · CONVERGED · RETURN ${g.ret.toFixed(2)}`)
        if (reducedMotion()) return moveAgent(g.path.at(-1))
        moveAgent(g.path[0])
        agent
          .transition()
          .duration(g.path.length * 30)
          .ease(d3.easeLinear)
          .tween('walk', () => (t) => moveAgent(g.path[Math.min(g.path.length - 1, Math.floor(t * g.path.length))]))
      }

      if (reducedMotion()) {
        while (ep < EPISODES) env.episode(epsilon(ep++))
        return finish()
      }
      timer = setInterval(() => {
        let latest
        for (let k = 0; k < 4; k++) latest = env.episode(epsilon(ep++))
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
        label.text(`EP ${ep} · ε ${epsilon(ep).toFixed(2)} · RETURN ${latest.ret.toFixed(2)}`)
        if (ep >= EPISODES) finish()
      }, 90)
    }

    const blocks = svg.selectAll('.blocks g')
    blocks.on('click.policy', (_, d) => {
      if (removed.has(d.id)) removed.delete(d.id)
      else removed.add(d.id)
      blocks.select('rect').style('fill-opacity', (b) => (removed.has(b.id) ? 0.15 : null))
      train()
    })
    train()

    return () => {
      clearInterval(timer)
      agent.interrupt()
      layer.selectAll('*').remove()
      blocks.on('click.policy', null).select('rect').style('fill-opacity', null)
    }
  }, [fx, width])

  // Drift: while the page sits idle or hidden, blocks slide away from their true place.
  // On the next input the page shows a plan of what changed, then applies it.
  useEffect(() => {
    if (fx !== 'drift' || !width || !geo.current) return
    const { blockX, blockWidth, y, bh } = geo.current
    const svg = d3.select(ref.current).select('svg')
    const layer = svg.select('.overlay')
    const rects = svg.selectAll('.blocks g').select('rect')
    const drift = new Map()
    const IDLE_MS = 6000
    let lastInput = performance.now()
    let hiddenAt = null
    let phase = 'idle' // idle | plan | apply
    const timers = []

    const label = layer
      .append('text')
      .attr('x', 0)
      .attr('y', -TOP + 12)
      .attr('class', 'fill-muted-foreground font-mono text-[10px] tracking-[0.14em]')
    const outlines = layer.append('g')

    const place = (duration) => {
      const s =
        duration && !reducedMotion() ? rects.transition('drift').duration(duration).ease(d3.easeCubicInOut) : rects
      s.attr('x', (d) => blockX(d) + (drift.get(d.id)?.dx ?? 0)).attr('width', (d) =>
        Math.max(4, blockWidth(d) + (drift.get(d.id)?.dw ?? 0)),
      )
    }
    const driftOne = (duration) => {
      const free = roles.filter((r) => !drift.has(r.id))
      if (!free.length) return
      const role = free[Math.floor(Math.random() * free.length)]
      const sign = () => (Math.random() < 0.5 ? -1 : 1)
      drift.set(role.id, { dx: sign() * (6 + Math.random() * 14), dw: sign() * (6 + Math.random() * 24) })
      place(duration)
      label.text(`${drift.size} DRIFTED`)
    }

    const tick = setInterval(() => {
      if (phase !== 'idle' || document.hidden) return
      if (performance.now() - lastInput > IDLE_MS) driftOne(2400)
    }, 2500)

    function reconcile() {
      if (phase !== 'idle' || !drift.size) return
      phase = 'plan'
      const n = drift.size
      outlines
        .selectAll('rect')
        .data(roles.filter((r) => drift.has(r.id)))
        .join('rect')
        .attr('x', (d) => blockX(d) + 0.5)
        .attr('y', (d) => y(d.company) + 0.5)
        .attr('width', (d) => blockWidth(d) - 1)
        .attr('height', bh - 1)
        .attr('stroke-dasharray', '3 2')
        .attr('class', 'fill-none')
        .style('stroke', 'var(--signal)')
      label.text(`PLAN · ${n} TO CHANGE`)
      timers.push(
        setTimeout(() => {
          phase = 'apply'
          label.text(`APPLYING · ${n}`)
          drift.clear()
          place(700)
          timers.push(
            setTimeout(() => {
              outlines.selectAll('*').remove()
              label.text('0 DRIFT')
              phase = 'idle'
              lastInput = performance.now()
              timers.push(setTimeout(() => phase === 'idle' && !drift.size && label.text(''), 1800))
            }, 750),
          )
        }, 1400),
      )
    }

    const onInput = () => {
      lastInput = performance.now()
      reconcile()
    }
    const onVisibility = () => {
      if (document.hidden) {
        hiddenAt = performance.now()
        return
      }
      const away = hiddenAt ? performance.now() - hiddenAt : 0
      hiddenAt = null
      for (let i = 0; i < Math.min(roles.length, Math.ceil(away / 2000)); i++) driftOne(0)
    }
    const events = ['pointerdown', 'keydown', 'wheel', 'touchstart']
    for (const e of events) addEventListener(e, onInput, { passive: true })
    document.addEventListener('visibilitychange', onVisibility)

    return () => {
      clearInterval(tick)
      for (const t of timers) clearTimeout(t)
      for (const e of events) removeEventListener(e, onInput)
      document.removeEventListener('visibilitychange', onVisibility)
      drift.clear()
      rects.interrupt('drift')
      place(0)
      layer.selectAll('*').remove()
    }
  }, [fx, width])

  return (
    <div ref={ref} className="w-full">
      <svg width={width} height={height} className="block overflow-visible" role="img" aria-label="Career timeline">
        <defs>
          <clipPath id="tl-clip">
            <rect />
          </clipPath>
        </defs>
        <g transform={`translate(0,${TOP})`}>
          <g className="grid" />
          <g className="ghost transition-opacity duration-200" style={{ opacity: 0 }} />
          <g className="blocks" clipPath="url(#tl-clip)" />
          <g className="axis" />
          <g className="overlay pointer-events-none" />
          <g className="now" />
        </g>
      </svg>
    </div>
  )
}
