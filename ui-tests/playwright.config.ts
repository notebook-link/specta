import { defineConfig, devices } from '@playwright/test';

/**
 * The lite site must be built first with `npm run build`.
 */
export default defineConfig({
  testDir: './tests',
  // Starting the WebAssembly kernel can be slow on CI
  timeout: 120 * 1000,
  expect: {
    timeout: 60 * 1000,
    toHaveScreenshot: {
      // Absorb small anti-aliasing differences between runs
      maxDiffPixelRatio: 0.01
    }
  },
  retries: process.env.CI ? 1 : 0,
  forbidOnly: !!process.env.CI,
  reporter: [[process.env.CI ? 'github' : 'list'], ['html', { open: 'never' }]],
  use: {
    baseURL: 'http://127.0.0.1:8000',
    trace: 'retain-on-failure',
    video: 'retain-on-failure'
  },
  projects: [
    {
      name: 'chromium',
      use: { ...devices['Desktop Chrome'] }
    }
  ],
  webServer: {
    command: 'npm run start',
    url: 'http://127.0.0.1:8000/specta/',
    reuseExistingServer: !process.env.CI,
    timeout: 30 * 1000
  }
});
