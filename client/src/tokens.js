// The colours of the interface, one job each. No React, so contrast can be tested alone.
export const colors = {
  ink: '#17204D', // text, firm rules, the top bar
  soft: '#4A5278', // secondary text
  line: '#C3C9DE', // hairlines
  control: '#737BA3', // borders of fields and answer rows
  ground: '#E8EBF5',
  paper: '#FFFFFF',
  action: '#2B3FC4',
  actionDeep: '#1F2F9E',
  actionSoft: '#EEF0FC',
  danger: '#C62828', // destructive actions and the status stamp, nothing else
  current: '#FFD34D', // where you are
  onInk: '#C9CDEA', // quieter text on the top bar
}

export const states = {
  good: { bg: '#E3F0E5', fg: '#1B5E20' },
  waiting: { bg: '#FFF0C2', fg: '#624100' },
  neutral: { bg: '#E8EBF5', fg: '#17204D' },
  bad: { bg: '#FDEBEB', fg: '#8E1B1B' },
}

// Chart fills from low to high, by how many there are. Each was picked so that a label on it reads.
const RAMPS = {
  2: ['#AAB3EE', '#1F2F9E'],
  3: ['#AAB3EE', '#5262CF', '#1F2F9E'],
  4: ['#C9CFF5', '#97A2EA', '#4C5BC9', '#1F2F9E'],
  5: ['#D5D9F8', '#AAB3EE', '#7F8CE3', '#4453C0', '#1F2F9E'],
}

const channel = (value) => {
  const c = value / 255
  return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4
}
const luminance = (hex) => {
  const [r, g, b] = [1, 3, 5].map((at) => channel(parseInt(hex.slice(at, at + 2), 16)))
  return 0.2126 * r + 0.7152 * g + 0.0722 * b
}
export function contrast(a, b) {
  const [low, high] = [luminance(a), luminance(b)].sort((x, y) => x - y)
  return (high + 0.05) / (low + 0.05)
}

export const rampFor = (steps) => (RAMPS[steps] || []).map((bg) => ({ bg, fg: contrast(colors.ink, bg) >= 4.5 ? colors.ink : colors.paper }))
