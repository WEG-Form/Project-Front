import { defineConfig, devices } from '@playwright/test'

const useExistingServer = process.env.FORM_E2E_URL

export default defineConfig({
  testDir: 'tests/e2e',
  fullyParallel: true,
  workers: 2,
  forbidOnly: Boolean(process.env.CI),
  retries: process.env.CI ? 1 : 0,
  reporter: 'list',
  use: {
    ...devices['Desktop Chrome'],
    baseURL: useExistingServer ?? 'http://127.0.0.1:5174',
    channel: process.env.FORM_E2E_CHANNEL || undefined,
    colorScheme: 'light',
    launchOptions: {
      args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'],
    },
    trace: 'retain-on-failure',
  },
  webServer: useExistingServer
    ? undefined
    : {
        command: 'npm run preview -- --host 127.0.0.1 --port 5174 --strictPort',
        url: 'http://127.0.0.1:5174',
        reuseExistingServer: false,
      },
})
