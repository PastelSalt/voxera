// What the dashboard asks of someone: publish a draft, watch an open form, or read a closed one.
const GROUPS = [
  { status: 'draft', title: 'To publish', holds: (a) => a.status === 'draft' },
  { status: 'published', title: 'Open now', holds: (a) => a.status === 'published' || a.status === 'scheduled' },
  { status: 'closed', title: 'Closed, with results to read', holds: (a) => a.status === 'closed' && a.accepted_responses_count > 0 },
]

export const waiting = (assessments) => GROUPS
  .map(({ holds, ...group }) => ({ ...group, items: assessments.filter(holds).slice(0, 5) }))
  .filter((group) => group.items.length)
