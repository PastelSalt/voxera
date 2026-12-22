import test from 'node:test'
import assert from 'node:assert/strict'
import { waiting } from '../src/services/dashboard.js'

const item = (id, status, responses = 0) => ({ id, status, accepted_responses_count: responses })

test('assessments are grouped by what their owner does next', () => {
  const groups = waiting([item(1, 'draft'), item(2, 'published', 4), item(3, 'scheduled'), item(4, 'closed', 9), item(5, 'archived', 2)])
  assert.deepEqual(groups.map((g) => [g.status, g.items.map((i) => i.id)]), [['draft', [1]], ['published', [2, 3]], ['closed', [4]]])
})

test('a closed assessment nobody answered has no results to read', () => {
  assert.deepEqual(waiting([item(1, 'closed', 0)]), [])
})

test('a group shows at most five', () => {
  const [drafts] = waiting(Array.from({ length: 8 }, (_, i) => item(i, 'draft')))
  assert.equal(drafts.items.length, 5)
})
