import * as d3 from 'd3'
import { useEffect, useRef } from 'react'
import { TILE as S, TILE_RADIUS, shapes } from '@/lib/shapes'

const COLS = 10
const GAP = 5

// One motif per row: ties, bandanas, blazer buttons. Grounds step through each row's colors in a fixed rhythm.
const ROWS = [
  { shape: 'repp', grounds: ['var(--tile-strong)', 'var(--burgundy)', 'var(--tile)', 'var(--forest)'] },
  { shape: 'medallion', grounds: ['var(--tile)', 'var(--tile-strong)', 'var(--tile)', 'var(--burgundy)'] },
  { shape: 'button', grounds: ['var(--tile-strong)', 'var(--tile)', 'var(--tile-strong)', 'var(--forest)'] },
]

const markOn = (row, ground) =>
  ground === 'var(--tile)' ? 'var(--tile-mark)' : row.shape === 'button' ? 'var(--brass)' : 'var(--on-tile)'

const scaled = (k) => `translate(${S / 2},${S / 2}) scale(${k}) translate(${-S / 2},${-S / 2})`

// A fixed 10×3 panel that scales as one picture, so nothing reflows on resize.
export function KeyGrid() {
  const ref = useRef(null)

  useEffect(() => {
    const svg = d3.select(ref.current)
    const calm = matchMedia('(prefers-reduced-motion: reduce)').matches
    const keys = ROWS.flatMap((row, r) => d3.range(COLS).map((c) => ({ row, r, c, step: (c + r) % row.grounds.length })))
    const ground = (d) => d.row.grounds[d.step]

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

    // Pressing a square steps it to the next ground in its row.
    function press(node, d) {
      d.step = (d.step + 1) % d.row.grounds.length
      const inner = d3.select(node).select('g')
      inner
        .transition()
        .duration(140)
        .ease(d3.easeCubicIn)
        .attr('transform', scaled(0.9))
        .on('end', () => {
          inner.select('rect').style('fill', ground(d))
          inner.select('path').style('fill', markOn(d.row, ground(d)))
        })
        .transition()
        .duration(380)
        .ease(d3.easeBackOut)
        .attr('transform', scaled(1))
    }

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
      .style('fill', ground)
    inner
      .append('path')
      .attr('fill-rule', 'evenodd')
      .attr('d', (d) => shapes[d.row.shape])
      .attr('clip-path', 'url(#key-clip)')
      .style('fill', (d) => markOn(d.row, ground(d)))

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
          const i = Math.floor(Math.random() * keys.length)
          press(g.nodes()[i], keys[i])
        }, 2500)

    return () => {
      tick?.stop()
      svg.selectAll('*').interrupt().remove()
    }
  }, [])

  return (
    <svg
      ref={ref}
      viewBox={`0 0 ${COLS * S} ${ROWS.length * S}`}
      aria-hidden
      className="-mx-[0.4%] block h-auto w-[100.8%]"
    />
  )
}
