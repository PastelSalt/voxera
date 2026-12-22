import { test, expect } from '@playwright/test'
import AxeBuilder from '@axe-core/playwright'
const about = { controller_name: 'Demo Research Team', controller_contact: 'research@example.test', retention_days: 90 }
const login = async (page, email = 'creator@demo.voxera.test') => {
  await page.goto('/login')
  await page.getByRole('textbox', { name: 'Email', exact: true }).fill(email)
  await page.locator('input[type=password]').fill('VoxeraDemo123!')
  await page.getByRole('button', { name: 'Sign In', exact: true }).click()
  await expect(page.getByText('Creator Dashboard')).toBeVisible()
}
test('session reload and logout', async ({ page }) => {
  await login(page)
  await page.reload()
  await expect(page.getByText('Creator Dashboard')).toBeVisible()
  await page.getByRole('button', { name: 'Account menu' }).click()
  await page.getByRole('menuitem', { name: 'Sign out' }).click()
  await expect(page).toHaveURL(/\/(login|$)/)
  await page.goto('/assessments')
  await expect(page).toHaveURL(/\/login/)
})
test('create, publish and submit an accountless assessment', async ({ page, context }) => {
  await login(page)
  await page.goto('/assessments/new')
  const title = 'Browser assessment ' + Date.now()
  await page.getByRole('textbox', { name: 'Title', exact: true }).fill(title)
  await page.getByRole('button', { name: 'Create draft' }).click()
  await expect(page.getByText('Assessment Builder')).toBeVisible()
  await page.getByRole('button', { name: 'Settings', exact: true }).click()
  await page.getByLabel('Consent notice').fill('I consent to this feedback being collected.')
  await page.getByLabel('Who is asking').fill(about.controller_name)
  await page.getByLabel('Contact for participants').fill(about.controller_contact)
  await page.getByLabel('Days to keep answers').fill(String(about.retention_days))
  await page.getByRole('button', { name: 'Form', exact: true }).click()
  await page.getByRole('button', { name: 'Add question' }).click()
  await page.getByRole('textbox', { name: 'Question', exact: true }).fill('How clear was it?')
  await page.getByRole('button', { name: 'Publish', exact: true }).click()
  await expect(page.getByText('Assessment published or scheduled.')).toBeVisible()
  const id = new URL(page.url()).pathname.split('/')[2]
  const token = await page.evaluate(() => sessionStorage.getItem('voxera.access-token'))
  const response = await context.request.get('/api/v1/assessments/' + id, { headers: { Authorization: 'Bearer ' + token } })
  const assessment = await response.json()
  const participant = await context.newPage()
  await participant.goto('/a/' + assessment.slug)
  await expect(participant.getByRole('heading', { name: 'About your data' })).toBeVisible()
  await expect(participant.getByText(about.controller_contact)).toBeVisible()
  await participant.getByLabel('I understand and consent to participate').check()
  await participant.getByRole('button', { name: 'Continue' }).click()
  await participant.getByLabel('Option 1').check()
  await participant.getByRole('button', { name: 'Review answers' }).click()
  await participant.getByRole('button', { name: 'Submit answers' }).click()
  await expect(participant.getByText(/Reference:/)).toBeVisible()
  await page.goto('/assessments/' + id + '/results')
  await expect(page.getByRole('group', { name: 'Accepted responses: 1' })).toBeVisible()
  await expect(page.getByText(/appear after the assessment closes/)).toBeVisible()
  await participant.close()
})
test('creator cannot open admin data', async ({ page }) => {
  await login(page)
  await page.goto('/admin/overview')
  await expect(page).toHaveURL(/\/forbidden/)
})
test('responsive public entry points', async ({ page }) => {
  for (const width of [390, 768, 1366, 1920]) {
    await page.setViewportSize({ width, height: 900 })
    await page.goto('/participate')
    await expect(page.getByLabel('Assessment code or link')).toBeVisible()
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBeTruthy()
  }
})

