const base = (import.meta.env.VITE_API_BASE_URL || '/api').replace(/\/$/, '')
let accessToken = null
try { accessToken = sessionStorage.getItem('voxera.access-token') } catch { /* Storage may be unavailable. */ }

export function setAccessToken(token) {
  accessToken = token || null
  try {
    if (accessToken) sessionStorage.setItem('voxera.access-token', accessToken)
    else sessionStorage.removeItem('voxera.access-token')
  } catch { /* The current page can still use the in-memory token. */ }
}
export function getAccessToken() { return accessToken }

export class ApiError extends Error {
  constructor({ status = 0, code = 'request_failed', message = 'The request could not be completed.', fieldErrors = {}, requestId = null } = {}) {
    super(message)
    Object.assign(this, { name: 'ApiError', status, code, fieldErrors, requestId })
  }
}

export async function apiRequest(path, options = {}) {
  const { auth = true, signal, timeout: limit, responseType = 'json', headers: extraHeaders, ...init } = options
  // Files take far longer than ordinary requests on a slow connection.
  const timeout = limit ?? (init.body instanceof FormData || responseType === 'blob' ? 180000 : 15000)
  const controller = new AbortController()
  const abort = () => controller.abort()
  if (signal?.aborted) abort()
  signal?.addEventListener('abort', abort, { once: true })
  const timer = setTimeout(abort, timeout)
  const headers = {
    Accept: 'application/json',
    ...(init.body && !(init.body instanceof FormData) ? { 'Content-Type': 'application/json' } : {}),
    ...(auth && accessToken ? { Authorization: 'Bearer ' + accessToken } : {}),
    ...extraHeaders,
  }
  try {
    const response = await fetch(base + (path.startsWith('/') ? path : '/' + path), {
      ...init, headers, credentials: 'omit', signal: controller.signal,
    })
    if (responseType === 'response' && (response.ok || response.status === 304)) return response
    if (response.ok && responseType === 'blob') return await response.blob()
    if (response.status === 204 || response.status === 304) return null
    const payload = (response.headers.get('content-type') || '').includes('application/json')
      ? await response.json() : await response.text()
    if (!response.ok) {
      if (auth && response.status === 401 && accessToken) window.dispatchEvent(new Event('voxera:session-expired'))
      throw new ApiError({ status: response.status, code: payload?.code,
        message: payload?.message || 'Request failed (' + response.status + ').',
        fieldErrors: payload?.errors || {}, requestId: response.headers.get('X-Request-ID') })
    }
    return payload
  } catch (error) {
    if (error instanceof ApiError) throw error
    if (signal?.aborted) throw error
    throw new ApiError({ code: 'network_error', message: 'The service could not be reached. Please try again.' })
  } finally {
    clearTimeout(timer)
    signal?.removeEventListener('abort', abort)
  }
}

export const jsonRequest = (path, method, data, options = {}) =>
  apiRequest(path, { method, ...(data === undefined ? {} : { body: JSON.stringify(data) }), ...options })
export const fetchApiHealth = (signal) => apiRequest('/v1/health', { signal, auth: false })
export default base
