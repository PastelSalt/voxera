import { expect, test } from '@playwright/test'

async function signIn(page) {
  await page.goto('/login')
  await page.getByRole('textbox', { name: 'Email', exact: true }).fill('creator@demo.voxera.test')
  await page.locator('input[type=password]').fill('VoxeraDemo123!')
  await page.getByRole('button', { name: 'Sign In', exact: true }).click()
  await expect(page.getByRole('heading', { name: 'Creator dashboard' })).toBeVisible({ timeout: 30000 })
}

async function open(page, title) {
  await page.goto('/assessments')
  await page.getByRole('link', { name: title, exact: true }).click()
  // The assessment's own tabs show once its page has replaced the list.
  await expect(page.getByRole('tab', { name: 'Participants' })).toBeVisible()
}

test('invitations open in the creator’s own email with the message written', async ({ page }) => {
  await signIn(page)
  await open(page, 'Course Review Draft')
  await page.getByRole('tab', { name: 'Participants' }).click()
  // Each browser runs against the same database, so the address is new every time.
  const address = 'ana-' + Date.now() + '@example.edu'
  await page.getByRole('textbox', { name: /one per line/ }).fill(address)
  await page.getByRole('button', { name: 'Issue invitations' }).click()
  const code = await page.getByRole('textbox', { name: 'Invitation code for ' + address }).inputValue()
  const href = await page.getByRole('link', { name: 'Write email to ' + address }).getAttribute('href')
  expect(href).toContain('mailto:' + address + '?subject=')
  await expect(page.getByRole('link', { name: 'Write email to ' + address })).toHaveText('Write email')
  expect(decodeURIComponent(href)).toContain('Your code: ' + code)
  await expect(page.getByText('Voxera sends nothing')).toBeVisible()
})

test('an open survey can be shared by email from the creator’s own app', async ({ page }) => {
  await signIn(page)
  await open(page, 'Workshop Feedback')
  await page.getByRole('tab', { name: 'Share' }).click()
  const href = await page.getByRole('link', { name: 'Invite by email' }).getAttribute('href')
  expect(href).toContain('mailto:?subject=')
  expect(decodeURIComponent(href)).toContain('/a/demo-feedback')
})