test('restricted submission retries without creating a duplicate', async ({ page }) => {
  await login(page)
  const token = await page.evaluate(() => sessionStorage.getItem('voxera.access-token'))
  const headers = { Authorization: 'Bearer ' + token, Accept: 'application/json' }
  const create = await page.request.post('/api/v1/assessments', { headers, data: {
    title: 'Restricted retry ' + Date.now(), participation_mode: 'anonymous_visible_membership',
  } })
  expect(create.ok()).toBeTruthy()
  let item = await create.json()
  const root = '/api/v1/assessments/' + item.id
  item = await (await page.request.get(root, { headers })).json()
  const update = await page.request.patch(root, { headers, data: { version: item.version, configuration: { ...about, consent_notice: 'Feedback is collected.' } } })
  expect(update.ok()).toBeTruthy()
  item = await update.json()
  const sections = await page.request.put(root + '/sections', { headers, data: { version: item.version, sections: [
    { title: 'Feedback', questions: [{ id: 'q1', title: 'Comment', question_type: 'short_answer', required: true }] },
  ] } })
  expect(sections.ok()).toBeTruthy()
  expect((await page.request.post(root + '/publish', { headers })).ok()).toBeTruthy()
  const invitations = await page.request.post(root + '/memberships', { headers, data: {
    memberships: [{ participant_identifier: 'test-participant' }],
  } })
  expect(invitations.ok()).toBeTruthy()
  const code = (await invitations.json()).invitations[0].credential_code
  await page.goto('/a/' + item.slug)
  await page.getByRole('checkbox', { name: /consent to participate/ }).check()
  await page.getByRole('button', { name: 'Continue' }).click()
  await page.getByRole('textbox', { name: 'Invitation code' }).fill(code)
  await page.getByRole('button', { name: 'Verify and continue' }).click()
  await page.getByRole('textbox', { name: 'Comment' }).fill('Useful session')
  await page.getByRole('button', { name: 'Review answers' }).click()
  let first = true
  await page.route('**/public/assessments/*/submit', async (route) => {
    if (first) {
      first = false
      const response = await route.fetch()
      expect(response.status()).toBe(201)
      await route.abort('failed')
    } else await route.continue()
  })
  await page.getByRole('button', { name: 'Submit answers' }).click()
  await expect(page.getByRole('alert').filter({ hasText: /Retry/ })).toBeVisible()
  await page.getByRole('button', { name: 'Submit answers' }).click()
  await expect(page.getByText(/Reference:/)).toBeVisible()
  const analytics = await page.request.get(root + '/analytics', { headers })
  expect((await analytics.json()).accepted_responses_count).toBe(1)
})
test('unsent answers survive a reload and a replaced invitation code', async ({ page, context }) => {
  await login(page)
  const token = await page.evaluate(() => sessionStorage.getItem('voxera.access-token'))
  const headers = { Authorization: 'Bearer ' + token, Accept: 'application/json' }
  let item = await (await page.request.post('/api/v1/assessments', { headers, data: {
    title: 'Kept answers ' + Date.now(), participation_mode: 'anonymous_visible_membership',
  } })).json()
  const root = '/api/v1/assessments/' + item.id
  item = await (await page.request.patch(root, { headers, data: { version: 1, configuration: { ...about, consent_notice: 'Feedback is collected.' } } })).json()
  await page.request.put(root + '/sections', { headers, data: { version: item.version, sections: [
    { title: 'Feedback', questions: [{ id: 'q1', title: 'Comment', question_type: 'short_answer', required: true }] },
  ] } })
  expect((await page.request.post(root + '/publish', { headers })).ok()).toBeTruthy()
  const issued = await (await page.request.post(root + '/memberships', { headers, data: {
    memberships: [{ participant_identifier: 'returning-participant' }],
  } })).json()

  const participant = await context.newPage()
  const verify = async (code) => {
    await participant.getByRole('textbox', { name: 'Invitation code' }).fill(code)
    await participant.getByRole('button', { name: 'Verify and continue' }).click()
  }
  await participant.goto('/a/' + item.slug)
  await participant.getByRole('checkbox', { name: /consent to participate/ }).check()
  await participant.getByRole('button', { name: 'Continue' }).click()
  await verify(issued.invitations[0].credential_code)
  await participant.getByRole('textbox', { name: 'Comment' }).fill('Kept through a reload')
  await participant.reload()
  await expect(participant.getByRole('textbox', { name: 'Comment' })).toHaveValue('Kept through a reload')

  // The organiser replaces the code while the participant is still answering.
  await page.goto('/assessments/' + item.id + '/participants')
  await page.getByRole('button', { name: 'New code' }).click()
  const replacement = await page.getByRole('textbox', { name: 'Invitation code' }).inputValue()
  await participant.getByRole('button', { name: 'Review answers' }).click()
  await participant.getByRole('button', { name: 'Submit answers' }).click()
  await expect(participant.getByRole('alert').filter({ hasText: 'Your answers are kept' })).toBeVisible()
  await participant.getByRole('button', { name: 'Verify invitation again' }).click()
  await verify(replacement)
  await expect(participant.getByRole('textbox', { name: 'Comment' })).toHaveValue('Kept through a reload')
  await participant.getByRole('button', { name: 'Review answers' }).click()
  await participant.getByRole('button', { name: 'Submit answers' }).click()
  await expect(participant.getByText(/Reference:/)).toBeVisible()
  await page.reload()
  await expect(page.getByRole('listitem').filter({ hasText: 'returning-participant' })).toContainText('Submitted')
  await participant.close()
})
test('browser encryption rejects tampering', async ({ page }) => {
  await page.goto('/participate')
  const result = await page.evaluate(async () => {
    const cryptoService = await import('/src/services/cryptoService.js')
    const backup = await cryptoService.createKeyBackup('a long browser passphrase')
    const key = await cryptoService.unlockBackup(backup.encrypted_private_key_blob, 'a long browser passphrase', backup.public_key_b64)
    const envelope = await cryptoService.encryptAnswers({ q: 'answer' }, backup.public_key_b64, 2)
    const plain = await cryptoService.decryptAnswers(envelope, key, 2)
    let rejected = false
    try { await cryptoService.decryptAnswers({ ...envelope, auth_tag: btoa('0'.repeat(16)) }, key, 2) } catch { rejected = true }
    return { plain, rejected }
  })
  expect(result).toEqual({ plain: { q: 'answer' }, rejected: true })
})
test('admin overview and live participant entry', async ({ page }) => {
  await login(page, 'admin@demo.voxera.test')
  await page.goto('/admin/overview')
  await expect(page.getByRole('heading', { name: 'Platform admin' })).toBeVisible()
  await expect(page.getByRole('tab', { name: 'Overview', selected: true })).toBeVisible()
  await page.goto('/l/DEMR23')
  await expect(page.getByText('Conference Live Poll')).toBeVisible()
})


