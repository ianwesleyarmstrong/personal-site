import * as d3 from 'd3'
import { useEffect, useRef } from 'react'
import { shapes } from '@/lib/shapes'

const TARGET = 68
const GAP = 3
const KINDS = ['blank', 'blank', 'key', 'ring', 'dial', 'half', 'slot', 'grille', 'grille']

const pick = (list) => list[Math.floor(Math.random() * list.length)]

// Mostly stone keys with graphite marks; orange and olive appear rarely, as on a Braun panel.
function roll(key) {
  const p = Math.random()
  key.fill = p < 0.06 ? 'var(--rams-orange)' : p < 0.09 ? 'var(--rams-olive)' : p < 0.2 ? 'var(--rams-graphite)' : 'var(--rams-stone)'
  key.mark = key.fill === 'var(--rams-stone)' ? (Math.random() < 0.08 ? 'var(--rams-orange)' : 'var(--rams-graphite)') : 'var(--background)'
  key.kind = pick(KINDS)
  key.turn = (key.turn ?? 0) + 90 * (1 + Math.floor(Math.random() * 3))
}

const scaled = (s, k) => `translate(${s / 2},${s / 2}) scale(${k}) translate(${-s / 2},${-s / 2})`

// A panel of keys, grilles and dials; one key changes at a time. `clearRef` marks the area left empty.
export function KeyGrid({ clearRef }) {
  const ref = useRef(null)

  useEffect(() => {
    const svg = d3.select(ref.current)
    const host = ref.current.parentElement
    const calm = matchMedia('(prefers-reduced-motion: reduce)').matches
    let keys = []
    let s = TARGET
    let first = true

    function press(node, key) {
      roll(key)
      const inner = d3.select(node).select('g')
      inner
        .transition()
        .duration(140)
        .ease(d3.easeCubicIn)
        .attr('transform', scaled(s, 0.9))
        .on('end', () => {
          inner.select('rect').style('fill', key.fill)
          inner.select('path').attr('d', shapes[key.kind](s)).style('fill', key.mark)
        })
        .transition()
        .duration(380)
        .ease(d3.easeBackOut)
        .attr('transform', scaled(s, 1))
      inner.select('path').transition().duration(520).attr('transform', `rotate(${key.turn} ${s / 2} ${s / 2})`)
    }

    function build() {
      const hb = host.getBoundingClientRect()
      const cols = Math.max(4, Math.round(hb.width / TARGET))
      s = hb.width / cols
      const rows = Math.ceil(hb.height / s)
      const cb = clearRef.current?.getBoundingClientRect()
      const clear = cb && {
        x0: cb.left - hb.left - GAP,
        x1: cb.right - hb.left + GAP,
        y0: cb.top - hb.top - GAP,
        y1: cb.bottom - hb.top + GAP,
      }
      const blocked = (c, r) =>
        clear && c * s < clear.x1 && (c + 1) * s > clear.x0 && r * s < clear.y1 && (r + 1) * s > clear.y0

      keys = []
      for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) if (!blocked(c, r)) keys.push({ c, r })
      keys.forEach(roll)

      svg.selectAll('*').interrupt().remove()
      const g = svg
        .selectAll('g.key')
        .data(keys)
        .join('g')
        .attr('class', 'key')
        .attr('transform', (d) => `translate(${d.c * s},${d.r * s})`)
        .on('pointerenter', function (_, d) {
          if (!calm) press(this, d)
        })
      const inner = g.append('g').attr('transform', scaled(s, 1))
      inner
        .append('rect')
        .attr('x', GAP)
        .attr('y', GAP)
        .attr('width', s - GAP * 2)
        .attr('height', s - GAP * 2)
        .attr('rx', s * 0.14)
        .style('fill', (d) => d.fill)
      inner
        .append('path')
        .attr('fill-rule', 'evenodd')
        .attr('d', (d) => shapes[d.kind](s))
        .attr('transform', (d) => `rotate(${d.turn} ${s / 2} ${s / 2})`)
        .style('fill', (d) => d.mark)

      if (first && !calm) {
        inner
          .attr('transform', scaled(s, 0))
          .transition()
          .delay((d) => (d.c + d.r) * 30)
          .duration(500)
          .ease(d3.easeBackOut)
          .attr('transform', scaled(s, 1))
      }
      first = false
    }

    const resize = new ResizeObserver(build)
    resize.observe(host)
    if (clearRef.current) resize.observe(clearRef.current)
    const tick = calm
      ? null
      : d3.interval(() => {
          const nodes = svg.selectAll('g.key').nodes()
          const i = Math.floor(Math.random() * nodes.length)
          if (nodes[i]) press(nodes[i], keys[i])
        }, 1400)

    return () => {
      resize.disconnect()
      tick?.stop()
      svg.selectAll('*').interrupt()
    }
  }, [clearRef])

  return <svg ref={ref} aria-hidden className="absolute inset-0 size-full" />
}
