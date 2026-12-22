import { test, expect } from '@playwright/test'

const signIn = async (page) => {
  await page.goto('/login')
  await page.getByRole('textbox', { name: 'Email', exact: true }).fill('creator@demo.voxera.test')
  await page.locator('input[type=password]').fill('VoxeraDemo123!')
  await page.getByRole('button', { name: 'Sign In', exact: true }).click()
  await expect(page.getByRole('heading', { name: 'Creator dashboard' })).toBeVisible({ timeout: 30000 })
}

test('copying a link says so, once', async ({ page }) => {
  await page.addInitScript(() => Object.defineProperty(navigator, 'clipboard', { value: { writeText: async () => {} } }))
  await signIn(page)
  await page.goto('/assessments')
  await page.getByRole('link', { name: 'Workshop Feedback' }).first().click()
  // A tab, not a link: the list behind still has its own Share links until the assessment page is in.
  await page.getByRole('tab', { name: 'Share' }).click()
  await expect(page.getByRole('textbox', { name: 'Participant link' })).toHaveValue(/\/a\/demo-feedback$/)
  await page.getByRole('button', { name: 'Copy', exact: true }).click()
  await expect(page.getByRole('status').filter({ hasText: 'Participant link copied.' })).toHaveCount(1)
  await expect(page.getByText(/copied/i)).toHaveCount(1)
})

test('pressing create twice makes one event', async ({ page }) => {
  await signIn(page)
  let posts = 0
  await page.route('**/api/v1/events', async (route) => {
    if (route.request().method() !== 'POST') return route.continue()
    posts += 1
    await new Promise((resolve) => setTimeout(resolve, 800))
    await route.continue()
  })
  await page.goto('/events')
  await page.getByRole('button', { name: 'New event' }).click()
  const title = page.getByRole('textbox', { name: 'Title' })
  await title.fill('Pressed twice ' + Date.now())
  await title.press('Enter')
  await title.press('Enter')
  await expect(page.getByRole('status').filter({ hasText: 'Event created.' })).toBeVisible()
  expect(posts).toBe(1)
})
