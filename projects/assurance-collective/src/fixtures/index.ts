/* eslint-disable no-empty-pattern -- Playwright exige la déstructuration pour les fixtures sans dépendance */
import { test as coreTest } from '@qa/core';
import { env } from '../config/env';
import { ConnexionPage } from '../pages/connexion.page';
import { EspaceMembrePage } from '../pages/espace-membre.page';
import { accounts, type Account, type Credentials } from '../support/accounts';

/** Étiquette des cas qui ne doivent jamais s'exécuter contre la production. */
export const RECETTE_ONLY = '@recette-uniquement';

interface ProjectFixtures {
  connexionPage: ConnexionPage;
  espaceMembrePage: EspaceMembrePage;
  /**
   * Identifiants d'un compte membre. Compte non configuré (AC_USERNAME / AC_PASSWORD absents) : le test est
   * ignoré, avec la raison, au lieu d'échouer. À appeler en tête de test, avant la première étape.
   */
  credentialsOf: (account: Account) => Credentials;
  /** Fixture automatique : ignore d'office les cas @recette-uniquement hors de l'environnement de recette. */
  environmentGuard: void;
}

/**
 * `test` du projet Assurance collective : le harnais @qa/core + les Page Objects du portail.
 * Tous les tests du projet importent `test` et `expect` depuis ce fichier, et nulle part ailleurs.
 */
export const test = coreTest.extend<ProjectFixtures>({
  connexionPage: async ({ page }, use) => use(new ConnexionPage(page)),
  espaceMembrePage: async ({ page }, use) => use(new EspaceMembrePage(page)),

  credentialsOf: async ({}, use, testInfo) => {
    await use((account) => {
      const credentials = accounts[account];
      if (!credentials) {
        testInfo.skip(
          true,
          `Compte « ${account} » non configuré : renseignez AC_USERNAME et AC_PASSWORD (.env ou secrets de la CI).`,
        );
        throw new Error('inatteignable : testInfo.skip interrompt le test');
      }
      return credentials;
    });
  },

  environmentGuard: [
    async ({}, use, testInfo) => {
      testInfo.skip(
        testInfo.tags.includes(RECETTE_ONLY) && env.AC_ENVIRONMENT !== 'recette',
        'Cas réservé à l’environnement de recette (AC_ENVIRONMENT=recette) : jamais contre la production.',
      );
      await use();
    },
    { auto: true },
  ],
});

export { expect } from '@qa/core';
