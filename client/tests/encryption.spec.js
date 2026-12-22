import { test, expect } from '@playwright/test'

test('encrypted responses remain decryptable after key rotation', async ({ page }) => {
  await page.goto('/login')
  await page.getByRole('textbox', { name: 'Email' }).fill('creator@demo.voxera.test')
  await page.locator('input[type=password]').fill('VoxeraDemo123!')
  await page.getByRole('button', { name: 'Sign In', exact: true }).click()
  await expect(page.getByText('Creator Dashboard')).toBeVisible()
  const token = await page.evaluate(() => sessionStorage.getItem('voxera.access-token'))
  const headers = { Authorization: 'Bearer ' + token, Accept: 'application/json' }
  const makeBackup = () => page.evaluate(async () => {
    const { createKeyBackup } = await import('/src/services/cryptoService.js')
    return createKeyBackup('a long browser passphrase')
  })
  const first = await makeBackup()
  const key = await page.request.post('/api/v1/settings/keys', { headers, data: { ...first, current_password: 'VoxeraDemo123!' } })
  expect(key.ok()).toBeTruthy()
  const version = (await key.json()).key.key_version
  const created = await page.request.post('/api/v1/assessments', { headers, data: {
    title: 'Encrypted journey ' + Date.now(), participation_mode: 'fully_anonymous',
  } })
  expect(created.ok()).toBeTruthy()
  let item = await created.json()
  const root = '/api/v1/assessments/' + item.id
  item = await (await page.request.get(root, { headers })).json()
  const update = await page.request.patch(root, { headers, data: { version: item.version, configuration: {
    controller_name: 'Demo Research Team', controller_contact: 'research@example.test', retention_days: 90,
    consent_notice: 'Your feedback will be encrypted.', e2ee_enabled: true, min_group_size: 3, comment_min_group_size: 3,
  } } })
  expect(update.ok()).toBeTruthy()
  item = await update.json()
  expect((await page.request.put(root + '/sections', { headers, data: { version: item.version, sections: [
    { title: 'Feedback', questions: [{ id: 'q1', title: 'What did you learn?', question_type: 'short_answer', required: true }] },
  ] } })).ok()).toBeTruthy()
  expect((await page.request.post(root + '/publish', { headers })).ok()).toBeTruthy()
  // Three people answer, each in a new tab, because that is the smallest group whose answers are shown.
  for (let person = 0; person < 3; person += 1) {
    const participant = await page.context().newPage()
    await participant.goto('/a/' + item.slug)
    await participant.getByRole('checkbox', { name: /consent to participate/ }).check()
    await participant.getByRole('button', { name: 'Continue' }).click()
    await participant.getByRole('textbox', { name: 'What did you learn?' }).fill('Private answer')
    await participant.getByRole('button', { name: 'Review answers' }).click()
    await participant.getByRole('button', { name: 'Submit answers' }).click()
    await expect(participant.getByText(/Reference:/)).toBeVisible()
    await participant.close()
  }
  const rotated = await page.request.post('/api/v1/settings/keys', { headers, data: { ...await makeBackup(), current_password: 'VoxeraDemo123!' } })
  expect(rotated.ok()).toBeTruthy()
  // Results are released after closing.
  expect((await page.request.post(root + '/close', { headers })).ok()).toBeTruthy()
  const rows = await (await page.request.get(root + '/responses', { headers })).json()
  expect(rows.data[0].is_encrypted).toBeTruthy()
  expect(JSON.stringify(rows)).not.toContain('Private answer')
  await page.goto('/assessments/' + item.id + '/results')
  await page.getByRole('button', { name: 'View responses' }).click()
  await page.getByLabel('Backup passphrase').fill('a long browser passphrase')
  await page.getByRole('button', { name: 'Unlock version ' + version }).click()
  await expect(page.getByLabel('Backup passphrase')).toHaveValue('')
  await page.getByRole('button', { name: 'Decrypt this page' }).click()
  await expect(page.getByText(/Private answer/)).toHaveCount(3)
})
