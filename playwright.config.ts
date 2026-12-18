import { defineConfig, devices } from '@playwright/test'

const external = process.env.BASE_URL
export default defineConfig({
  testDir: 'tests',
  timeout: 60_000,
  expect: { timeout: 8_000 },
  fullyParallel: true,
  workers: 4,
  reporter: [['list'], ['json', { outputFile: 'qa/results.json' }]],
  use: { baseURL: external ?? 'http://127.0.0.1:4173', trace: 'off' },
  projects: [
    { name: 'chromium', use: { ...devices['Desktop Chrome'], viewport: { width: 1280, height: 720 } } },
    // Playwright's WebKit build (not Safari itself, and not a physical iPhone): interaction specs only
    { name: 'webkit', use: { ...devices['Desktop Safari'], viewport: { width: 1280, height: 720 } }, testMatch: /(envelope|navigation|rsvp|countdown)\.spec\.ts/ },
  ],
  webServer: external
    ? undefined
    : { command: 'npm run build && npx vite preview --host 127.0.0.1 --port 4173', url: 'http://127.0.0.1:4173', reuseExistingServer: true, timeout: 180_000 },
})