test('keyboard navigation and network recovery', async ({ page }) => {
  await page.goto('/participate')
  const field = page.getByRole('textbox', { name: 'Assessment code or link' })
  await field.focus()
  await page.keyboard.press('Tab')
  await expect(page.getByRole('button', { name: 'Continue to assessment' })).toBeFocused()
  await login(page)
  await page.route('**/api/v1/auth/me', (route) => route.abort('failed'))
  await page.reload()
  await expect(page.getByText('The service is unavailable. Your session has not been cleared.')).toBeVisible()
  await page.unroute('**/api/v1/auth/me')
  await page.getByRole('button', { name: 'Retry' }).click()
  await expect(page.getByText('Creator Dashboard')).toBeVisible()
  await page.setViewportSize({ width: 390, height: 844 })
  await page.getByRole('button', { name: 'Open workspace navigation' }).click()
  await page.getByRole('link', { name: 'My Assessments' }).click()
  await expect(page.getByRole('textbox', { name: 'Search assessments' })).toBeVisible()
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBeTruthy()
})

test('registering asks for an email check, then the new account can sign in', async ({ page }) => {
  const email = 'new-' + Date.now() + '@example.test'
  await page.goto('/register')
  await page.getByRole('textbox', { name: 'Full name' }).fill('New Creator')
  await page.getByRole('textbox', { name: 'Email' }).fill(email)
  await page.getByRole('textbox', { name: 'Password', exact: true }).fill('FreshPassword123!')
  await page.getByRole('textbox', { name: 'Confirm password' }).fill('FreshPassword123!')
  await page.getByRole('checkbox').check()
  await page.getByRole('button', { name: 'Create account' }).click()
  await expect(page.getByRole('heading', { name: 'Check your email' })).toBeVisible()
  await page.getByRole('link', { name: 'Sign in' }).click()
  await page.getByRole('textbox', { name: 'Email', exact: true }).fill(email)
  await page.locator('input[type=password]').fill('FreshPassword123!')
  await page.getByRole('button', { name: 'Sign In', exact: true }).click()
  await expect(page).not.toHaveURL(/\/login/)
})

