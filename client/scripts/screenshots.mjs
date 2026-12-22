// Screenshots every screen of a locally running Voxera with demo data, and checks a few layout rules.
//   node scripts/screenshots.mjs [output folder]     (start the app first; VOXERA_URL overrides the address)
import { mkdirSync } from 'node:fs'
import { join } from 'node:path'
import { chromium } from '@playwright/test'

const base = process.env.VOXERA_URL || 'http://127.0.0.1:5173'
if (!['127.0.0.1', 'localhost', '[::1]'].includes(new URL(base).hostname)) throw new Error('Only a local app: this signs in with the demo accounts.')
const out = process.argv[2] || 'screenshots'
mkdirSync(out, { recursive: true })

const api = async (path, token, body) => {
  const response = await fetch(base + '/api/v1' + path, { method: body ? 'POST' : 'GET', body: body && JSON.stringify(body),
    headers: { Accept: 'application/json', 'Content-Type': 'application/json', ...(token ? { Authorization: 'Bearer ' + token } : {}) } })
  if (!response.ok) throw new Error(path + ' answered ' + response.status)
  return response.json()
}
const signIn = async (email) => (await api('/auth/login', null, { email, password: 'VoxeraDemo123!' })).token
const creator = await signIn('creator@demo.voxera.test')
const admin = await signIn('admin@demo.voxera.test')

const assessments = (await api('/assessments?per_page=50', creator)).data
const draft = assessments.find((a) => a.status === 'draft').id
const closed = (assessments.find((a) => a.slug === 'demo-course-review') || assessments.find((a) => a.status === 'closed')).id
const open = assessments.find((a) => a.slug === 'demo-feedback').id
const events = (await api('/events', creator)).data
const event = events.find((e) => e.title === 'Demo Conference')
const session = (await api('/events/' + event.id + '/sessions', creator))[0]
const template = (await api('/templates', creator)).data[0]

