import os from 'node:os';
import { defineConfig, devices, type Project } from '@playwright/test';
import { env } from './src/config/env';
import { ALLURE_RESULTS_DIR } from './src/support/global-setup';

const browserDevices = {
  chromium: devices['Desktop Chrome'],
  firefox: devices['Desktop Firefox'],
  webkit: devices['Desktop Safari'],
} as const;

const webProjects: Project[] = env.BROWSERS.map((browser) => ({
  name: `web-${browser}`,
  testDir: './tests/web',
  use: {
    ...browserDevices[browser],
    ...(browser === 'chromium' && env.CHROMIUM_EXECUTABLE_PATH
      ? { launchOptions: { executablePath: env.CHROMIUM_EXECUTABLE_PATH } }
      : {}),
  },
}));

export default defineConfig({
  testDir: './tests',
  testIgnore: process.env['PW_AGENTS'] === '1' ? [] : ['**/agents/**'],
  outputDir: './test-results',
  globalSetup: './src/support/global-setup.ts',

  /* Chaque cas de datapool est un test indépendant : tous parallélisables, aucun n'en bloque un autre. */
  fullyParallel: true,
  workers: env.WORKERS ?? (env.CI ? '50%' : Math.max(2, Math.floor(os.cpus().length / 2))),
  retries: env.RETRIES ?? (env.CI ? 1 : 0),
  forbidOnly: env.CI,
  /* 0 = on n'interrompt jamais la campagne : un échec n'empêche pas l'exécution des cas suivants. */
  maxFailures: 0,
  timeout: 60_000,
  expect: { timeout: 10_000 },

  ...(env.DEMO_FAILURES ? {} : { grepInvert: /@demo-failure/ }),

  reporter: [
    [env.CI ? 'dot' : 'list'],
    [
      'allure-playwright',
      {
        resultsDir: ALLURE_RESULTS_DIR,
        detail: false,
        reportMatchers: true,
        suiteTitle: true,
        reportAnnotations: false,
        environmentInfo: {
          application: env.BASE_URL,
          practice_api: env.PRACTICE_API_URL ?? 'serveur local par worker',
          practice_api_mode: env.PRACTICE_API_MODE,
          browsers: env.BROWSERS.join(', '),
          node: process.version,
          os: `${os.platform()} ${os.release()}`,
        },
      },
    ],
    ['html', { outputFolder: './reports/playwright-html', open: 'never' }],
    ['junit', { outputFile: './reports/junit/results.xml' }],
    ...(env.CI ? ([['blob', { outputDir: './reports/blob' }]] as const) : []),
  ],

  use: {
    baseURL: env.BASE_URL,
    headless: env.HEADLESS,
    testIdAttribute: 'data-testid',
    locale: 'en-US',
    timezoneId: 'Europe/Paris',
    actionTimeout: 15_000,
    navigationTimeout: 30_000,
    screenshot: { mode: 'only-on-failure', fullPage: true },
    trace: env.TRACE ?? (env.CI ? 'retain-on-first-failure' : 'retain-on-failure'),
    video: env.VIDEO,
  },

  projects: [
    ...webProjects,
    /* Projet « graine » des agents IA, présent uniquement dans les sessions MCP (PW_AGENTS=1). */
    ...(process.env['PW_AGENTS'] === '1'
      ? [{ name: 'agents', testDir: './tests/agents', use: { ...devices['Desktop Chrome'] } }]
      : []),
    {
      /* Tests d'API purs : aucun navigateur n'est lancé. */
      name: 'api',
      testDir: './tests/api',
    },
    {
      /* Tests hybrides : préparation/vérification par l'API, parcours dans le navigateur. */
      name: 'hybrid',
      testDir: './tests/hybrid',
      use: {
        ...devices['Desktop Chrome'],
        ...(env.CHROMIUM_EXECUTABLE_PATH ? { launchOptions: { executablePath: env.CHROMIUM_EXECUTABLE_PATH } } : {}),
      },
    },
  ],
});
