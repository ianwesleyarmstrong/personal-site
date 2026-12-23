// A tiny span recorder, shaped like OpenTelemetry/Jaeger: traces hold spans with a
// parent, a service and a start and end (performance.now() milliseconds).
const traces = []
const listeners = new Set()
const MAX_TRACES = 12
const OPEN_MS = 600
let seq = 0
let version = 0

function emit() {
  version++
  for (const fn of listeners) fn()
}

export function subscribe(fn) {
  listeners.add(fn)
  return () => listeners.delete(fn)
}
export const getVersion = () => version
export const getTraces = () => traces

function extend(trace, span) {
  trace.start = Math.min(trace.start, span.start)
  trace.end = Math.max(trace.end, span.end)
  trace.root.start = trace.start
  trace.root.end = trace.end
}

export function startTrace(name, service, start = performance.now()) {
  const root = { id: ++seq, parent: null, name, service, start, end: start }
  const trace = { id: root.id, name, service, start, end: start, root, spans: [root] }
  traces.push(trace)
  if (traces.length > MAX_TRACES) traces.splice(traces[0].name === 'page load' ? 1 : 0, 1)
  emit()
  return trace
}

// Add a span. `parent` is a span (default: the trace's root). Omit `end` for an open span.
export function addSpan(trace, { name, service, parent, start = performance.now(), end }) {
  if (!trace) return null
  const span = { id: ++seq, parent: (parent ?? trace.root).id, name, service: service ?? trace.service, start, end: end ?? start }
  trace.spans.push(span)
  extend(trace, span)
  emit()
  return span
}

export function endSpan(trace, span, end = performance.now(), name) {
  if (!trace || !span) return
  span.end = end
  if (name) span.name = name
  extend(trace, span)
  emit()
}

// The trace that work happening now belongs to (a route change, or the page load).
// It takes spans for a short window; later redraws are not part of it.
let current = null
export const currentTrace = () => current
export function setCurrent(trace, ms = OPEN_MS) {
  current = trace
  setTimeout(() => current === trace && (current = null), ms)
}

// The page-load trace, from the browser's own timing entries.
export function recordLoad() {
  if (traces.some((t) => t.name === 'page load')) return
  const trace = startTrace('page load', 'browser', 0)
  const nav = performance.getEntriesByType('navigation')[0]
  if (nav) {
    const net = addSpan(trace, { name: 'navigation', service: 'network', start: nav.requestStart, end: nav.responseEnd })
    addSpan(trace, { name: 'request', service: 'network', parent: net, start: nav.requestStart, end: nav.responseStart })
    addSpan(trace, { name: 'response', service: 'network', parent: net, start: nav.responseStart, end: nav.responseEnd })
    const doc = addSpan(trace, { name: 'document', start: nav.responseEnd, end: nav.domContentLoadedEventEnd || nav.domInteractive })
    addSpan(trace, { name: 'dom parse', parent: doc, start: nav.responseEnd, end: nav.domInteractive })
    if (nav.domContentLoadedEventEnd)
      addSpan(trace, { name: 'dom ready', parent: doc, start: nav.domInteractive, end: nav.domContentLoadedEventEnd })
  }
  const fcp = performance.getEntriesByName('first-contentful-paint')[0]
  if (fcp) addSpan(trace, { name: 'first paint', start: fcp.startTime, end: fcp.startTime })
  const fonts = addSpan(trace, { name: 'fonts', service: 'browser' })
  current = trace
  const close = () => setTimeout(() => current === trace && (current = null), OPEN_MS)
  if (document.fonts) {
    document.fonts.ready.then(() => {
      endSpan(trace, fonts)
      close()
    })
  } else close()
}
