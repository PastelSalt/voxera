import { test, expect } from '@playwright/test'

const signIn = async (page) => {
  await page.goto('/login')
  await page.getByRole('textbox', { name: 'Email', exact: true }).fill('creator@demo.voxera.test')
  await page.locator('input[type=password]').fill('VoxeraDemo123!')
  await page.getByRole('button', { name: 'Sign In', exact: true }).click()
  await expect(page.getByRole('heading', { name: 'Creator dashboard' })).toBeVisible({ timeout: 30000 })
}
const icon = (locator) => locator.locator('svg[aria-hidden="true"]')

test('icons sit beside words on the bar, chips, buttons, question types and empty screens', async ({ page }) => {
  await signIn(page)
  const sections = page.getByRole('navigation', { name: 'Workspace' }).getByRole('link')
  await expect(sections).toHaveText(['Assessments', 'Library', 'Live', 'Organization'])
  await expect(icon(sections)).toHaveCount(4)

  await page.goto('/assessments')
  await expect(icon(page.locator('.MuiChip-root', { hasText: 'Draft' }).first())).toHaveCount(1)
  await expect(icon(page.locator('.MuiChip-root', { hasText: 'Fully anonymous' }).first())).toHaveCount(1)
  await expect(icon(page.getByRole('link', { name: 'Create assessment' }))).toHaveCount(1)

  await page.getByRole('link', { name: 'Course Review Draft' }).first().click()
  await page.getByRole('link', { name: 'Edit questions' }).first().click()
  await expect(icon(page.getByRole('button', { name: 'Publish', exact: true }))).toHaveCount(1)
  await page.getByRole('button', { name: 'Add question' }).first().click()
  await page.getByRole('combobox', { name: 'Question type' }).click()
  const types = page.getByRole('option')
  await expect(types).toHaveCount(17)
  await expect(icon(types)).toHaveCount(17)
  await page.keyboard.press('Escape')

  page.once('dialog', (dialog) => dialog.accept())
  await page.goto('/question-bank')
  await page.getByRole('textbox', { name: 'Search questions' }).fill('nothing called this')
  const empty = page.locator('main').getByText('No questions match your search').locator('..')
  await expect(icon(empty)).toHaveCount(1)
  await expect(empty.getByRole('button', { name: 'Clear search' })).toBeVisible()
})
