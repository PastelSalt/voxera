import { test, expect } from '@playwright/test'

test('the demo can be tried from the front page with no server behind it', async ({ page }) => {
  const asked = []
  await page.route((url) => url.pathname.startsWith('/api/'), (route) => { asked.push(route.request().url()); return route.abort() })
  // A laptop window, shorter than the ballot is tall.
  await page.setViewportSize({ width: 1366, height: 700 })
  await page.goto('/')
  await page.getByRole('link', { name: 'Try the demo' }).click()
  await expect(page.getByRole('heading', { level: 1, name: 'Try Voxera with a sample survey' })).toBeVisible()
  await expect(page.getByText('Nothing you choose here is sent or kept.')).toBeVisible()

  // The first question is there at once, with no consent step in front of it.
  await expect(page.getByText('Question 1 of 4')).toBeVisible()
  // Inside a page the button follows the answers; held to the window's edge it would cover them.
  const last = await page.locator('label').filter({ hasText: '5, Very useful' }).boundingBox()
  const onward = await page.getByRole('button', { name: 'Continue' }).boundingBox()
  expect(onward.y).toBeGreaterThanOrEqual(last.y + last.height)
  await page.getByRole('radio', { name: '4', exact: true }).check()
  await page.getByRole('button', { name: 'Continue' }).click()
  await page.getByRole('radio', { name: 'Group work' }).check()
  await page.getByRole('button', { name: 'Continue' }).click()
  for (const row of ['Venue', 'Schedule']) await page.getByRole('radiogroup', { name: new RegExp(row) }).getByRole('radio', { name: 'Good' }).check()
  await page.getByRole('button', { name: 'Continue' }).click()
  // Answering no reveals one more question.
  await page.getByRole('radio', { name: 'No', exact: true }).check()
  await page.getByRole('button', { name: 'Continue' }).click()
  await expect(page.getByText('Question 5 of 5')).toBeVisible()
  await page.getByRole('button', { name: 'Finish sample' }).click()
  await expect(page.getByText('Sent', { exact: true })).toBeVisible()
  await expect(page.getByText('This was a sample, so nothing was sent or kept.')).toBeVisible()
  await page.getByRole('button', { name: 'Answer again' }).click()
  await expect(page.getByText('Question 1 of 4')).toBeVisible()

  await expect(page.getByRole('heading', { level: 2, name: 'Sample results' })).toBeVisible()
  await expect(page.getByRole('heading', { level: 2, name: 'What the organiser can see' })).toBeVisible()
  expect(await page.locator('body').innerText()).not.toMatch(/absolute|complete(ly)? anonym/i)
  expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0)
  expect(asked).toEqual([])
})

test('a new creator sees what to do first and can put the list away', async ({ page }) => {
  await page.route((url) => url.pathname === '/api/v1/assessments', (route) => route.fulfill({ json: { data: [], summary: { total: 0, responses: 0 } } }))
  await page.goto('/login')
  await page.getByRole('textbox', { name: 'Email', exact: true }).fill('creator@demo.voxera.test')
  await page.locator('input[type=password]').fill('VoxeraDemo123!')
  await page.getByRole('button', { name: 'Sign In', exact: true }).click()
  const list = page.getByRole('list', { name: 'Getting started' })
  await expect(list.getByRole('listitem')).toHaveCount(4, { timeout: 30000 })
  await expect(list.getByText('Done')).toHaveCount(0)
  await page.getByRole('button', { name: 'Hide these steps' }).click()
  await expect(list).toHaveCount(0)
  await page.reload()
  await expect(page.getByRole('heading', { name: 'Creator dashboard' })).toBeVisible()
  await expect(page.getByText('No assessments yet')).toBeVisible()
  await expect(list).toHaveCount(0)
})
