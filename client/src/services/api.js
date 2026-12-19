import { safeStorageGet } from '../utils/safeStorage'

const API_BASE_URL = (import.meta.env.VITE_API_BASE_URL || '/api').replace(/\/$/, '')

let csrfRefreshPromise
async function refreshCsrfCookie() {
  csrfRefreshPromise ||= fetch(`${API_BASE_URL.replace(/\/api$/, '')}/sanctum/csrf-cookie`, { credentials: 'include', headers: { 'X-Requested-With': 'XMLHttpRequest' } }).finally(() => { csrfRefreshPromise = null })
  return csrfRefreshPromise
}

export class ApiError extends Error {
  constructor({ status = 0, code = 'request_failed', message = 'The request could not be completed.', fieldErrors = {}, retryAfter = null } = {}) {
    super(message); this.name = 'ApiError'; this.status = status; this.code = code; this.fieldErrors = fieldErrors; this.retryAfter = retryAfter
  }
}

export async function apiRequest(path, options = {}, retried = false) {
  const normalizedPath = path.startsWith('/') ? path : `/${path}`
  const controller = options.signal ? null : new AbortController()
  const timeout = options.timeout ?? 15000
  const timer = controller ? setTimeout(() => controller.abort(), timeout) : null
  const headers = {
      Accept: 'application/json',
      'X-Requested-With': 'XMLHttpRequest',
      ...(!(options.body instanceof FormData) && options.body ? { 'Content-Type': 'application/json' } : {}),
      ...options.headers,
  }
  let response
  try { response = await fetch(`${API_BASE_URL}${normalizedPath}`, {
    headers: {
      ...headers,
    },
    credentials: 'include',
    signal: options.signal || controller?.signal,
    ...options,
  }) } catch (error) {
    if (error?.name === 'AbortError') throw error
    throw new ApiError({ code: 'network_error', message: 'The service could not be reached.' })
  } finally { if (timer) clearTimeout(timer) }

  const contentType = response.headers.get('content-type') || ''
  const payload = contentType.includes('application/json')
    ? await response.json()
    : await response.text()

  if (response.status === 419 && !retried && !options._csrfRetried) {
    await refreshCsrfCookie()
    return apiRequest(path, { ...options, _csrfRetried: true }, true)
  }
  if (response.status === 401 && safeStorageGet('voxera.auth-hint')) {
    window.dispatchEvent(new CustomEvent('voxera:session-expired'))
  }

  if (!response.ok) {
    const message =
      typeof payload === 'object' && payload !== null && payload.message
        ? payload.message
        : `Request failed with status ${response.status}`
    throw new ApiError({ status: response.status, code: payload?.code || 'request_failed', message, fieldErrors: payload?.errors || {}, retryAfter: response.headers.get('Retry-After') })
  }

  return payload
}

export function fetchApiHealth(signal) {
  return apiRequest('/v1/health', { method: 'GET', signal })
}

export default API_BASE_URL
