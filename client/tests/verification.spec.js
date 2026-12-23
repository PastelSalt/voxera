import { expect, test } from '@playwright/test'

// The test API requires verification, so these stand in for a server that has it switched off.
test('with verification off, signing up leads to sign in and no email is promised', async ({ page }) => {
  await page.route('**/api/v1/auth/register', (route) => route.fulfill({ status: 202, json: { message: 'Sign in to continue.', verification_required: false } }))
  await page.goto('/register')
  await page.getByRole('textbox', { name: 'Full name' }).fill('New Creator')
  await page.getByRole('textbox', { name: 'Email' }).fill('new@example.test')
  await page.getByRole('textbox', { name: 'Password', exact: true }).fill('Sufficiently-strong-1')
  await page.getByRole('textbox', { name: 'Confirm password' }).fill('Sufficiently-strong-1')
  await page.getByRole('checkbox').check()
  await page.getByRole('button', { name: 'Create account' }).click()

  await expect(page.getByText('your account is ready')).toBeVisible()
  await expect(page.getByText('verification link')).toHaveCount(0)
  await expect(page.getByRole('link', { name: 'Sign in' })).toBeVisible()
})
