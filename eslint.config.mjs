// @ts-check
import js from '@eslint/js';
import { defineConfig, globalIgnores } from 'eslint/config';
import playwright from 'eslint-plugin-playwright';
import tseslint from 'typescript-eslint';

/**
 * Règles de qualité communes au harnais et aux projets de test.
 * Les règles « type-checked » détectent notamment les promesses non attendues (await oublié),
 * première cause de tests instables avec Playwright.
 */
export default defineConfig(
  globalIgnores([
    '**/node_modules/**',
    '**/dist/**',
    '**/allure-results/**',
    '**/allure-report/**',
    '**/allure-history/**',
    '**/test-results/**',
    '**/reports/**',
    '**/playwright-report/**',
    '**/tools/**',
  ]),
  js.configs.recommended,
  {
    files: ['**/*.ts'],
    extends: [tseslint.configs.recommendedTypeChecked],
    languageOptions: {
      parserOptions: { projectService: true, tsconfigRootDir: import.meta.dirname },
    },
    rules: {
      '@typescript-eslint/no-floating-promises': 'error',
      '@typescript-eslint/await-thenable': 'error',
      '@typescript-eslint/no-misused-promises': 'error',
      '@typescript-eslint/consistent-type-imports': ['error', { fixStyle: 'inline-type-imports' }],
      '@typescript-eslint/no-unused-vars': ['error', { argsIgnorePattern: '^_' }],
      'no-console': 'warn',
    },
  },
  {
    files: ['projects/*/tests/**/*.ts'],
    extends: [playwright.configs['flat/recommended']],
    rules: {
      'playwright/expect-expect': [
        'error',
        { assertFunctionNames: ['expectApiError', 'expectProductPage', 'expectDistinctAcrossPages'] },
      ],
      'playwright/no-conditional-in-test': 'error',
      'playwright/no-wait-for-timeout': 'error',
      'playwright/no-networkidle': 'error',
      'playwright/no-force-option': 'error',
      'playwright/valid-title': 'off',
      /* Heuristiques fondées sur les noms (steps.and pris pour Locator.and, xxxPage.fill pour page.fill) :
         faux positifs avec nos steps et nos Page Objects. La règle typée await-thenable couvre le vrai risque. */
      'playwright/no-useless-await': 'off',
      'playwright/prefer-locator': 'off',
    },
  },
  {
    files: ['projects/*/src/pages/**/*.ts'],
    rules: {
      'no-restricted-syntax': [
        'error',
        {
          selector: "CallExpression[callee.property.name='waitForTimeout']",
          message: 'Pas d’attente fixe dans un Page Object : attendez un état observable.',
        },
        {
          selector: "CallExpression[callee.name='expect']",
          message: 'Les vérifications appartiennent aux tests, pas aux Page Objects.',
        },
      ],
    },
  },
  {
    files: ['**/*.mjs', '**/*.js'],
    languageOptions: { globals: { process: 'readonly', console: 'readonly' } },
  },
);
