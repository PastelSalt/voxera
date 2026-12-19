export function sanitizeRedirect(value, fallback = '/dashboard') {
  if (typeof value !== 'string' || !value.startsWith('/') || value.startsWith('//') || value.includes(':') || value.includes('\\')) return fallback
  return value
}

export default sanitizeRedirect
