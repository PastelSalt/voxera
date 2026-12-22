import { test, expect } from '@playwright/test'
import AxeBuilder from '@axe-core/playwright'

const signIn = async (page) => {
  await page.goto('/login')
  await page.getByRole('textbox', { name: 'Email', exact: true }).fill('creator@demo.voxera.test')
  await page.locator('input[type=password]').fill('VoxeraDemo123!')
  await page.getByRole('button', { name: 'Sign In', exact: true }).click()
  await expect(page.getByText('Creator Dashboard')).toBeVisible()
}

// Reports rather than stops at the first page, so one run lists everything to fix.
const check = async (page, path, problems) => {
  await page.waitForLoadState('networkidle')
  const { violations } = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa']).analyze()
  for (const violation of violations.filter((v) => ['serious', 'critical'].includes(v.impact))) {
    problems.push(path + ' ' + violation.id + ' ' + violation.nodes.slice(0, 3).map((node) => node.target.join(' ')).join(' | '))
  }
  for (const width of [390, 768, 1366, 1920]) {
    await page.setViewportSize({ width, height: 900 })
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)
    if (overflow > 0) problems.push(path + ' scrolls sideways by ' + overflow + 'px at ' + width)
  }
  await page.setViewportSize({ width: 1366, height: 900 })
}

test('public pages have no serious accessibility problems at any width', async ({ page }) => {
  test.setTimeout(240000)
  const problems = []
  for (const path of ['/', '/participate', '/login', '/register', '/forgot-password', '/privacy', '/privacy-architecture', '/terms', '/help', '/a/demo-feedback', '/l/DEMR23', '/e/demo-conference']) {
    await page.goto(path)
    await check(page, path, problems)
  }
  expect(problems).toEqual([])
})

test('creator pages have no serious accessibility problems at any width', async ({ page }) => {
  test.setTimeout(240000)
  await signIn(page)
  const token = await page.evaluate(() => sessionStorage.getItem('voxera.access-token'))
  const list = await (await page.request.get('/api/v1/assessments', { headers: { Authorization: 'Bearer ' + token } })).json()
  const closed = list.data.find((item) => item.status === 'closed').id
  const draft = list.data.find((item) => item.status === 'draft').id
  const problems = []
  for (const path of ['/dashboard', '/assessments', '/assessments/new', '/assessments/' + draft + '/builder', '/assessments/' + closed + '/results',
    '/assessments/' + closed + '/participants', '/templates', '/question-bank', '/frameworks', '/events', '/organization', '/reports', '/settings/profile']) {
    await page.goto(path)
    await check(page, path.replace(/[0-9a-f-]{36}/, ':id'), problems)
  }
  expect(problems).toEqual([])
})

test('a participant can answer using only the keyboard', async ({ page }) => {
  await page.goto('/a/demo-feedback')
  const press = async (locator, key) => {
    for (let i = 0; i < 40; i++) {
      if (await locator.evaluate((element) => element === document.activeElement)) return page.keyboard.press(key)
      await page.keyboard.press('Tab')
    }
    throw new Error('Could not reach a control with Tab.')
  }
  await expect(page.getByRole('button', { name: 'Continue' })).toBeVisible()
  await press(page.getByRole('checkbox', { name: /consent/i }), 'Space')
  await press(page.getByRole('button', { name: 'Continue' }), 'Enter')
  // A rating is one radio group: Tab enters it on the current value and the arrow keys choose.
  // Left, because Safari does not wrap past the unset value at the end of the group.
  const unset = page.getByRole('radio', { name: 'Empty' })
  await expect(unset).toBeAttached()
  await press(unset, 'ArrowLeft')
  await expect(page.getByRole('radio', { name: '5 Stars' })).toBeChecked()
  await press(page.getByRole('button', { name: 'Review answers' }), 'Enter')
  await expect(page.getByRole('button', { name: 'Submit answers' })).toBeVisible()
  await press(page.getByRole('button', { name: 'Submit answers' }), 'Enter')
  await expect(page.getByText(/Reference:/)).toBeVisible()
})
