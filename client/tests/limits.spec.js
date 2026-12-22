import { expect, test } from '@playwright/test'

test('the legal pages say what has not been checked and what cannot be promised', async ({ page }) => {
  await page.goto('/privacy')
  await expect(page.getByRole('heading', { name: 'What we cannot promise' })).toBeVisible()
  await expect(page.getByText('has had no independent security review or legal review')).toBeVisible()
  await expect(page.getByText('sits in the creator’s sent mail')).toBeVisible()

  await page.goto('/terms')
  await expect(page.getByRole('heading', { name: 'Limits of the service' })).toBeVisible()
  await expect(page.getByText('could put someone in danger')).toBeVisible()
  await expect(page.getByText('has not been tested under heavy use')).toBeVisible()

  await page.goto('/privacy-architecture')
  await expect(page.getByText('has not had an independent security review')).toBeVisible()
})
