import { defineConfig } from '@playwright/test';
export default defineConfig({
  testDir: './tests/browser',
  projects:[
    {name:'online',testMatch:/journey\.spec\.ts|offline\.spec\.ts|shell\.spec\.ts/},
    {name:'offline-journeys',testMatch:/journey\.spec\.ts|shell\.spec\.ts/},
  ],
  use: {
    baseURL: 'http://127.0.0.1:4173',
    launchOptions: { executablePath: process.env.INFINITY_CHROMIUM },
  },
  webServer: {
    command: 'npx vite preview --host 127.0.0.1 --port 4173 --strictPort --bypass-lock',
    url: 'http://127.0.0.1:4173',
    reuseExistingServer: false,
  },
});
