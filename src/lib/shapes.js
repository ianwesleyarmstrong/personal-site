// Square patterns from repp ties and bandanas, drawn on a 100-unit tile.
// Marks may run past the tile edge; callers clip them to the square.
const circle = (cx, cy, r) => `M${cx - r},${cy}a${r},${r} 0 1 0 ${r * 2},0a${r},${r} 0 1 0 ${-r * 2},0Z`

// A bar of length l and width w, centred on (cx, cy), along the "/" diagonal like a repp stripe.
const stripe = (cx, cy, l, w) => {
  const a = -Math.PI / 4
  const [c, s] = [Math.cos(a), Math.sin(a)]
  const pts = [[-l / 2, -w / 2], [l / 2, -w / 2], [l / 2, w / 2], [-l / 2, w / 2]]
  return 'M' + pts.map(([x, y]) => `${cx + x * c - y * s},${cy + x * s + y * c}`).join('L') + 'Z'
}

const ring = (n, r, dot, phase = 0) =>
  Array.from({ length: n }, (_, i) => {
    const a = phase + (i * 2 * Math.PI) / n
    return circle(50 + r * Math.cos(a), 50 + r * Math.sin(a), dot)
  }).join('')

const unit = {
  blank: '',
  repp: stripe(50, 50, 160, 9) + stripe(28, 28, 160, 9) + stripe(72, 72, 160, 9),
  reppWide: stripe(42, 42, 160, 18) + stripe(64, 64, 160, 5),
  reppPair: stripe(36, 36, 160, 5) + stripe(46, 46, 160, 5) + stripe(76, 76, 160, 12),
  paisley:
    'M60,16C42,30 24,44 26,64C28,82 52,88 65,77C78,66 73,47 60,45C51,44 49,34 60,16Z' +
    circle(49, 65, 9) +
    circle(49, 65, 3.5),
  medallion: circle(50, 50, 9) + ring(8, 22, 5.5) + ring(16, 36, 2.4, Math.PI / 16),
  bandana: ring(20, 38, 2.6) + circle(50, 50, 4) + ring(4, 10, 4, Math.PI / 4),
  fan: circle(0, 0, 46) + circle(0, 0, 36) + circle(0, 0, 26) + circle(0, 0, 16),
  // Blazer button: a disc with a rim and four thread holes.
  button: circle(50, 50, 24) + circle(50, 50, 19) + circle(50, 50, 16.5) + circle(44, 44, 3) + circle(56, 44, 3) + circle(44, 56, 3) + circle(56, 56, 3),
}

// Paths are in TILE units; scale them with an SVG transform, never by rewriting numbers (arc flags must stay 0/1).
export const TILE = 100
export const TILE_RADIUS = 10
export const shapes = unit
