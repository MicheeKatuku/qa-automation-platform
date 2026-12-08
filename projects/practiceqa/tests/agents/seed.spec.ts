import { expect, test } from '../../src/fixtures';

/**
 * Test « graine » des agents IA (planner / generator / healer de Playwright).
 *
 * Les agents l'exécutent pour obtenir un navigateur prêt, configuré exactement comme nos tests :
 * baseURL, data-testid, et clé x-pqa-key limitée au domaine du site si PQA_KEY est définie.
 * Ce projet n'existe que lorsque PW_AGENTS=1 (positionné par .vscode/mcp.json) : il ne
 * s'exécute jamais dans une campagne normale.
 */
test.describe('Agents IA', () => {
  test('seed', async ({ page }) => {
    await page.goto('/');
    await expect(page).toHaveTitle(/PracticeQAAutomation/);
  });
});
