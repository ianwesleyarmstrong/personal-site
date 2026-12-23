import * as d3 from 'd3'
import { useEffect, useRef } from 'react'

const GAP = 22
const REACH = 120

// A grid of dots held in place by d3-force springs; the pointer pushes them away.
export function DotField() {
  const ref = useRef(null)

  useEffect(() => {
    const canvas = ref.current
    const host = canvas.parentElement
    const ctx = canvas.getContext('2d')
    const calm = matchMedia('(prefers-reduced-motion: reduce)').matches
    const pointer = { x: -1e4, y: -1e4 }
    let nodes = []
    let sim
    let first = true

    function repel(alpha) {
      for (const n of nodes) {
        const dx = n.x - pointer.x
        const dy = n.y - pointer.y
        const d = Math.hypot(dx, dy)
        if (d > 0 && d < REACH) {
          const k = (1 - d / REACH) ** 2 * alpha * 12
          n.vx += (dx / d) * k
          n.vy += (dy / d) * k
        }
      }
    }

    function draw() {
      const style = getComputedStyle(canvas)
      const ink = style.color
      const brand = style.getPropertyValue('--brand')
      ctx.clearRect(0, 0, canvas.width, canvas.height)
      for (const n of nodes) {
        const t = Math.min(Math.hypot(n.x - n.hx, n.y - n.hy) / 18, 1)
        ctx.globalAlpha = 0.2 + 0.8 * t
        ctx.fillStyle = t > 0.1 ? brand : ink
        ctx.beginPath()
        ctx.arc(n.x, n.y, 1.1 + 1.8 * t, 0, Math.PI * 2)
        ctx.fill()
      }
    }

    function setup() {
      const { width, height } = host.getBoundingClientRect()
      const dpr = window.devicePixelRatio || 1
      canvas.width = width * dpr
      canvas.height = height * dpr
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0)

      // First load: dots burst out from the centre and settle into the grid.
      const burst = first && !calm
      first = false
      nodes = []
      for (let x = GAP / 2; x < width; x += GAP) {
        for (let y = GAP / 2; y < height; y += GAP) {
          nodes.push({
            hx: x,
            hy: y,
            x: burst ? width / 2 + (Math.random() - 0.5) * 30 : x,
            y: burst ? height / 2 + (Math.random() - 0.5) * 30 : y,
          })
        }
      }

      sim?.stop()
      sim = d3
        .forceSimulation(nodes)
        .velocityDecay(0.22)
        .alphaDecay(0.015)
        .force('x', d3.forceX((d) => d.hx).strength(0.05))
        .force('y', d3.forceY((d) => d.hy).strength(0.05))
        .force('repel', repel)
        .on('tick', draw)
      if (!burst) sim.alpha(0.01)
    }

    function move(event) {
      const box = host.getBoundingClientRect()
      pointer.x = event.clientX - box.left
      pointer.y = event.clientY - box.top
      sim.alpha(Math.max(sim.alpha(), 0.3)).restart()
    }
    function leave() {
      pointer.x = pointer.y = -1e4
    }

    const resize = new ResizeObserver(setup)
    resize.observe(host)
    // Redraw when the theme class flips while the simulation is idle.
    const theme = new MutationObserver(draw)
    theme.observe(document.documentElement, { attributes: true, attributeFilter: ['class'] })
    if (!calm) {
      host.addEventListener('pointermove', move)
      host.addEventListener('pointerleave', leave)
    }
    return () => {
      resize.disconnect()
      theme.disconnect()
      sim?.stop()
      host.removeEventListener('pointermove', move)
      host.removeEventListener('pointerleave', leave)
    }
  }, [])

  return (
    <canvas
      ref={ref}
      aria-hidden
      className="pointer-events-none absolute inset-0 size-full text-foreground [mask-image:radial-gradient(ellipse_at_center,black_35%,transparent_75%)]"
    />
  )
}
