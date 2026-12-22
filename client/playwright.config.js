import { defineConfig, devices } from '@playwright/test'
export default defineConfig({
  testDir: './tests',
  testMatch: '**/*.spec.js',
  timeout: 60000,
  workers: 1,
  // Motion is off so that a transition never decides whether a click lands. One test turns it back on.
  use: { baseURL: 'http://127.0.0.1:15173', trace: 'off', screenshot: 'only-on-failure', contextOptions: { reducedMotion: 'reduce' } },
  projects: [
    { name: 'chromium', use: { ...devices['Desktop Chrome'], channel: 'chromium', viewport: { width: 1366, height: 900 } } },
    { name: 'firefox', use: { ...devices['Desktop Firefox'], viewport: { width: 1366, height: 900 } } },
    // Safari's engine: run with E2E_WEBKIT=1 after `npx playwright install webkit`.
    ...(process.env.E2E_WEBKIT ? [{ name: 'webkit', use: { ...devices['Desktop Safari'], viewport: { width: 1366, height: 900 } } }] : []),
  ],
  webServer: [
    { command: 'node scripts/e2e-api.mjs', url: 'http://127.0.0.1:18765/api/v1/health', reuseExistingServer: false, timeout: 120000 },
    { command: 'npm run dev -- --host 127.0.0.1 --port 15173 --strictPort', url: 'http://127.0.0.1:15173',
      env: { VITE_API_BASE_URL: '/api', VOXERA_DEV_API_TARGET: 'http://127.0.0.1:18765',
        VITE_REVERB_APP_KEY: 'voxera-e2e-public', VITE_REVERB_HOST: '127.0.0.1', VITE_REVERB_PORT: '18766',
        VITE_REVERB_SCHEME: 'http' }, reuseExistingServer: false, timeout: 120000 },
  ],
})
