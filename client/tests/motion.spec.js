import { test, expect } from '@playwright/test'

const signIn = async (page) => {
  await page.goto('/login')
  await page.getByRole('textbox', { name: 'Email', exact: true }).fill('creator@demo.voxera.test')
  await page.locator('input[type=password]').fill('VoxeraDemo123!')
  await page.getByRole('button', { name: 'Sign In', exact: true }).click()
  await expect(page.getByRole('heading', { name: 'Creator dashboard' })).toBeVisible({ timeout: 30000 })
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

test.describe('with motion', () => {
  test.use({ contextOptions: { reducedMotion: 'no-preference' } })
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
