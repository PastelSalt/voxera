import { useEffect, useState } from 'react'
import { jsonRequest } from '../services/api'

let pending
const load = () => (pending ??= jsonRequest('/v1/features', 'GET', undefined, { auth: false })
  .catch((error) => { pending = undefined; throw error }))

// What this server does with email. Null until it answers, and pages then behave as if email works.
export function useFeatures() {
  const [features, setFeatures] = useState(null)
  useEffect(() => {
    let active = true
    load().then((value) => { if (active) setFeatures(value) }, () => {})
    return () => { active = false }
  }, [])
  return features
}
