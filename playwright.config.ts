import { defineConfig, devices } from '@playwright/test';

// BASE_URL set: test that live site. Not set: build is served locally.
const live = process.env.BASE_URL;

export default defineConfig({
  testDir: 'tests',
  timeout: 30_000,
  retries: process.env.CI ? 1 : 0,
  reporter: [['list'], ['html', { open: 'never' }]],
  use: {
    baseURL: live ?? 'http://localhost:4321',
    trace: 'retain-on-failure',
  },
  projects: [
    { name: 'desktop', use: { ...devices['Desktop Chrome'], viewport: { width: 1280, height: 900 } } },
    { name: 'phone', use: { ...devices['Pixel 7'] } },
  ],
  webServer: live
    ? undefined
    : {
        command: 'npx astro preview --port 4321',
        url: 'http://localhost:4321',
        reuseExistingServer: !process.env.CI,
      },
});
