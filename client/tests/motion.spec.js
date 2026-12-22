import { test, expect } from '@playwright/test'

const signIn = async (page) => {
  await page.goto('/login')
  await page.getByRole('textbox', { name: 'Email', exact: true }).fill('creator@demo.voxera.test')
  await page.locator('input[type=password]').fill('VoxeraDemo123!')
  await page.getByRole('button', { name: 'Sign In', exact: true }).click()
  await expect(page.getByRole('heading', { name: 'Creator dashboard' })).toBeVisible({ timeout: 30000 })
}
// The send is answered here, so that no response is added to the demo data other tests count.
const submitDemo = async (page) => {
  await page.route('**/api/v1/public/assessments/demo-feedback/submit', (route) => route.fulfill({ status: 201, json: { reference_code: 'MOTION-TEST', receipt_available: false } }))
  await page.goto('/a/demo-feedback')
  await page.getByLabel('I understand and consent to participate').check()
  await page.getByRole('button', { name: 'Continue' }).click()
  await page.getByRole('radio').first().check()
  await page.getByRole('button', { name: 'Review answers' }).click()
  await page.getByRole('button', { name: 'Submit answers' }).click()
  await expect(page.getByText('Sent', { exact: true })).toBeVisible()
}
const animationOf = (locator) => locator.evaluate((element) => {
  const style = getComputedStyle(element)
  return { name: style.animationName, times: style.animationIterationCount, seconds: parseFloat(style.animationDuration) }
})
const moves = (locator) => locator.evaluate((element) => {
  const style = getComputedStyle(element)
  return { what: style.transitionProperty, seconds: parseFloat(style.transitionDuration) }
})
const firstBar = async (page) => {
  await page.goto('/login')
  await page.getByRole('textbox', { name: 'Email', exact: true }).fill('creator@demo.voxera.test')
  await page.locator('input[type=password]').fill('VoxeraDemo123!')
  await page.getByRole('button', { name: 'Sign In', exact: true }).click()
  await expect(page.getByRole('heading', { name: 'Creator dashboard' })).toBeVisible({ timeout: 30000 })
  await page.goto('/assessments')
  await page.getByRole('link', { name: 'Orientation Feedback (closed)' }).first().click()
  await page.getByRole('link', { name: 'View results' }).first().click()
  // The first answer anyone chose: its bar has a width to grow to.
  const chosen = page.locator('li[title]:not([title*=": 0 "])').first()
  await expect(chosen).toBeAttached()
  return chosen.locator('[aria-hidden="true"] > div')
}
const sections = (page) => page.getByRole('navigation', { name: 'Workspace' })

test('the top bar stays in place while the page under it changes', async ({ page }) => {
  await signIn(page)
  await page.evaluate(() => { window.topBar = document.querySelector('header') })
  await sections(page).getByRole('link', { name: 'Library' }).click()
  await expect(page.getByRole('heading', { level: 1, name: 'Templates' })).toBeVisible()
  expect(await page.evaluate(() => document.querySelector('header') === window.topBar)).toBe(true)
})

test('a slow page shows a progress line and keeps the old page until it is ready', async ({ page }) => {
  await signIn(page)
  let release
  const held = new Promise((resolve) => { release = resolve })
  await page.route(/QuestionBankPage/, async (route) => { await held; await route.continue() })
  await sections(page).getByRole('link', { name: 'Library' }).click()
  await page.getByRole('navigation', { name: 'Library pages' }).getByRole('link', { name: 'Question bank' }).click()
  await expect(page.getByRole('progressbar', { name: 'Loading page' })).toBeVisible()
  await expect(page.getByRole('heading', { level: 1, name: 'Templates' })).toBeVisible()
  release()
  await expect(page.getByRole('heading', { level: 1, name: 'Question bank' })).toBeVisible()
  await expect(page.getByRole('progressbar', { name: 'Loading page' })).toHaveCount(0)
})

test('with motion reduced, the sent stamp is simply there', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 })
  await submitDemo(page)
  // The torn stub leans, which must not push the screen sideways.
  expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0)
  expect((await animationOf(page.getByText('Sent', { exact: true }))).seconds).toBeLessThan(0.001)
})

test('with motion reduced, result bars are full from the start', async ({ page }) => {
  await firstBar(page)
  const widths = await page.locator('li[title]').evaluateAll((items) => items.filter((item) => !/: 0 /.test(item.title))
    .map((item) => item.querySelector('[aria-hidden="true"] > div').getBoundingClientRect().width))
  expect(widths.length).toBeGreaterThan(0)
  expect(Math.min(...widths)).toBeGreaterThan(1)
})

test.describe('with motion', () => {
  test.use({ contextOptions: { reducedMotion: 'no-preference' } })
  test('the chosen answer fills in and the progress mark moves', async ({ page }) => {
    await page.goto('/a/demo-feedback')
    await page.getByLabel('I understand and consent to participate').check()
    await page.getByRole('button', { name: 'Continue' }).click()
    const row = page.locator('label').filter({ has: page.getByRole('radio') }).first()
    const fill = await moves(row)
    expect(fill.what).toContain('background-size')
    await row.click()
    await expect(row).toHaveCSS('background-size', '100% 100%')
    const progress = page.getByText(/^Question 1 of/).locator('..').locator('[aria-hidden="true"] > div > div').first()
    expect((await moves(progress)).what).toBe('transform')
  })

  test('result bars grow when first seen', async ({ page }) => {
    const bar = await firstBar(page)
    const growth = await moves(bar)
    expect(growth.what).toBe('width')
    expect(growth.seconds).toBeGreaterThan(0.1)
    await bar.scrollIntoViewIfNeeded()
    await expect.poll(async () => (await bar.boundingBox())?.width || 0).toBeGreaterThan(10)
  })

  test('the sent stamp lands once', async ({ page }) => {
    await submitDemo(page)
    const stamp = await animationOf(page.getByText('Sent', { exact: true }))
    expect(stamp.name).toBe('stamp-land')
    expect(stamp.times).toBe('1')
    expect(stamp.seconds).toBeGreaterThan(0.1)
  })
  test('changing page runs a view transition', async ({ page }) => {
    await page.addInitScript(() => {
      window.transitions = 0
      const start = document.startViewTransition
      if (start) document.startViewTransition = function (...args) { window.transitions += 1; return start.apply(this, args) }
    })
    await signIn(page)
    test.skip(!(await page.evaluate(() => 'startViewTransition' in document)), 'This browser has no view transitions.')
    const before = await page.evaluate(() => window.transitions)
    await sections(page).getByRole('link', { name: 'Library' }).click()
    await expect(page.getByRole('heading', { level: 1, name: 'Templates' })).toBeVisible()
    expect(await page.evaluate(() => window.transitions)).toBeGreaterThan(before)
  })
})
