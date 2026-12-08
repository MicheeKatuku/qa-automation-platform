import { rmSync } from 'node:fs';
import path from 'node:path';
import { env } from '../config/env';

/** Dossier des résultats bruts Allure, partagé par la configuration Playwright et ce setup. */
export const ALLURE_RESULTS_DIR = path.resolve(__dirname, '../../allure-results');

/**
 * Chaque campagne repart d'un dossier `allure-results` vide : sinon le rapport mélangerait les exécutions
 * précédentes (et même les simples `--list`, que le reporter consigne comme tests ignorés).
 * Les tendances ne sont pas perdues : l'historique est conservé à part (`allure-history/`, voir allurerc.mjs).
 * KEEP_ALLURE_RESULTS=true cumule plusieurs commandes dans un même rapport (ex. test:web puis test:api).
 */
export default function globalSetup(): void {
  if (env.KEEP_ALLURE_RESULTS) return;
  rmSync(ALLURE_RESULTS_DIR, { recursive: true, force: true });
}
