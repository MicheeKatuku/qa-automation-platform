/* eslint-disable no-empty-pattern -- Playwright exige la déstructuration pour les fixtures sans dépendance */
import { test as base, type BrowserContext, type Page } from '@playwright/test';
import { ApiClientFactory } from '../api/api-client';
import { getCoreEnv } from '../config/env';
import { CASE_ANNOTATION, findCase, type RegisteredCase } from '../data/case-registry';
import { publishCaseMetadata } from '../reporting/case-metadata';
import { EvidenceCollector } from '../reporting/evidence';
import { StepRunner } from '../steps/step-runner';

export interface CoreFixtures {
  /** Captures d'écran et pièces jointes du test courant. */
  evidence: EvidenceCollector;
  /** Étapes métier Étant donné / Quand / Alors, avec captures. */
  steps: StepRunner;
  /** Fabrique de clients API journalisés. */
  api: ApiClientFactory;
  /** Cas de datapool exécuté par ce test (undefined pour un test non piloté par les données). */
  testCase: RegisteredCase | undefined;
  /** Fixture automatique : publie les métadonnées du cas dans Allure. */
  caseMetadata: void;
  /**
   * Ouvre une fenêtre supplémentaire : un nouveau contexte du même navigateur (donc une nouvelle
   * fenêtre privée), avec la taille d'écran, la langue, le fuseau et l'agent utilisateur du test.
   * Les captures des étapes suivent la dernière fenêtre ouverte. Fermée automatiquement en fin de test.
   * Usages : deux utilisateurs simultanés, vérification d'isolement, navigation privée.
   */
  openWindow: () => Promise<Page>;
}

/**
 * `test` du harnais. Les projets de test l'étendent avec leurs Page Objects et leurs services :
 *
 *   export const test = coreTest.extend<{ loginPage: LoginPage }>({ ... });
 *
 * La fixture `page` est surchargée pour être connue du collecteur de preuves : les étapes
 * savent ainsi quoi photographier, et un test purement API n'ouvre jamais de navigateur.
 */
export const test = base.extend<CoreFixtures>({
  evidence: async ({}, use, testInfo) => {
    await use(new EvidenceCollector(testInfo, { fullPage: getCoreEnv().STEP_SCREENSHOT_FULL_PAGE }));
  },

  page: async ({ page, evidence }, use) => {
    evidence.bindPage(page);
    await use(page);
  },

  steps: async ({ evidence }, use) => {
    const env = getCoreEnv();
    await use(new StepRunner(evidence, env.STEP_SCREENSHOTS, env.STEP_LANGUAGE));
  },

  api: async ({ request, evidence }, use) => {
    await use(new ApiClientFactory(request, evidence));
  },

  testCase: async ({}, use, testInfo) => {
    const id = testInfo.annotations.find((annotation) => annotation.type === CASE_ANNOTATION)?.description;
    await use(id ? findCase(id) : undefined);
  },

  openWindow: async ({ browser, evidence, viewport, locale, timezoneId, userAgent, baseURL }, use) => {
    const opened: BrowserContext[] = [];
    await use(async () => {
      const context = await browser.newContext({ viewport, locale, timezoneId, userAgent, baseURL });
      opened.push(context);
      const page = await context.newPage();
      evidence.bindPage(page);
      return page;
    });
    await Promise.all(opened.map((context) => context.close()));
  },

  caseMetadata: [
    async ({ testCase }, use) => {
      if (testCase) await publishCaseMetadata(testCase);
      await use();
    },
    { auto: true },
  ],
});
