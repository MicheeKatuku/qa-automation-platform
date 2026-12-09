import { expect, test } from '../../src/fixtures';

/**
 * Graine « anonyme » des agents IA (planner / generator / healer de Playwright) : un navigateur configuré
 * comme nos tests (navigation privée, fr-CA), arrêté sur la page de connexion. Pour explorer la connexion
 * elle-même. Ce projet n'existe que lorsque PW_AGENTS=1 (positionné par .vscode/mcp.json).
 */
test.describe('Agents IA', () => {
  test('seed', async ({ connexionPage }) => {
    await connexionPage.open();
    await expect(connexionPage.submitButton).toBeVisible();
  });
});
