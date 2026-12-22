// Which page files are still on their way. The progress line listens to this.
let pending = 0
const listeners = new Set()
// Told after the current task, because a page file is asked for while React is drawing.
const announce = () => queueMicrotask(() => listeners.forEach((listener) => listener(pending > 0)))

export function onPageLoads(listener) {
  listeners.add(listener)
  return () => listeners.delete(listener)
}

export function trackPageLoad(loading) {
  pending += 1
  announce()
  return loading.finally(() => { pending -= 1; announce() })
}
