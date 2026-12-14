/* eslint-disable no-empty-pattern -- Playwright exige la déstructuration pour les fixtures sans dépendance */
import { test as coreTest, scopeHeadersToOrigin } from '@qa/core';
import { env } from '../config/env';
import { PracticeApi } from '../api/practice-api';
import { ApiConsolePage } from '../pages/api-console.page';
import { LoginFormPage } from '../pages/login-form.page';
import { PracticeFormPage } from '../pages/practice-form.page';
import { WebTablesPage } from '../pages/web-tables.page';
import type { Actor } from '../datapool/schemas';
import { accounts } from '../support/accounts';
import { sharedPracticeApi, startPracticeApi, type PracticeApiServer } from '../support/practice-api-server';

interface PageFixtures {
  loginPage: LoginFormPage;
  practiceFormPage: PracticeFormPage;
  webTablesPage: WebTablesPage;
  apiConsolePage: ApiConsolePage;
}

interface ApiFixtures {
  /** Practice API anonyme du test courant, sur le serveur du worker (réinitialisé avant chaque test). */
  practiceApi: PracticeApi;
  /** Renvoie la Practice API vue par un acteur : anonyme, jeton invalide, ou compte authentifié. */
  actAs: (actor: Actor) => Promise<PracticeApi>;
  /**
   * Démarre, pour ce test seul, une Practice API dont les jetons vivent `seconds` secondes, dans le mode
   * de la campagne (clean ou buggy). Le serveur du worker garde ses jetons de 900 s pour tous les autres tests.
   */
  practiceApiWithTokenTtl: (seconds: number) => Promise<PracticeApi>;
}

interface WorkerFixtures {
  /** Serveur Practice API du worker : démarré une fois, partagé par tous les tests de ce worker. */
  practiceApiServer: PracticeApiServer;
}

/**
 * `test` du projet PracticeQA : le harnais @qa/core + les Page Objects + la Practice API.
 * Tous les tests du projet importent `test` et `expect` depuis ce fichier, et nulle part ailleurs.
 */
export const test = coreTest.extend<PageFixtures & ApiFixtures, WorkerFixtures>({
  /* La clé x-pqa-key (agents IA) n'est envoyée qu'au domaine du site, jamais aux tiers. */
  context: async ({ context }, use) => {
    if (env.PQA_KEY) await scopeHeadersToOrigin(context, env.BASE_URL, { 'x-pqa-key': env.PQA_KEY });
    await use(context);
  },

  loginPage: async ({ page }, use) => use(new LoginFormPage(page)),
  practiceFormPage: async ({ page }, use) => use(new PracticeFormPage(page)),
  webTablesPage: async ({ page }, use) => use(new WebTablesPage(page)),
  /*
   * La console du site (page publique HTTPS) appelle le serveur d'API local du worker (http://127.0.0.1:<port>).
   * Les Chromium récents soumettent cet accès au réseau local à une permission (« Local Network Access ») qu'un
   * utilisateur accorderait via une invite ; en automatisation, on l'accorde explicitement, à l'origine du site
   * uniquement. Les autres moteurs ne connaissent pas cette permission et n'appliquent pas cette restriction.
   */
  apiConsolePage: async ({ page, context, browserName }, use) => {
    if (browserName === 'chromium') {
      await context.grantPermissions(['local-network-access'], { origin: new URL(env.BASE_URL).origin });
    }
    await use(new ApiConsolePage(page));
  },

  practiceApiServer: [
    async ({}, use, workerInfo) => {
      const server = env.PRACTICE_API_URL
        ? sharedPracticeApi(env.PRACTICE_API_URL, env.PRACTICE_API_MODE)
        : await startPracticeApi(env.PRACTICE_API_MODE, `worker ${workerInfo.parallelIndex}`);
      await use(server);
      await server.stop();
    },
    { scope: 'worker' },
  ],

  practiceApi: async ({ api, practiceApiServer }, use) => {
    const practiceApi = new PracticeApi(api.create({ name: 'Practice API', baseURL: practiceApiServer.baseURL }));
    /* Serveur dédié au worker : état initial connu pour chaque test, quel que soit l'ordre d'exécution. */
    if (practiceApiServer.isolated) await practiceApi.reset();
    await use(practiceApi);
  },

  actAs: async ({ practiceApi }, use) => {
    await use(async (actor) => {
      if (actor === 'anonymous') return practiceApi;
      if (actor === 'invalid-token') return practiceApi.withToken('0'.repeat(48));
      return practiceApi.signIn(accounts[actor]);
    });
  },

  /*
   * Toujours un serveur local, même si PRACTICE_API_URL désigne un serveur partagé : la durée de vie des
   * jetons ne se règle qu'au démarrage (--token-ttl). Arrêté à la fin du test, échec compris.
   */
  practiceApiWithTokenTtl: async ({ api }, use) => {
    const started: PracticeApiServer[] = [];
    await use(async (seconds) => {
      const label = `jetons de ${seconds} s`;
      const server = await startPracticeApi(env.PRACTICE_API_MODE, label, { tokenTtlSeconds: seconds });
      started.push(server);
      return new PracticeApi(api.create({ name: `Practice API (${label})`, baseURL: server.baseURL }));
    });
    await Promise.all(started.map((server) => server.stop()));
  },
});

export { expect } from '@qa/core';
