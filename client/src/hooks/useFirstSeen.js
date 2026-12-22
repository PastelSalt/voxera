import { useEffect, useRef, useState } from 'react'

const still = () => typeof IntersectionObserver === 'undefined' || window.matchMedia('(prefers-reduced-motion: reduce)').matches

// True once the element has come into view, for marks that grow as they are first read.
// Where nothing may move it is true from the start, so the finished picture is what shows.
export function useFirstSeen() {
  const ref = useRef(null)
  const [seen, setSeen] = useState(still)
  useEffect(() => {
    const node = ref.current
    if (seen || !node) return undefined
    const watch = new IntersectionObserver((entries) => { if (entries.some((entry) => entry.isIntersecting)) setSeen(true) }, { threshold: 0.2 })
    watch.observe(node)
    return () => watch.disconnect()
  }, [seen])
  return [ref, seen]
}