const groups = {
  public: ['/', '/demo', '/participate', '/login', '/register', '/forgot-password', '/help', '/privacy', '/a/demo-feedback', '/l/DEMR23', '/e/demo-conference', '/nope'],
  creator: ['/dashboard', '/assessments', '/assessments/new', `/assessments/${draft}/builder`, `/assessments/${draft}/preview`,
    `/assessments/${open}`, `/assessments/${open}/share`, `/assessments/${draft}/participants`, `/assessments/${closed}/results`,
    `/assessments/${closed}/compare`, `/assessments/${closed}/exports`, '/templates', `/templates/${template.id}`, `/templates/${template.id}/edit`,
    '/question-bank', '/events', `/events/${event.id}`, '/live', `/live/${session.id}`, `/live/${session.id}/present`, '/organization',
    '/reports', '/settings/profile', '/settings/keys', '/settings/sessions', '/frameworks'],
  admin: ['/admin/overview', '/admin/users', '/admin/audit-logs'],
}
const tokens = { creator, admin }
const sizes = { desktop: { width: 1366, height: 768 }, phone: { width: 390, height: 844 } }
const problems = []
const nameOf = (path) => (path.replace(/[0-9a-f]{8}-[0-9a-f-]{27}/g, 'id').replace(/^\//, '').replace(/\//g, '-') || 'landing')

const settle = async (page) => {
  await page.waitForLoadState('networkidle').catch(() => {})
  await page.waitForFunction(() => !document.querySelector('[aria-label="Loading"], .MuiSkeleton-root') && !/Loading page/.test(document.body.innerText), null, { timeout: 20000 })
    .catch(() => problems.push('still loading: ' + page.url()))
  await page.waitForTimeout(300)
}

// Rules that a screen either meets or does not; looks are judged from the images.
const inspect = async (page, label, size, group) => {
  const found = await page.evaluate(({ size, group }) => {
    const issues = []
    const text = document.body.innerText
    const stored = [...new Set(text.match(/(?<![\w/.@-])[a-z0-9]+_[a-z0-9_]+(?![\w@])/g) || [])]
    if (stored.length) issues.push('stored values as labels: ' + stored.join(', '))
    const developer = text.match(/scaffold|API modules|Built with React|Voxera route/g)
    if (developer) issues.push('developer text: ' + developer.join(', '))
    if (document.documentElement.scrollWidth > innerWidth) issues.push('scrolls sideways')
    if (group !== 'public') {
      const header = document.querySelector('header')
      if (size === 'phone' && header && header.offsetHeight > 80) issues.push('phone header is ' + header.offsetHeight + 'px tall')
      const aside = document.querySelector('aside')
      // A side panel may be taller than the window only if it scrolls by itself.
      if (size === 'desktop' && aside && !/auto|scroll/.test(getComputedStyle(aside).overflowY)) {
        const bottom = Math.max(...[...aside.querySelectorAll('*')].map((e) => e.getBoundingClientRect().bottom))
        if (bottom > innerHeight + 1) issues.push('side panel overflows by ' + Math.round(bottom - innerHeight) + 'px')
      }
    }
    return issues
  }, { size, group })
  // /admin/audit-logs lists stored action names on purpose.
  problems.push(...found.filter((issue) => !(label.includes('audit-logs') && issue.startsWith('stored'))).map((issue) => label + ': ' + issue))
}

const browser = await chromium.launch({ channel: 'chromium' })
// Nothing moves, so that every chart and mark is pictured as it ends up.
const still = (viewport) => browser.newContext({ viewport, reducedMotion: 'reduce' })
for (const [size, viewport] of Object.entries(sizes)) {
  for (const [group, paths] of Object.entries(groups)) {
    const context = await still(viewport)
    if (tokens[group]) await context.addInitScript((token) => sessionStorage.setItem('voxera.access-token', token), tokens[group])
    const page = await context.newPage()
    for (const path of paths) {
      await page.goto(base + path)
      await settle(page)
      await inspect(page, size + ' ' + nameOf(path), size, group)
      await page.screenshot({ path: join(out, `${size}-${group}-${nameOf(path)}.png`), fullPage: true })
    }
    await context.close()
  }

  // The participant journey.
  const context = await still(viewport)
  const page = await context.newPage()
  const widths = []
  const capture = async (step) => {
    await settle(page)
    widths.push(Math.round((await page.locator('main > div').first().boundingBox()).width))
    await inspect(page, `${size} participant-${step}`, size, 'public')
    await page.screenshot({ path: join(out, `${size}-participant-${step}.png`), fullPage: true })
  }
  await page.goto(base + '/a/demo-feedback')
  await capture('1-intro')
  await page.getByRole('checkbox', { name: /consent/i }).check()
  await page.getByRole('button', { name: 'Continue' }).click()
  await page.getByRole('radio', { name: '4', exact: true }).waitFor()
  await capture('2-questions')
  await page.getByRole('radio', { name: '4', exact: true }).check()
  await page.getByRole('button', { name: 'Review answers' }).click()
  await page.getByRole('button', { name: 'Submit answers' }).waitFor()
  await capture('3-review')
  // Answered here rather than by the server, so that taking pictures adds nothing to the demo data.
  await page.route('**/api/v1/public/assessments/demo-feedback/submit', (route) => route.fulfill({ status: 201, json: { reference_code: 'EXAMPLE', receipt_available: false } }))
  await page.getByRole('button', { name: 'Submit answers' }).click()
  await page.getByRole('heading', { name: 'Submission received' }).waitFor()
  await capture('4-done')
  if (new Set(widths).size > 1) problems.push(size + ' participant sheet changes width between steps: ' + widths.join(', '))
  await context.close()
}
await browser.close()

console.log(problems.length ? problems.join('\n') + `\n\n${problems.length} problem(s).` : 'All layout checks passed.')
console.log('Screenshots are in ' + out)
process.exit(problems.length ? 1 : 0)
