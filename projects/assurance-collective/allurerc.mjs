import { defineConfig } from 'allure';

/**
 * Configuration du rapport Allure 3 (plugin « Awesome », interface en français).
 * - resultsDir : résultats bruts produits par allure-playwright (fusion des shards en CI) ;
 * - historyPath : historique conservé d'une exécution à l'autre (tendances, tests instables).
 */
export default defineConfig({
  name: 'Assurance collective — Campagne de tests',
  output: './allure-report',
  resultsDir: './allure-results',
  historyPath: './allure-history/history.jsonl',
  historyLimit: 20,
  plugins: {
    awesome: {
      options: {
        reportLanguage: 'fr',
        singleFile: false,
        groupBy: ['epic', 'feature', 'story'],
        stepTreeExpansion: 'expand_failed_only',
      },
    },
  },
});
