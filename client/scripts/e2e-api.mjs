import { mkdtempSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join, resolve } from 'node:path'
import { randomBytes } from 'node:crypto'
import { spawn, spawnSync } from 'node:child_process'
import { connect, createServer } from 'node:net'

const dir = mkdtempSync(join(tmpdir(), 'voxera-e2e-'))
const database = join(dir, 'test.sqlite')
writeFileSync(database, '')
const cwd = resolve('../server')
const phpProbe = spawnSync('php -r "echo PHP_BINARY;"', { shell: true, encoding: 'utf8' })
if (phpProbe.status !== 0) throw new Error('PHP is unavailable on PATH.')
const php = phpProbe.stdout.trim()
const env = { ...process.env, APP_ENV: 'testing', APP_DEBUG: 'false',
  APP_KEY: 'base64:' + randomBytes(32).toString('base64'), DB_CONNECTION: 'sqlite', DB_DATABASE: database,
  CACHE_STORE: 'array', SESSION_DRIVER: 'array', QUEUE_CONNECTION: 'sync', MAIL_MAILER: 'array',
  BROADCAST_CONNECTION: 'reverb', REVERB_APP_ID: 'voxera-e2e', REVERB_APP_KEY: 'voxera-e2e-public',
  REVERB_APP_SECRET: randomBytes(32).toString('hex'), REVERB_HOST: '127.0.0.1',
  REVERB_PORT: '18766', REVERB_SCHEME: 'http', REVERB_SERVER_HOST: '127.0.0.1', REVERB_SERVER_PORT: '18766',
  REVERB_ALLOWED_ORIGINS: '127.0.0.1,localhost' }
for (const args of [['artisan', 'migrate', '--force'], ['artisan', 'db:seed', '--class=DemoDataSeeder', '--force']]) {
  const result = spawnSync(php, args, { cwd, env, stdio: 'inherit', shell: false })
  if (result.status !== 0) process.exit(result.status || 1)
}
await new Promise((resolvePort, rejectPort) => {
  const probe = createServer()
  probe.once('error', rejectPort)
  probe.listen(18766, '127.0.0.1', () => probe.close(resolvePort))
})
const reverb = spawn(php, ['artisan', 'reverb:start', '--host=127.0.0.1', '--port=18766'], { cwd, env, stdio: 'inherit' })
let server
for (const signal of ['SIGINT', 'SIGTERM']) process.on(signal, () => { server?.kill(); reverb.kill(); process.exit() })
let ready = false
for (let attempt = 0; attempt < 100 && !ready; attempt++) {
  ready = await new Promise((resolveReady) => {
    const socket = connect(18766, '127.0.0.1')
    socket.once('connect', () => { socket.destroy(); resolveReady(true) })
    socket.once('error', () => resolveReady(false))
  })
  if (!ready) await new Promise((resolveDelay) => setTimeout(resolveDelay, 100))
}
if (!ready) { reverb.kill(); throw new Error('Reverb did not start on the isolated test port.') }
server = spawn(php, ['artisan', 'serve', '--host=127.0.0.1', '--port=18765', '--no-reload'], { cwd, env, stdio: 'inherit' })
server.on('exit', () => reverb.kill())
server.on('exit', (code) => process.exit(code || 0))
// The isolated database is left in the OS temporary directory for failure diagnosis.
