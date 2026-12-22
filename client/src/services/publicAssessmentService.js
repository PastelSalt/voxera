import { apiRequest, jsonRequest } from './api'
import { e2eeEnabled } from './features'
import { encryptAnswers } from './cryptoService'
const path = (slug) => '/v1/public/assessments/' + encodeURIComponent(slug)
const sessions = new Map()
const storageKey = (slug) => 'voxera:participation:' + slug
// Unsent answers stay in this tab only, so a reload or a failed send does not lose them.
export function participation(slug) {
  if (!sessions.has(slug)) {
    let saved = null
    try { saved = JSON.parse(sessionStorage.getItem(storageKey(slug))) } catch { /* Storage unavailable or unreadable. */ }
    const session = { consent: false, answers: {}, token: null, payload: null, result: null, ...saved, id: slug }
    session.key ||= crypto.randomUUID()
    sessions.set(slug, session)
    saveParticipation(session)
  }
  return sessions.get(slug)
}
export function saveParticipation({ id, consent, answers, key, token, payload }) {
  try { sessionStorage.setItem(storageKey(id), JSON.stringify({ consent, answers, key, token, payload })) } catch { /* Memory only. */ }
}
export function clearParticipation(slug) { sessions.delete(slug); try { sessionStorage.removeItem(storageKey(slug)) } catch { /* Storage unavailable. */ } }
export function clearParticipationMemory() { sessions.clear() }
export const publicAssessmentService = {
  get: (slug) => apiRequest(path(slug), { auth: false }),
  verify: (slug, code) => jsonRequest(path(slug) + '/verify', 'POST', { credential_code: code }, { auth: false }),
  upload: (slug, file, token = null) => {
    const body = new FormData(); body.append('file', file)
    return apiRequest(path(slug) + '/attachments', { method: 'POST', body, auth: false, headers: token ? { Authorization: 'Bearer ' + token } : {} })
  },
  async submit(slug, assessment, session, liveCode = null) {
    if (assessment.e2ee_enabled && !e2eeEnabled) throw new Error('Encryption is unavailable until security review is complete.')
    if (!session.payload) {
      session.payload = assessment.e2ee_enabled
        ? { encrypted_payload: await encryptAnswers(session.answers, assessment.encryption_public_key, assessment.key_version) }
        : { answers: session.answers }
    }
    saveParticipation(session)
    const headers = { 'Idempotency-Key': session.key, ...(session.token ? { Authorization: 'Bearer ' + session.token } : {}) }
    try {
      const result = await jsonRequest(liveCode ? '/v1/public/live/' + encodeURIComponent(liveCode) + '/submit' : path(slug) + '/submit', 'POST', session.payload, { auth: false, headers })
      session.result = result
      session.answers = {}; session.payload = null; session.token = null
      saveParticipation(session)
      return result
    } catch (error) {
      // These answers were definitely not stored, so they can be edited and sent again.
      if ([400, 409, 422].includes(error.status)) session.payload = null
      if (error.status === 409 && assessment.requires_credential) session.token = null
      saveParticipation(session)
      throw error
    }
  },
  receipt: (slug, reference, email) => jsonRequest(path(slug) + '/receipt', 'POST', { reference_code: reference, email }, { auth: false }),
}
const invitationProblems = {
  401: 'That code is not valid for this assessment.',
  409: 'This code has already been used, or the assessment is not open.',
  410: 'This code was replaced or revoked. Ask the organiser for a new one.',
}
export const invitationError = (error) => invitationProblems[error.status] || error.message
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
