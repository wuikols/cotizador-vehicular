import { defineConfig } from '@playwright/test';

export default defineConfig({
  testDir: 'tests/e2e',
  globalSetup: './tests/e2e/global-setup.ts',
  workers: 1,
  timeout: 60000,
  reporter: 'line',
  use: { baseURL: 'http://127.0.0.1:3100', locale: 'es-CL', timezoneId: 'America/Santiago' },
  webServer: {
    command: 'npm run build && npm run start -- -p 3100',
    url: 'http://127.0.0.1:3100',
    reuseExistingServer: false,
    timeout: 300000,
  },
});
