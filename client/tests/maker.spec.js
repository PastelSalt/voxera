import { expect, test } from '@playwright/test'

test('the public footer says who made Voxera and links to them', async ({ page }) => {
  await page.goto('/')
  const footer = page.getByRole('contentinfo')
  await expect(footer.getByText('Made by')).toBeVisible()
  const link = footer.getByRole('link', { name: 'Moeko Works' })
  await expect(link).toHaveAttribute('href', 'https://moekoworks.vercel.app')
  await expect.poll(() => link.getByRole('img').evaluate((image) => image.naturalWidth)).toBeGreaterThan(0)
})
