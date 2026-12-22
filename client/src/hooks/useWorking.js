import { useState } from 'react'
import { oneAtATime } from '../services/oneAtATime'

// [what is running, run(name, work)]
export function useWorking() {
  const [working, setWorking] = useState('')
  const [run] = useState(() => oneAtATime(setWorking))
  return [working, run]
}
