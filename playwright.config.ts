import { defineConfig } from '@playwright/test'

const external = process.env.BASE_URL
export default defineConfig({
  testDir: 'tests',
  timeout: 60_000,
  expect: { timeout: 8_000 },
  fullyParallel: true,
  workers: 4,
  reporter: [['list'], ['json', { outputFile: 'qa/results.json' }]],
  use: { baseURL: external ?? 'http://127.0.0.1:4173', trace: 'off' },
  webServer: external
    ? undefined
    : { command: 'npm run build && npx vite preview --host 127.0.0.1 --port 4173', url: 'http://127.0.0.1:4173', reuseExistingServer: true, timeout: 180_000 },
})
