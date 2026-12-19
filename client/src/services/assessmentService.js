import { apiRequest, jsonRequest } from './api'
const root = '/v1/assessments'
const item = (id) => root + '/' + encodeURIComponent(id)
export const assessmentService = {
  list: (params = {}) => {
    const query = new URLSearchParams(Object.entries(params).filter(([, v]) => v !== '' && v !== 'all' && v != null))
    return apiRequest(root + (query.size ? '?' + query : ''))
  },
  get: (id) => apiRequest(item(id)),
  create: (data) => jsonRequest(root, 'POST', data),
  update: (id, data) => jsonRequest(item(id), 'PATCH', data),
  sections: (id, version, sections) => jsonRequest(item(id) + '/sections', 'PUT', { version, sections }),
  publish: (id) => jsonRequest(item(id) + '/publish', 'POST'),
  close: (id) => jsonRequest(item(id) + '/close', 'POST'),
  duplicate: (id) => jsonRequest(item(id) + '/duplicate', 'POST'),
  remove: (id, title) => jsonRequest(item(id), 'DELETE', { confirm_title: title }),
  sub: (id, name) => apiRequest(item(id) + '/' + name),
  action: (id, name, data, method = 'POST') => jsonRequest(item(id) + '/' + name, method, data),
}
export function csvSafe(value) {
  const text = String(value ?? '')
  return /^[=+\-@\t\r]/.test(text) ? "'" + text : text
}
