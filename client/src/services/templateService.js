import { apiRequest, jsonRequest } from './api'
export const parseJson = (value) => typeof value === 'string' ? JSON.parse(value) : value
export const templateService = {
  list: () => apiRequest('/v1/templates'),
  get: (id) => apiRequest('/v1/templates/' + id),
  create: (data) => jsonRequest('/v1/templates', 'POST', data),
  version: (id, data) => jsonRequest('/v1/templates/' + id + '/versions', 'POST', data),
  duplicate: (id, version_id) => jsonRequest('/v1/templates/' + id + '/duplicate', 'POST', { version_id }),
  update: (id, data) => jsonRequest('/v1/templates/' + id, 'PATCH', data),
}
