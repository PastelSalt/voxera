const KEY = 'voxera.mock.assessments'
const seed = [{ id: 'demo-101', title: 'CS 401 Peer Review', slug: 'cs401-peer-review', status: 'published', privacy_mode: 'anonymous_visible_membership', accepted_responses: 18, response_capacity: 30, issued_credentials: 24, max_participants: 40, updated_at: '2026-12-12', closes_at: '2026-12-22', memberships: [{ label: 'Participant 01', status: 'Submitted', invited_at: '2026-12-01' }, { label: 'Participant 02', status: 'Pending', invited_at: '2026-12-02' }] }, { id: 'demo-102', title: 'Team Retrospective', slug: 'team-retro', status: 'draft', privacy_mode: 'fully_anonymous', accepted_responses: 0, response_capacity: 100, issued_credentials: 0, max_participants: 100, updated_at: '2026-12-15', closes_at: '', memberships: [] }]
function read() { return safeStorageGet(KEY) || seed }
function write(items) { safeStorageSet(KEY, items) }
export const assessmentService = {
  list(params = {}) { let items = read(); if (params.q) items = items.filter((x) => x.title.toLowerCase().includes(params.q.toLowerCase())); if (params.status && params.status !== 'all') items = items.filter((x) => x.status === params.status); if (params.mode && params.mode !== 'all') items = items.filter((x) => x.privacy_mode === params.mode); if (params.sort === 'responses') items.sort((a, b) => b.accepted_responses - a.accepted_responses); else if (params.sort === 'title') items.sort((a, b) => a.title.localeCompare(b.title)); else items.sort((a, b) => b.updated_at.localeCompare(a.updated_at)); return items },
  get(id) { return read().find((x) => x.id === id) || null },
  update(id, changes) { const items = read().map((x) => x.id === id ? { ...x, ...changes } : x); write(items); return items.find((x) => x.id === id) },
  create(title = 'Untitled Assessment') { const item = { id: `local-${Date.now()}`, title, slug: `assessment-${Date.now().toString(36)}`, status: 'draft', privacy_mode: 'fully_anonymous', accepted_responses: 0, response_capacity: 100, issued_credentials: 0, max_participants: 100, updated_at: new Date().toISOString().slice(0, 10), closes_at: '', memberships: [] }; const items = [...read(), item]; write(items); return item },
}
export function csvSafe(value) { const text = String(value ?? ''); return /^[=+\-@\t\r]/.test(text) ? `'${text}` : text }
import { safeStorageGet, safeStorageSet } from '../utils/safeStorage'
