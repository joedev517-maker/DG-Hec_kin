import { defineConfig, devices } from '@playwright/test';

/**
 * Parcours E2E. Lance un faux Supabase (e2e/mock-supabase.mjs, fixtures de test) puis le site compilé.
 * Pré-requis : `npx playwright install chromium` puis `npm run build` avec
 *   NEXT_PUBLIC_SUPABASE_URL=http://127.0.0.1:54321 NEXT_PUBLIC_SUPABASE_ANON_KEY=test
 * (le mock doit tourner pendant le build pour que les listes soient pré-rendues avec la fixture).
 */
const PORT = 3100;
export default defineConfig({
  testDir: './e2e',
  testMatch: /.*\.spec\.ts/,
  timeout: 30_000,
  retries: process.env.CI ? 1 : 0,
  reporter: [['list']],
  // PW_CHROMIUM_PATH (optionnel) : chemin d'un Chromium déjà installé, si `npx playwright install` n'est pas possible.
  use: { baseURL: `http://127.0.0.1:${PORT}`, trace: 'retain-on-failure', launchOptions: { executablePath: process.env.PW_CHROMIUM_PATH || undefined } },
  projects: [
    { name: 'desktop', use: { ...devices['Desktop Chrome'], viewport: { width: 1440, height: 900 } } },
    { name: 'mobile', use: { ...devices['Pixel 7'] } },
  ],
  webServer: [
    { command: 'node e2e/mock-supabase.mjs', url: 'http://127.0.0.1:54321/__messages', reuseExistingServer: true },
    {
      command: `npx next start -p ${PORT}`,
      url: `http://127.0.0.1:${PORT}`,
      reuseExistingServer: true,
      env: { NEXT_PUBLIC_SUPABASE_URL: 'http://127.0.0.1:54321', NEXT_PUBLIC_SUPABASE_ANON_KEY: 'test' },
    },
  ],
});
