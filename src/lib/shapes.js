// Square motifs from ties, bandanas and jacket hardware, drawn on a 100-unit tile.
// Each motif is a list of layers; a layer's fill is a fixed colour or 'mark' (chosen from the tile's ground).
// Paths may run past the tile edge; callers clip them to the square.
export const TILE = 100
export const TILE_RADIUS = 10

const circle = (cx, cy, r) => `M${cx - r},${cy}a${r},${r} 0 1 0 ${r * 2},0a${r},${r} 0 1 0 ${-r * 2},0Z`

const rotate = (pts, cx, cy, deg) => {
  const a = (deg * Math.PI) / 180
  const [c, s] = [Math.cos(a), Math.sin(a)]
  return pts.map(([x, y]) => [cx + x * c - y * s, cy + x * s + y * c])
}

// A bar along the "/" diagonal, like a repp stripe.
const stripe = (cx, cy, l, w) =>
  'M' + rotate([[-l / 2, -w / 2], [l / 2, -w / 2], [l / 2, w / 2], [-l / 2, w / 2]], cx, cy, -45).map((p) => p.join(',')).join('L') + 'Z'

// A pointed leaf of length l and width w.
const leaf = (cx, cy, l, w, deg) => {
  const [a, b, c1, c2] = rotate([[-l / 2, 0], [l / 2, 0], [0, -w], [0, w]], cx, cy, deg)
  return `M${a}Q${c1} ${b}Q${c2} ${a}Z`
}

// Five round petals; the centre is a separate layer so it can take another colour.
const petals = (cx, cy, r) =>
  Array.from({ length: 5 }, (_, i) => {
    const t = -Math.PI / 2 + (i * 2 * Math.PI) / 5
    return circle(cx + r * Math.cos(t), cy + r * Math.sin(t), r * 0.75)
  }).join('')

const dots = (pts, r) => pts.map(([x, y]) => circle(x, y, r)).join('')

const RED = 'var(--flower-red)'
const GOLD = 'var(--marigold)'
const SKY = 'var(--sky)'
const LEAF = 'var(--leaf)'
const ECRU = 'var(--ecru)'

export const motifs = {
  repp: [{ d: stripe(50, 50, 160, 9) + stripe(28, 28, 160, 9) + stripe(72, 72, 160, 9), fill: 'mark' }],

  // Bandana prints: small flowers, leaves and ecru dots on a dark ground.
  bloom: [
    { d: leaf(30, 30, 26, 7, 45) + leaf(70, 70, 26, 7, 45) + leaf(70, 30, 22, 6, -45) + leaf(30, 70, 22, 6, -45), fill: LEAF },
    { d: petals(50, 50, 9), fill: RED },
    { d: circle(50, 50, 4.5), fill: GOLD },
    { d: dots([[16, 50], [84, 50], [50, 16], [50, 84]], 2.6), fill: ECRU },
  ],
  sprig: [
    { d: leaf(50, 50, 70, 2.2, -45) + leaf(40, 46, 18, 5, -95) + leaf(60, 54, 18, 5, 5) + leaf(50, 32, 14, 4.5, -10), fill: LEAF },
    { d: petals(30, 70, 7.5), fill: SKY },
    { d: petals(70, 30, 7.5), fill: GOLD },
    { d: circle(30, 70, 3.5) + circle(70, 30, 3.5), fill: RED },
    { d: dots([[22, 26], [78, 74], [84, 46]], 2.4), fill: ECRU },
  ],
  border: [
    {
      d: dots(
        Array.from({ length: 8 }, (_, i) => 15 + i * 10).flatMap((v) => [[v, 15], [v, 85], [15, v], [85, v]]),
        2.2,
      ),
      fill: ECRU,
    },
    { d: leaf(50, 36, 16, 5, 90) + leaf(50, 64, 16, 5, 90) + leaf(36, 50, 16, 5, 0) + leaf(64, 50, 16, 5, 0), fill: LEAF },
    { d: petals(50, 50, 6.5), fill: RED },
    { d: circle(50, 50, 3), fill: ECRU },
  ],

  // Jacket snap: a domed disc with a rim.
  snap: [{ d: circle(50, 50, 20) + circle(50, 50, 16) + circle(50, 50, 11) + circle(45, 45, 3.5), fill: 'mark' }],
}
