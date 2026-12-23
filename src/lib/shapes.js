// Braun-style motifs as SVG path strings inside an s×s tile.
const circle = (cx, cy, r) => `M${cx - r},${cy}a${r},${r} 0 1 0 ${r * 2},0a${r},${r} 0 1 0 ${-r * 2},0Z`

export const shapes = {
  blank: () => '',
  key: (s) => circle(s / 2, s / 2, s * 0.3),
  ring: (s) => circle(s / 2, s / 2, s * 0.3) + circle(s / 2, s / 2, s * 0.21),
  dial: (s) => circle(s / 2, s / 2, s * 0.3) + circle(s / 2, s / 2, s * 0.21) + circle(s / 2, s * 0.37, s * 0.045),
  half: (s) => `M${s * 0.2},${s * 0.55}a${s * 0.3},${s * 0.3} 0 0 1 ${s * 0.6},0Z`,
  slot: (s) => {
    const w = s * 0.5, h = s * 0.1, x = (s - w) / 2, y = (s - h) / 2, r = h / 2
    return `M${x + r},${y}h${w - h}a${r},${r} 0 0 1 0,${h}h${h - w}a${r},${r} 0 0 1 0,${-h}Z`
  },
  grille: (s) => {
    let d = ''
    for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) d += circle(s * (0.26 + i * 0.16), s * (0.26 + j * 0.16), s * 0.035)
    return d
  },
}
