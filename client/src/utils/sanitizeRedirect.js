export function sanitizeRedirect(value, fallback = '/dashboard') {
  // Browsers drop tabs and newlines inside a URL, which can turn a local path into another host.
  // eslint-disable-next-line no-control-regex
  if (typeof value !== 'string' || !value.startsWith('/') || value.startsWith('//') || /[\u0000-\u001f\u007f:\\]/.test(value)) return fallback
  return value
}

export default sanitizeRedirect
