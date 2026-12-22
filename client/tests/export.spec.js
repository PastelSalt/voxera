import { readFile } from 'node:fs/promises'
import { expect, test } from '@playwright/test'

test('a creator downloads their account data as a file', async ({ page }) => {
  await page.goto('/login')
  await page.getByRole('textbox', { name: 'Email', exact: true }).fill('creator@demo.voxera.test')
  await page.locator('input[type=password]').fill('VoxeraDemo123!')
  await page.getByRole('button', { name: 'Sign In', exact: true }).click()
  await expect(page.getByRole('heading', { name: 'Creator dashboard' })).toBeVisible({ timeout: 30000 })
  await page.goto('/settings/profile')
  await expect(page.getByText('Answers are not in it')).toBeVisible()

  const download = page.waitForEvent('download')
  await page.getByRole('button', { name: 'Download my data' }).click()
  const file = await download

  expect(file.suggestedFilename()).toMatch(/^voxera-account-\d{4}-\d{2}-\d{2}\.json$/)
  const data = JSON.parse(await readFile(await file.path(), 'utf8'))
  expect(data.account.email).toBe('creator@demo.voxera.test')
  expect(data.assessments.length).toBeGreaterThan(0)
  await expect(page.getByText('Your data was downloaded.')).toBeVisible()
})
