/* eslint-disable no-empty-pattern -- Playwright exige la déstructuration pour les fixtures sans dépendance */
import { test as base } from '@playwright/test';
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

  caseMetadata: [
    async ({ testCase }, use) => {
      if (testCase) await publishCaseMetadata(testCase);
      await use();
    },
    { auto: true },
  ],
});
