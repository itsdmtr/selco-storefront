import { defineConfig, devices } from '@playwright/test';

// PR-XCT-03: Chromium and WebKit (iPhone) by default; every engine with
// ALL_BROWSERS=1. WebKit is a proxy for Safari – real-device checks are still
// needed before acceptance.
export default defineConfig({
  testDir: 'tests/e2e',
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 1 : 0,
  reporter: process.env.CI
    ? [['github'], ['html', { open: 'never' }]]
    : [['list'], ['html', { open: 'never' }]],
  use: {
    baseURL: 'http://localhost:4173',
    locale: 'en-GB',
    timezoneId: 'Europe/London',
    trace: 'on-first-retry',
  },
  // Prototype, not production: desktop Chrome and iPhone Safari by default
  // (between them they catch the layout and Safari issues seen so far).
  // ALL_BROWSERS=1 (pnpm test:e2e:all) adds Firefox, desktop Safari and
  // Android Chrome.
  projects: [
    { name: 'chromium', use: { ...devices['Desktop Chrome'] } },
    { name: 'mobile-safari', use: { ...devices['iPhone 15'] } },
    ...(process.env.ALL_BROWSERS === '1'
      ? [
          { name: 'firefox', use: { ...devices['Desktop Firefox'] } },
          { name: 'webkit', use: { ...devices['Desktop Safari'] } },
          { name: 'mobile-chrome', use: { ...devices['Pixel 7'] } },
        ]
      : []),
  ],
  webServer: {
    command: 'pnpm build && pnpm preview',
    url: 'http://localhost:4173',
    reuseExistingServer: !process.env.CI,
    timeout: 120_000,
  },
});
