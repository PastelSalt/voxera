// Runs one piece of work at a time, so that a second press does nothing while the first is under way.
// `show` is told the name of what is running, and '' when it has finished.
export function oneAtATime(show = () => {}) {
  let running = false
  return async (name, work) => {
    if (running) return undefined
    running = true
    show(name)
    try { return await work() } finally { running = false; show('') }
  }
}
