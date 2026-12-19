import { apiRequest, jsonRequest } from './api'
import { e2eeEnabled } from './features'
import { encryptAnswers } from './cryptoService'
const path = (slug) => '/v1/public/assessments/' + encodeURIComponent(slug)
const sessions = new Map()
export function participation(slug) {
  if (!sessions.has(slug)) {
    let key
    try { key = sessionStorage.getItem('voxera:idempotency:' + slug) } catch { /* Storage unavailable. */ }
    key ||= crypto.randomUUID()
    try { sessionStorage.setItem('voxera:idempotency:' + slug, key) } catch { /* Memory only. */ }
    sessions.set(slug, { consent: false, answers: {}, key, token: null, payload: null, result: null })
  }
  return sessions.get(slug)
}
export function clearParticipation(slug) { sessions.delete(slug); try { sessionStorage.removeItem('voxera:idempotency:' + slug) } catch { /* Storage unavailable. */ } }
export function clearParticipationMemory() { sessions.clear() }
export const publicAssessmentService = {
  get: (slug) => apiRequest(path(slug), { auth: false }),
  verify: (slug, code) => jsonRequest(path(slug) + '/verify', 'POST', { credential_code: code }, { auth: false }),
  upload: (slug, file) => {
    const body = new FormData(); body.append('file', file)
    return apiRequest(path(slug) + '/attachments', { method: 'POST', body, auth: false })
  },
  async submit(slug, assessment, session, liveCode = null) {
    if (assessment.e2ee_enabled && !e2eeEnabled) throw new Error('Encryption is unavailable until security review is complete.')
    if (!session.payload) {
      session.payload = assessment.e2ee_enabled
        ? { encrypted_payload: await encryptAnswers(session.answers, assessment.encryption_public_key, assessment.key_version) }
        : { answers: session.answers }
    }
    const headers = { 'Idempotency-Key': session.key, ...(session.token ? { Authorization: 'Bearer ' + session.token } : {}) }
    try {
      const result = await jsonRequest(liveCode ? '/v1/public/live/' + encodeURIComponent(liveCode) + '/submit' : path(slug) + '/submit', 'POST', session.payload, { auth: false, headers })
      session.result = result
      session.answers = {}; session.payload = null; session.token = null
      return result
    } catch (error) {
      if ([400, 422].includes(error.status)) session.payload = null
      throw error
    }
  },
  receipt: (slug, reference, email) => jsonRequest(path(slug) + '/receipt', 'POST', { reference_code: reference, email }, { auth: false }),
}
export function visibleQuestions(assessment, answers) {
  return (assessment?.sections || []).flatMap((s) => s.questions || []).filter((q) => {
    const rule = q.visibility_rule
    if (!rule?.question_id) return true
    const value = answers[rule.question_id]
    if (rule.operator === 'not_equals') return value !== rule.value
    if (rule.operator === 'contains') return Array.isArray(value) ? value.includes(rule.value) : typeof value === 'string' && value.includes(String(rule.value))
    return value === rule.value
  })
}
export function missingRequired(assessment, answers) {
  return visibleQuestions(assessment, answers).find((q) =>
    q.required && (answers[q.id] == null || answers[q.id] === '' ||
      (Array.isArray(answers[q.id]) && !answers[q.id].length) ||
      (q.question_type === 'checkbox' && !answers[q.id])))
}
