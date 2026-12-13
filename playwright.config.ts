import { defineConfig, devices } from '@playwright/test'
import { existsSync } from 'node:fs'
const url = 'http://127.0.0.1:4173'
export default defineConfig({
  testDir: './e2e',
  fullyParallel: true,
  workers: 3,
  timeout: 30000,
  use: { baseURL: url, trace: 'retain-on-failure', locale: 'ru-RU', serviceWorkers: 'block' },
  projects: [
    {
      name: 'chromium',
      use: {
        ...devices['Desktop Chrome'],
        channel: existsSync('/Applications/Google Chrome.app') ? 'chrome' : undefined,
      },
    },
    { name: 'webkit', use: { ...devices['iPhone 13'] } },
  ],
  webServer: { command: 'node tools/preview.mjs', url, reuseExistingServer: false },
})
