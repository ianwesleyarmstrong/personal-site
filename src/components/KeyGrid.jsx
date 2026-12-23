import * as d3 from 'd3'
import { useEffect, useRef } from 'react'
import { TILE as S, TILE_RADIUS, motifs } from '@/lib/shapes'

const COLS = 10
const GAP = 5

// One kind of motif per row: ties, bandanas, jacket snaps. Grounds step through each row's colours in a fixed rhythm.
const ROWS = [
  { motifs: ['repp'], grounds: ['var(--navy)', 'var(--suede)', 'var(--tile)', 'var(--moss)', 'var(--denim)'] },
  { motifs: ['bloom', 'sprig', 'border'], grounds: ['var(--navy)', 'var(--navy)', 'var(--chocolate)'] },
  { motifs: ['snap'], grounds: ['var(--suede)', 'var(--chocolate)', 'var(--navy)', 'var(--moss)'] },
]

// 'mark' layers: tile-mark on the plain tile, brass for snaps, ecru everywhere else.
const markFor = (motif, ground) => (ground === 'var(--tile)' ? 'var(--tile-mark)' : motif === 'snap' ? 'var(--brass)' : 'var(--ecru)')

const scaled = (k) => `translate(${S / 2},${S / 2}) scale(${k}) translate(${-S / 2},${-S / 2})`

// A fixed 10×3 panel that scales as one picture, so nothing reflows on resize.
export function KeyGrid() {
  const ref = useRef(null)

  useEffect(() => {
    const svg = d3.select(ref.current)
    const calm = matchMedia('(prefers-reduced-motion: reduce)').matches
    const keys = ROWS.flatMap((row, r) =>
      d3.range(COLS).map((c) => ({ row, r, c, motif: row.motifs[c % row.motifs.length], step: (c + r) % row.grounds.length })),
    )
    const ground = (d) => d.row.grounds[d.step]
    const layerFill = (d, layer) => (layer.fill === 'mark' ? markFor(d.motif, ground(d)) : layer.fill)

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

    function paint(inner, d) {
      inner.select('rect').style('fill', ground(d))
      inner.selectAll('path').style('fill', (layer) => layerFill(d, layer))
    }

    // Pressing a square steps it to the next ground in its row.
    function press(node, d) {
      d.step = (d.step + 1) % d.row.grounds.length
      const inner = d3.select(node).select('g')
      inner
        .transition()
        .duration(140)
        .ease(d3.easeCubicIn)
        .attr('transform', scaled(0.9))
        .on('end', () => paint(inner, d))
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
    inner
      .append('g')
      .attr('clip-path', 'url(#key-clip)')
      .selectAll('path')
      .data((d) => motifs[d.motif])
      .join('path')
      .attr('fill-rule', 'evenodd')
      .attr('d', (layer) => layer.d)
    inner.each(function (d) {
      paint(d3.select(this), d)
    })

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
