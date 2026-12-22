// Simulates a class answering one survey within a minute, against an API on this computer with demo data.
//   node scripts/load-test.mjs [participants] [seconds]
// VOXERA_LOAD_API may list several API processes, comma separated, to share the requests the way a hosted
// web server's workers would. PHP's built-in server answers one request at a time.
// It publishes one assessment with that many answers, so point the API at a database you can throw away.
import { randomUUID } from 'node:crypto'

const apis = (process.env.VOXERA_LOAD_API || 'http://127.0.0.1:8000').split(',').map((address) => new URL(address))
if (apis.some((api) => !['127.0.0.1', 'localhost'].includes(api.hostname))) throw new Error('Only an API on this computer can be load tested.')
let sentCount = 0
const participants = Number(process.argv[2] || 200)
const seconds = Number(process.argv[3] || 60)

const call = async (method, path, body, headers = {}) => {
  const started = performance.now()
  const response = await fetch(new URL('/api/v1' + path, apis[sentCount++ % apis.length]), {
    method, headers: { Accept: 'application/json', 'Content-Type': 'application/json', ...headers },
    body: body && JSON.stringify(body), signal: AbortSignal.timeout(30000),
  })
  const data = await response.json()
  return { status: response.status, data, ms: performance.now() - started }
}
const expectOk = (result, step) => {
  if (result.status >= 300) throw new Error(step + ' failed: ' + result.status + ' ' + JSON.stringify(result.data))
  return result.data
}

const session = expectOk(await call('POST', '/auth/login', { email: 'creator@demo.voxera.test', password: 'VoxeraDemo123!' }), 'Sign in')
const auth = { Authorization: 'Bearer ' + session.token }
let item = expectOk(await call('POST', '/assessments', { title: 'Load test ' + randomUUID(), participation_mode: 'fully_anonymous' }, auth), 'Create')
const root = '/assessments/' + item.id
// The create response does not carry every column, so read the record back for its version.
item = expectOk(await call('GET', root, undefined, auth), 'Read')
item = expectOk(await call('PATCH', root, { version: item.version, configuration: { consent_notice: 'Load test.', controller_name: 'Load test', controller_contact: 'research@example.test', retention_days: 30, min_group_size: 5 } }, auth), 'Configure')
item = expectOk(await call('PUT', root + '/sections', { version: item.version, sections: [{ title: 'Feedback', questions: [
  { id: 'rating', title: 'Rate the session', question_type: 'rating_scale', required: true },
  { id: 'comment', title: 'Comment', question_type: 'short_answer', required: false },
] }] }, auth), 'Add questions')
item = expectOk(await call('POST', root + '/publish', undefined, auth), 'Publish')
item = expectOk(await call('GET', root, undefined, auth), 'Read published')
const questions = item.sections.flatMap((section) => section.questions)

const timings = { open: [], submit: [] }
const failures = []
const participate = async (index) => {
  await new Promise((done) => setTimeout(done, (index * seconds * 1000) / participants))
  try {
    const opened = await call('GET', '/public/assessments/' + item.slug)
    timings.open.push(opened.ms)
    expectOk(opened, 'Open')
    const sent = await call('POST', '/public/assessments/' + item.slug + '/submit',
      { answers: { [questions[0].id]: 1 + (index % 5), [questions[1].id]: 'Answer ' + index } }, { 'Idempotency-Key': randomUUID() })
    timings.submit.push(sent.ms)
    expectOk(sent, 'Submit')
  } catch (error) { failures.push(error.message) }
}
const started = performance.now()
await Promise.all(Array.from({ length: participants }, (_, index) => participate(index)))
const elapsed = (performance.now() - started) / 1000

const stored = expectOk(await call('GET', root, undefined, auth), 'Count').accepted_responses_count
const percentile = (values, share) => [...values].sort((a, b) => a - b)[Math.max(0, Math.ceil(values.length * share) - 1)] || 0
console.log(`${participants} participants over ${elapsed.toFixed(1)} s: ${stored} responses stored, ${failures.length} failures`)
for (const [name, values] of Object.entries(timings)) {
  console.log(`${name.padEnd(6)} median ${percentile(values, 0.5).toFixed(0)} ms, p95 ${percentile(values, 0.95).toFixed(0)} ms, max ${percentile(values, 1).toFixed(0)} ms`)
}
if (failures.length) console.log([...new Set(failures)].slice(0, 5).join('\n'))
if (stored !== participants || failures.length || percentile(timings.submit, 0.95) > 2000) process.exit(1)