test('an uploaded file can be downloaded after closing, and lists replace typed IDs', async ({ page, context }) => {
  await login(page)
  const token = await page.evaluate(() => sessionStorage.getItem('voxera.access-token'))
  const headers = { Authorization: 'Bearer ' + token, Accept: 'application/json' }
  const title = 'Evidence ' + Date.now()
  let item = await (await page.request.post('/api/v1/assessments', { headers, data: { title, participation_mode: 'fully_anonymous' } })).json()
  const root = '/api/v1/assessments/' + item.id
  item = await (await page.request.patch(root, { headers, data: { version: 1, configuration: { ...about, consent_notice: 'Files are collected.', min_group_size: 3, comment_min_group_size: 3 } } })).json()
  await page.request.put(root + '/sections', { headers, data: { version: item.version, sections: [
    { title: 'Evidence', questions: [{ id: 'q1', title: 'Attach a photo', question_type: 'file_attachment', required: true }] },
  ] } })
  item = await (await page.request.post(root + '/publish', { headers })).json()

  // Uploads open once three people have answered, each in a new tab.
  for (let person = 0; person < 3; person += 1) {
    const participant = await context.newPage()
    await participant.goto('/a/' + item.slug)
    await participant.getByRole('checkbox', { name: /consent to participate/ }).check()
    await participant.getByRole('button', { name: 'Continue' }).click()
    await participant.getByLabel('Attach a photo').setInputFiles({ name: 'photo.png', mimeType: 'image/png',
      buffer: Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR4nGP4z8DwHwAFAAH/iZk9HQAAAABJRU5ErkJggg==', 'base64') })
    await expect(participant.getByRole('button', { name: 'Remove file 1' })).toBeVisible()
    await participant.getByRole('button', { name: 'Review answers' }).click()
    await participant.getByRole('button', { name: 'Submit answers' }).click()
    await expect(participant.getByText(/Reference:/)).toBeVisible()
    await participant.close()
  }
  expect((await page.request.post(root + '/close', { headers })).ok()).toBeTruthy()

  await page.goto('/assessments/' + item.id + '/results')
  await page.getByRole('button', { name: 'View responses' }).click()
  const downloading = page.waitForEvent('download')
  await page.getByRole('button', { name: /^Download file-.*\.png$/ }).first().click()
  expect((await downloading).suggestedFilename()).toMatch(/\.png$/)

  await page.goto('/reports')
  await page.getByRole('combobox', { name: 'Assessment' }).fill(title)
  await page.getByRole('option', { name: title }).click()
  await page.getByRole('button', { name: 'Queue report' }).click()
  await expect(page.getByRole('listitem').filter({ hasText: 'CSV report' })).toContainText('Ready')

  await page.goto('/organization')
  const name = 'Faculty ' + Date.now()
  await page.getByRole('button', { name: 'New organization' }).click()
  await page.getByRole('textbox', { name: 'New organization name' }).fill(name)
  await page.getByRole('button', { name: 'Create organization' }).click()
  await expect(page.getByRole('combobox', { name: /Your organizations/ })).toContainText(name)
})


test('builder menus make a grid, a declinable number and a follow-up that participants can answer', async ({ page, context }) => {
  await login(page)
  await page.goto('/assessments/new')
  await page.getByRole('textbox', { name: 'Title', exact: true }).fill('Menu assessment ' + Date.now())
  await page.getByRole('button', { name: 'Create draft' }).click()
  await page.getByRole('button', { name: 'Settings', exact: true }).click()
  await page.getByLabel('Consent notice').fill('Feedback is collected.')
  await page.getByLabel('Who is asking').fill(about.controller_name)
  await page.getByLabel('Contact for participants').fill(about.controller_contact)
  await page.getByLabel('Days to keep answers').fill(String(about.retention_days))
  await page.getByRole('button', { name: /^Privacy/ }).click()
  await page.getByLabel('Minimum group size').fill('3')
  await page.getByRole('button', { name: 'Form', exact: true }).click()
  // A new question opens for editing, with its settings beside it.
  const add = async (type, title) => {
    await page.getByRole('button', { name: 'Add question' }).click()
    await page.getByRole('combobox', { name: 'Question type' }).click()
    await page.getByRole('option', { name: type, exact: true }).click()
    await page.getByRole('textbox', { name: 'Question', exact: true }).fill(title)
  }
  const choose = async (label, option) => {
    // A select is named by its label followed by what it shows.
    await page.getByRole('combobox', { name: new RegExp('^' + label + '(?! format)') }).click()
    await page.getByRole('option', { name: option }).click()
  }

  await add('Yes, no or N/A', 'Did you attend?')
  await add('Number', 'How many sessions did you join?')
  await page.getByLabel('Lowest allowed').fill('0')
  await page.getByLabel('Whole numbers only').check()
  await choose('Let people decline', 'Offer "I prefer not to answer"')
  await add('Grid', 'Rate the day')
  await page.getByRole('textbox', { name: 'Rows, one per line' }).fill('Pace\nRoom')
  await add('Short answer', 'Why not?')
  await page.getByLabel('Required', { exact: true }).uncheck()
  await choose('Show this question', /Only when 1\. Did you attend\?/)
  await choose('Answer', 'No')
  await expect(page.getByText('Shown only when question 1 is No.')).toBeVisible()
  // Reordering by keyboard: move the follow-up up and back, keeping its rule.
  await page.getByRole('button', { name: 'Move up' }).press('Enter')
  await expect(page.getByText('Question 3, Short answer')).toBeVisible()
  await page.getByRole('button', { name: 'Move down' }).press('Enter')
  await expect(page.getByText('Question 4, Short answer')).toBeVisible()
  await page.getByRole('button', { name: 'Edit question 2: How many sessions did you join?' }).press('Enter')
  await expect(page.getByRole('textbox', { name: 'Question', exact: true })).toBeFocused()
  await page.getByRole('button', { name: 'Publish', exact: true }).click()
  await expect(page.getByText('Assessment published or scheduled.')).toBeVisible()

  const id = new URL(page.url()).pathname.split('/')[2]
  const headers = { Authorization: 'Bearer ' + await page.evaluate(() => sessionStorage.getItem('voxera.access-token')), Accept: 'application/json' }
  const assessment = await (await context.request.get('/api/v1/assessments/' + id, { headers })).json()
  const participant = await context.newPage()
  await participant.goto('/a/' + assessment.slug)
  await participant.getByLabel('I understand and consent to participate').check()
  await participant.getByRole('button', { name: 'Continue' }).click()
  const next = () => participant.getByRole('button', { name: 'Continue' }).click()
  const attended = participant.getByRole('radiogroup', { name: 'Did you attend?' })
  const followUp = participant.getByRole('textbox', { name: 'Why not?' })
  // Saying no adds the follow-up to the questions still to come.
  await attended.getByLabel('Yes').check()
  await expect(participant.getByText('Question 1 of 3')).toBeVisible()
  await attended.getByLabel('No', { exact: true }).check()
  await expect(participant.getByText('Question 1 of 4')).toBeVisible()
  await next()
  const sessions = participant.getByRole('textbox', { name: 'How many sessions did you join?' })
  await sessions.fill('2.5')
  await next()
  await expect(participant.getByRole('alert')).toHaveText('How many sessions did you join?: enter a whole number.')
  await participant.getByLabel('I prefer not to answer').check()
  await expect(sessions).toBeDisabled()
  await next()
  await participant.getByRole('radiogroup', { name: 'Rate the day: Pace' }).getByLabel('Good').check()
  await next()
  await expect(participant.getByRole('alert')).toHaveText('Answer the required question: Rate the day')
  await participant.getByRole('radiogroup', { name: 'Rate the day: Room' }).getByLabel('Poor').check()
  const { violations } = await new AxeBuilder({ page: participant }).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa']).analyze()
  expect(violations.filter((v) => ['serious', 'critical'].includes(v.impact))).toEqual([])
  await next()
  await expect(followUp).toBeVisible()
  await expect(participant.getByText('(optional)')).toBeVisible()
  await participant.getByRole('button', { name: 'Review answers' }).click()
  await expect(participant.getByText('Pace: Good; Room: Poor')).toBeVisible()
  await expect(participant.getByText('I prefer not to answer')).toBeVisible()
  // Changing one answer from the review leads straight back to it.
  await participant.getByRole('button', { name: 'Change answer: Rate the day' }).click()
  await participant.getByRole('radiogroup', { name: 'Rate the day: Room' }).getByLabel('Poor').check()
  await participant.getByRole('button', { name: 'Review answers' }).click()
  await participant.getByRole('button', { name: 'Submit answers' }).click()
  await expect(participant.getByText(/Reference:/)).toBeVisible()
  await participant.close()

  const [attendedId, sessionsId, gridId] = assessment.sections[0].questions.map((q) => q.id)
  for (const count of [3, 5]) {
    const sent = await context.request.post('/api/v1/public/assessments/' + assessment.slug + '/submit', {
      headers: { Accept: 'application/json', 'Idempotency-Key': crypto.randomUUID() },
      data: { answers: { [attendedId]: 'yes', [sessionsId]: count, [gridId]: { Pace: 'Good', Room: 'Fair' } } },
    })
    expect(sent.status()).toBe(201)
  }
  expect((await context.request.post('/api/v1/assessments/' + id + '/close', { headers })).ok()).toBeTruthy()
  await page.goto('/assessments/' + id + '/results')
  await expect(page.getByText('Average 4 from 2 answers')).toBeVisible()
  await expect(page.getByText('1 answered "I prefer not to answer".')).toBeVisible()
  await expect(page.getByRole('heading', { name: 'Rate the day' })).toBeVisible()
  await expect(page.getByText('Pace: Poor 0 (0%)')).toBeAttached()
})
