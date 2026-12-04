import { defineConfig, devices } from '@playwright/test';

const live = process.env.BASE_URL;

export default defineConfig({
  testDir: 'tests',
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  reporter: process.env.CI ? 'github' : 'list',
  use: { baseURL: live ?? 'http://127.0.0.1:4173' },
  webServer: live ? undefined : {
    command: 'node tests/serve.js',
    url: 'http://127.0.0.1:4173',
    reuseExistingServer: !process.env.CI,
  },
  projects: [
    { name: 'source', testMatch: 'source.spec.js' },
    { name: 'desktop', testIgnore: 'source.spec.js', use: { ...devices['Desktop Chrome'], viewport: { width: 1440, height: 900 } } },
    { name: 'phone', testIgnore: 'source.spec.js', use: { ...devices['Pixel 7'] } },
    { name: 'iphone', testIgnore: 'source.spec.js', use: { ...devices['iPhone 15'] } },
  ],
});
