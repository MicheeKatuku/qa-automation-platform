import { expect, test } from '../../src/fixtures';

/**
 * Graine « connectée » des agents IA : le navigateur est remis à l'agent déjà dans l'espace membre.
 *
 * La connexion se fait ici, avec AC_USERNAME / AC_PASSWORD lus dans l'environnement : l'agent ne voit jamais
 * le mot de passe et ne le tape jamais. En revanche il lit les pages de l'espace membre, données personnelles
 * comprises, et les transmet au modèle : explorer avec un compte de test, jamais avec un compte personnel.
 */
test.describe('Agents IA', () => {
  test('seed connecté', async ({ connexionPage, espaceMembrePage, credentialsOf, page }) => {
    const credentials = credentialsOf('titulaire');
    await connexionPage.open();
    await connexionPage.login(credentials);
    await expect(page).toHaveURL(espaceMembrePage.urlPattern);
  });
});
