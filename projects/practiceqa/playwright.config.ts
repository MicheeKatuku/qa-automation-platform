import os from 'node:os';
import { defineConfig, type Project } from '@playwright/test';
import { BROWSER_PROFILES, browserUse, type BrowserName } from '@qa/core';
import { env } from './src/config/env';
import { ALLURE_RESULTS_DIR } from './src/support/global-setup';

/* Navigation privée par défaut ; binaire Chromium imposé seulement s'il est fourni (sans effet sur Edge). */
const useBrowser = (name: BrowserName) =>
  browserUse(name, {
    private: env.PRIVATE_BROWSING,
    ...(name === 'chromium' && env.CHROMIUM_EXECUTABLE_PATH ? { executablePath: env.CHROMIUM_EXECUTABLE_PATH } : {}),
  });

/* Un projet par navigateur, dans l'ordre de priorité : Edge d'abord. */
const webProjects: Project[] = env.BROWSERS.map((name) => ({
  name: `web-${name}`,
  testDir: './tests/web',
  use: useBrowser(name),
}));

/*
 * Navigateur de référence des parcours hybrides et des agents IA : le premier navigateur de la famille
 * Chromium demandé (Edge en priorité). La console du site appelle l'API locale du worker, ce qui exige la
 * permission « Local Network Access » propre à Chromium (voir src/fixtures). Sans Chromium dans la liste,
 * Edge est retenu ; scripts/install-browsers.mjs applique la même règle.
 */
const referenceBrowser: BrowserName =
  env.BROWSERS.find((name) => BROWSER_PROFILES[name].engine === 'chromium') ?? 'edge';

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
          browsers: env.BROWSERS.map((name) => BROWSER_PROFILES[name].label).join(', '),
          hybrid_browser: BROWSER_PROFILES[referenceBrowser].label,
          private_browsing: env.PRIVATE_BROWSING ? 'oui' : 'non',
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
      ? [{ name: 'agents', testDir: './tests/agents', use: useBrowser(referenceBrowser) }]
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
      use: useBrowser(referenceBrowser),
    },
  ],
});
