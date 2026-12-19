import { safeStorageGet, safeStorageSet } from '../utils/safeStorage'
const types = ['Multiple Choice', 'Multiple Select', 'Short Answer', 'Long Answer', 'True/False', 'Yes/No/N/A', 'Rating Scale', 'Likert Scale', 'Linear Scale', 'Dropdown', 'Checkbox', 'Date', 'Ranking', 'File Attachment']
export const questionTypes = types
export const loadDraft = (id) => safeStorageGet(`voxera:builder-draft:${id}:v1`) || { title: 'Untitled Assessment', description: '', privacy_mode: 'fully_anonymous', sections: [{ id: 'section-1', title: 'Section 1', questions: [] }] }
export const saveDraft = (id, value) => safeStorageSet(`voxera:builder-draft:${id}:v1`, { ...value, savedAt: Date.now() })
