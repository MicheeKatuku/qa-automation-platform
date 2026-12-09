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

/* Un projet par navigateur, dans l'ordre de priorité : Edge d'abord. Le portail est Web uniquement. */
const webProjects: Project[] = env.BROWSERS.map((name) => ({
  name: `web-${name}`,
  testDir: './tests/web',
  use: useBrowser(name),
}));

export default defineConfig({
  testDir: './tests',
  testIgnore: process.env['PW_AGENTS'] === '1' ? [] : ['**/agents/**'],
  outputDir: './test-results',
  globalSetup: './src/support/global-setup.ts',

  /*
   * Les cas restent indépendants, mais un seul worker par défaut (AC_WORKERS) : la cible est un portail réel,
   * avec un seul compte membre. Deux sessions simultanées du même membre fausseraient les cas de session
   * et ressembleraient, vues du portail, à un usage anormal du compte.
   */
  fullyParallel: true,
  workers: env.AC_WORKERS,
  retries: env.AC_RETRIES,
  forbidOnly: env.CI,
  /* 0 = on n'interrompt jamais la campagne : un échec n'empêche pas l'exécution des cas suivants. */
  maxFailures: 0,
  timeout: 90_000,
  expect: { timeout: 15_000 },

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
        /* Aucune donnée du membre ici : ni identifiant, ni numéro de contrat. */
        environmentInfo: {
          connexion: env.AC_LOGIN_URL,
          espace_membre: env.AC_PORTAL_URL,
          environnement: env.AC_ENVIRONMENT,
          compte_configure: env.AC_USERNAME && env.AC_PASSWORD ? 'oui' : 'non',
          browsers: env.BROWSERS.map((name) => BROWSER_PROFILES[name].label).join(', '),
          private_browsing: env.PRIVATE_BROWSING ? 'oui' : 'non',
          node: process.version,
          os: `${os.platform()} ${os.release()}`,
        },
      },
    ],
    ['html', { outputFolder: './reports/playwright-html', open: 'never' }],
    ['junit', { outputFile: './reports/junit/results.xml' }],
  ],

  use: {
    baseURL: env.AC_LOGIN_URL,
    headless: env.HEADLESS,
    testIdAttribute: 'data-testid',
    /* Portail québécois : français canadien et heure de l'Est, comme un membre au Québec. */
    locale: 'fr-CA',
    timezoneId: 'America/Toronto',
    actionTimeout: 15_000,
    /* Fédération SAML : une connexion enchaîne plusieurs redirections entre deux domaines. */
    navigationTimeout: 45_000,
    screenshot: { mode: 'only-on-failure', fullPage: true },
    trace: env.AC_TRACE,
    video: env.AC_VIDEO,
  },

  projects: [
    ...webProjects,
    /* Projet « graine » des agents IA, présent uniquement dans les sessions MCP (PW_AGENTS=1). */
    ...(process.env['PW_AGENTS'] === '1'
      ? [{ name: 'agents', testDir: './tests/agents', use: useBrowser(env.BROWSERS[0] ?? 'edge') }]
      : []),
  ],
});
