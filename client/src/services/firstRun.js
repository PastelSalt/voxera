// What a new creator does first. Each step is read from what already exists, so it ticks itself off.
export function firstRunSteps(items, summary, shared) {
  const draft = items.find((item) => item.status === 'draft')
  const builder = draft ? '/assessments/' + draft.id + '/builder' : '/assessments/new'
  const published = items.some((item) => item.status !== 'draft')
  return [
    { key: 'create', label: 'Create an assessment', to: '/assessments/new', done: Number(summary?.total ?? items.length) > 0 },
    { key: 'question', label: 'Add a question', to: builder, done: published || items.some((item) => item.questions_count > 0) },
    { key: 'publish', label: 'Publish it', to: builder, done: published },
    { key: 'share', label: 'Share its link or code', to: '/assessments', done: shared || Number(summary?.responses ?? 0) > 0 },
  ]
}

export const showFirstRun = (steps, dismissed) => !dismissed && steps.some((step) => !step.done)
