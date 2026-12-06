import { defineConfig, devices } from '@playwright/test'

const port=Number(process.env.NIKHAR_BROWSER_TEST_PORT||4193)
const baseURL = 'http://127.0.0.1:'+port

export default defineConfig({
  testDir: '.',
  testMatch: '**/*.browser.ts',
  workers: 1,
  timeout: 90000,
  reporter: 'list',
  use: { baseURL, channel: process.env.PLAYWRIGHT_CHANNEL || undefined },
  projects: [
    { name: 'desktop', use: { ...devices['Desktop Chrome'] } },
    { name: 'mobile', use: { ...devices['Pixel 7'], defaultBrowserType: 'chromium' } },
  ],
  webServer: {
    command: 'node node_modules/vite/bin/vite.js --host 127.0.0.1 --port '+port+' --strictPort',
    cwd: '..',
    url: baseURL,
    reuseExistingServer: false,
    // This suite deliberately exercises the first-run configuration state.
    env: { VITE_SUPABASE_URL: '', VITE_SUPABASE_PUBLISHABLE_KEY: '' },
  },
})
