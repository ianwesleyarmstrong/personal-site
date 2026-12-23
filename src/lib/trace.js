// A tiny span recorder for the Trace mode. Times are performance.now() milliseconds.
// Groups hold a root span and its children; newest group last.
const groups = []
const listeners = new Set()
const MAX_GROUPS = 6

function emit() {
  for (const fn of listeners) fn()
}

export function subscribe(fn) {
  listeners.add(fn)
  return () => listeners.delete(fn)
}

export const getGroups = () => groups

export function startGroup(name, start = performance.now()) {
  const group = { id: `${name}:${start}`, name, start, end: start, spans: [] }
  groups.push(group)
  if (groups.length > MAX_GROUPS) groups.splice(1, 1) // keep the page-load group
  emit()
  return group
}

export function addSpan(group, name, start, end) {
  if (!group) return
  group.spans.push({ name, start, end })
  group.end = Math.max(group.end, end)
  emit()
}

// The span recorder for whatever is happening now: a route change, or the page load.
let current = null
export const currentGroup = () => current
const OPEN_MS = 600
// A group takes spans for a short window after it opens; later redraws are not part of it.
export function setCurrent(group) {
  current = group
  setTimeout(() => current === group && (current = null), OPEN_MS)
}

// The page-load group, from the browser's own timing entries.
export function recordLoad() {
  if (groups.some((g) => g.name === 'load')) return
  const group = startGroup('load', 0)
  const nav = performance.getEntriesByType('navigation')[0]
  if (nav) {
    addSpan(group, 'request', nav.requestStart, nav.responseStart)
    addSpan(group, 'response', nav.responseStart, nav.responseEnd)
    addSpan(group, 'dom parse', nav.responseEnd, nav.domInteractive)
    if (nav.domContentLoadedEventEnd) addSpan(group, 'dom ready', nav.domInteractive, nav.domContentLoadedEventEnd)
  }
  const fcp = performance.getEntriesByName('first-contentful-paint')[0]
  if (fcp) addSpan(group, 'first paint', 0, fcp.startTime)
  const t = performance.now()
  current = group
  const close = () => setTimeout(() => current === group && (current = null), OPEN_MS)
  if (document.fonts) {
    document.fonts.ready.then(() => {
      addSpan(group, 'fonts', t, performance.now())
      close()
    })
  } else close()
}
