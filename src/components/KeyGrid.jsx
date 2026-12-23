import * as d3 from 'd3'
import { useEffect, useRef } from 'react'
import { TILE as S, TILE_RADIUS, shapes } from '@/lib/shapes'

const COLS = 10
const ROWS = 3
// The SVG scales as one picture (viewBox), so nothing reflows on resize.
const GAP = 5
const KINDS = ['blank', 'blank', 'repp', 'reppWide', 'reppPair', 'paisley', 'medallion', 'bandana', 'fan']

// Mostly plain and navy squares; burgundy and forest show up like a tie or a bandana, brass now and then.
function roll(key, rand) {
  const p = rand()
  key.fill = p < 0.1 ? 'var(--burgundy)' : p < 0.15 ? 'var(--forest)' : p < 0.42 ? 'var(--tile-strong)' : 'var(--tile)'
  const q = rand()
  key.mark = key.fill === 'var(--tile)' ? (q < 0.1 ? 'var(--burgundy)' : 'var(--tile-mark)') : q < 0.12 ? 'var(--brass)' : 'var(--on-tile)'
  key.kind = KINDS[Math.floor(rand() * KINDS.length)]
  key.turn = (key.turn ?? 0) + 90 * (1 + Math.floor(rand() * 3))
}

const scaled = (k) => `translate(${S / 2},${S / 2}) scale(${k}) translate(${-S / 2},${-S / 2})`

// A fixed panel of keys, grilles and dials. The starting layout is seeded, so every visit and width looks the same.
export function KeyGrid() {
  const ref = useRef(null)

  useEffect(() => {
    const svg = d3.select(ref.current)
    const calm = matchMedia('(prefers-reduced-motion: reduce)').matches
    const seeded = d3.randomLcg(0.42)
    const keys = d3.range(COLS * ROWS).map((i) => ({ c: i % COLS, r: Math.floor(i / COLS) }))
    keys.forEach((k) => roll(k, seeded))

    function press(node, key) {
      roll(key, Math.random)
      const inner = d3.select(node).select('g')
      inner
        .transition()
        .duration(140)
        .ease(d3.easeCubicIn)
        .attr('transform', scaled(0.9))
        .on('end', () => {
          inner.select('rect').style('fill', key.fill)
          inner.select('path').attr('d', shapes[key.kind]).style('fill', key.mark)
        })
        .transition()
        .duration(380)
        .ease(d3.easeBackOut)
        .attr('transform', scaled(1))
      inner.select('path').transition().duration(520).attr('transform', `rotate(${key.turn} ${S / 2} ${S / 2})`)
    }

    svg
      .append('defs')
      .append('clipPath')
      .attr('id', 'key-clip')
      .append('rect')
      .attr('x', GAP)
      .attr('y', GAP)
      .attr('width', S - GAP * 2)
      .attr('height', S - GAP * 2)
      .attr('rx', TILE_RADIUS)
    const g = svg
      .selectAll('g.key')
      .data(keys)
      .join('g')
      .attr('class', 'key')
      .attr('transform', (d) => `translate(${d.c * S},${d.r * S})`)
      .on('pointerenter', function (_, d) {
        if (!calm) press(this, d)
      })
    const inner = g.append('g').attr('transform', scaled(1))
    inner
      .append('rect')
      .attr('x', GAP)
      .attr('y', GAP)
      .attr('width', S - GAP * 2)
      .attr('height', S - GAP * 2)
      .attr('rx', TILE_RADIUS)
      .style('fill', (d) => d.fill)
    inner
      .append('path')
      .attr('fill-rule', 'evenodd')
      .attr('d', (d) => shapes[d.kind])
      .attr('clip-path', 'url(#key-clip)')
      .attr('transform', (d) => `rotate(${d.turn} ${S / 2} ${S / 2})`)
      .style('fill', (d) => d.mark)

    if (!calm) {
      inner
        .attr('transform', scaled(0))
        .transition()
        .delay((d) => (d.c + d.r) * 30)
        .duration(500)
        .ease(d3.easeBackOut)
        .attr('transform', scaled(1))
    }

    const tick = calm
      ? null
      : d3.interval(() => {
          const nodes = g.nodes()
          const i = Math.floor(Math.random() * nodes.length)
          press(nodes[i], keys[i])
        }, 2000)

    return () => {
      tick?.stop()
      svg.selectAll('*').interrupt().remove()
    }
  }, [])

  return (
    <svg
      ref={ref}
      viewBox={`0 0 ${COLS * S} ${ROWS * S}`}
      aria-hidden
      className="-mx-[0.4%] block h-auto w-[100.8%]"
    />
  )
}
