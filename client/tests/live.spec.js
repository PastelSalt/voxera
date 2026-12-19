import { test, expect } from '@playwright/test'

test('private Reverb subscription falls back to ETag polling', async ({ page }) => {
  test.setTimeout(90000)
  await page.goto('/login')
  await page.getByRole('textbox', { name: 'Email' }).fill('creator@demo.voxera.test')
  await page.locator('input[type=password]').fill('VoxeraDemo123!')
  await page.getByRole('button', { name: 'Sign In', exact: true }).click()
  await expect(page.getByText('Creator Dashboard')).toBeVisible()
  const token = await page.evaluate(() => sessionStorage.getItem('voxera.access-token'))
  const headers = { Authorization: 'Bearer ' + token, Accept: 'application/json' }
  const events = await (await page.request.get('/api/v1/events', { headers })).json()
  const event = events.data.find((e) => e.title === 'Demo Conference')
  const sessions = await (await page.request.get('/api/v1/events/' + event.id + '/sessions', { headers })).json()
  const session = sessions.find((s) => s.code === 'DEMR23')
  const sockets = []
  let blocked = false, polls = 0
  await page.routeWebSocket('**/app/**', (socket) => {
    if (blocked) { socket.close(); return }
    sockets.push(socket)
    socket.connectToServer()
  })
  page.on('request', (request) => { if (request.url().includes('/sessions/' + session.id + '/state')) polls++ })
  await page.goto('/live/' + session.id)
  await expect(page.getByText('Connected to live updates')).toBeVisible({ timeout: 30000 })
  const before = polls
  blocked = true
  for (const socket of sockets) await socket.close()
  await expect(page.getByText('Polling for updates')).toBeVisible()
  await expect.poll(() => polls, { timeout: 35000 }).toBeGreaterThan(before)
})
