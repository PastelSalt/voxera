import { safeStorageGet, safeStorageSet } from '../utils/safeStorage'
const key = 'voxera.mock.templates'
const initial = [{ id: 'peer-feedback', title: 'Peer Feedback', category: 'Education', versions: [{ version: 'v1.0', summary: 'Initial template', published_at: '2026-12-01', sections: [] }] }]
export function listTemplates() { return safeStorageGet(key) || initial }
export function saveTemplates(value) { safeStorageSet(key, value) }
export function exportTemplate(template, version) { return { schema_version: '1.0', template_id: template.id, version: version.version, exported_at: new Date().toISOString(), title: template.title, sections: version.sections || [] } }
export function importTemplate(raw) { const data = JSON.parse(raw); if (!data || typeof data !== 'object' || !Array.isArray(data.sections) || Object.hasOwn(data, '__proto__') || Object.hasOwn(data, 'constructor')) throw new Error('Invalid template schema. Expected sections array and safe keys.'); const count = data.sections.reduce((n, section) => n + (section.questions?.length || 0), 0); if (count > 200) throw new Error('Template exceeds 200 questions.'); return data }
