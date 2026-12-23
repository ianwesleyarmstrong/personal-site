// Tabular Q-learning on a small grid. Row 0 is the top row.
// The agent starts bottom-left and must reach the goal at top-right.
// Actions: 0 right, 1 up, 2 down. No left, so every episode ends.
const MOVES = [
  [0, 1],
  [-1, 0],
  [1, 0],
]
const ON = -0.01 // step on an open cell
const OFF = -0.25 // step off the open cells, or into the edge
const GOAL = 1

export function createAgent({ rows, cols, open }) {
  const q = new Float32Array(rows * cols * 3)
  const start = [rows - 1, 0]
  const goal = [0, cols - 1]
  const maxSteps = cols * 2
  const idx = (r, c, a) => (r * cols + c) * 3 + a

  const best = (r, c) => {
    let a = 0
    for (let k = 1; k < 3; k++) if (q[idx(r, c, k)] > q[idx(r, c, a)]) a = k
    return a
  }

  function step(r, c, a) {
    const nr = r + MOVES[a][0]
    const nc = c + MOVES[a][1]
    if (nr < 0 || nr >= rows || nc >= cols) return { r, c, reward: OFF, done: false }
    if (nr === goal[0] && nc === goal[1]) return { r: nr, c: nc, reward: GOAL, done: true }
    return { r: nr, c: nc, reward: open(nr, nc) ? ON : OFF, done: false }
  }

  // One training episode with epsilon-greedy exploration. Returns the path and the return.
  function episode(epsilon, alpha = 0.5, gamma = 0.97) {
    let [r, c] = start
    const path = [[r, c]]
    let ret = 0
    for (let t = 0; t < maxSteps; t++) {
      const a = Math.random() < epsilon ? Math.floor(Math.random() * 3) : best(r, c)
      const next = step(r, c, a)
      const target = next.done ? next.reward : next.reward + gamma * q[idx(next.r, next.c, best(next.r, next.c))]
      q[idx(r, c, a)] += alpha * (target - q[idx(r, c, a)])
      ret += next.reward
      r = next.r
      c = next.c
      path.push([r, c])
      if (next.done) break
    }
    return { path, ret }
  }

  // The learned policy, followed greedily.
  function greedy() {
    let [r, c] = start
    const path = [[r, c]]
    let ret = 0
    for (let t = 0; t < maxSteps; t++) {
      const next = step(r, c, best(r, c))
      ret += next.reward
      r = next.r
      c = next.c
      path.push([r, c])
      if (next.done) break
    }
    return { path, ret }
  }

  return { episode, greedy }
}
