import { expect, test } from '@playwright/test'

// The test API captures mail and requires verification, so these stand in for a server that does neither.
const serverSendsNoEmail = (page) => page.route('**/api/v1/features', (route) => route.fulfill({ json: { email_verification: false, sends_email: false } }))

test('signing up says why the address is not checked', async ({ page }) => {
  await serverSendsNoEmail(page)
  await page.goto('/register')
  const notice = page.getByRole('note')
  await expect(notice).toContainText('an independently developed prototype')
  await expect(notice).toContainText('email addresses are not verified')
  await expect(notice).toContainText('passwords cannot be reset')
})

test('a forgotten password is not promised a message that will never come', async ({ page }) => {
  await serverSendsNoEmail(page)
  await page.goto('/forgot-password')
  await expect(page.getByRole('note')).toContainText('Password reset is not available')
  await expect(page.getByRole('button', { name: 'Send reset instructions' })).toHaveCount(0)
  await expect(page.getByRole('link', { name: 'Back to sign in' })).toBeVisible()
})

test('a participant is not offered an email receipt that cannot be sent', async ({ page }) => {
  await serverSendsNoEmail(page)
  // Answered here, so that no response is added to the demo data other tests count.
  await page.route('**/api/v1/public/assessments/demo-feedback/submit', (route) => route.fulfill({ status: 201, json: { reference_code: 'NOTICE-TEST', receipt_available: true } }))
  await page.goto('/a/demo-feedback')
  await page.getByLabel('I understand and consent to participate').check()
  await page.getByRole('button', { name: 'Continue' }).click()
  await page.getByRole('radio').first().check()
  await page.getByRole('button', { name: 'Review answers' }).click()
  await page.getByRole('button', { name: 'Submit answers' }).click()
  await expect(page.getByText('NOTICE-TEST')).toBeVisible()
  await expect(page.getByRole('note')).toContainText('keep your reference code')
  await expect(page.getByRole('textbox', { name: 'Optional email receipt' })).toHaveCount(0)
})

test('a server that sends email shows no notice', async ({ page }) => {
  await page.route('**/api/v1/features', (route) => route.fulfill({ json: { email_verification: true, sends_email: true } }))
  const answered = page.waitForResponse('**/api/v1/features')
  await page.goto('/forgot-password')
  await answered
  await expect(page.getByRole('button', { name: 'Send reset instructions' })).toBeVisible()
  await expect(page.getByRole('note')).toHaveCount(0)
})
