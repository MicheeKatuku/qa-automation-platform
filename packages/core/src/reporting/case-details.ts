import type { TestDetails } from '@playwright/test';
import type { BaseCase, Scenario } from '../data/datapool';
import { CASE_ANNOTATION } from '../data/case-registry';

type Annotation = { type: string; description: string };

/** Titre du bloc describe d'un scénario, ex. « SC-WEB-LOGIN · Authentification par formulaire ». */
export function scenarioTitle(scenario: Scenario): string {
  return `${scenario.id} · ${scenario.title}`;
}

export function scenarioDetails(scenario: Scenario): TestDetails {
  return { tag: [...scenario.tags, `@${scenario.layer}`] };
}

/** Titre d'un test, ex. « TC-LOGIN-001 — Connexion réussie ». L'identifiant permet un --grep ciblé. */
export function caseTitle(testCase: BaseCase): string {
  return `${testCase.id} — ${testCase.title}`;
}

/**
 * Détails Playwright d'un cas : tags et annotations. allure-playwright traduit les annotations
 * « allure.label.* » en labels Allure (epic, feature, story, severity, owner, layer), si bien que
 * le rapport est structuré sans une ligne de code Allure dans les tests.
 */
export function caseDetails(scenario: Scenario, testCase: BaseCase): TestDetails {
  const annotation: Annotation[] = [
    { type: CASE_ANNOTATION, description: testCase.id },
    { type: 'allure.label.epic', description: scenario.epic },
    { type: 'allure.label.feature', description: scenario.feature },
    { type: 'allure.label.story', description: scenario.story ?? scenario.title },
    { type: 'allure.label.severity', description: testCase.severity },
    { type: 'allure.label.layer', description: scenario.layer },
  ];
  if (scenario.owner) annotation.push({ type: 'allure.label.owner', description: scenario.owner });
  const description = [testCase.description, scenario.description].filter(Boolean).join('\n\n');
  if (description) annotation.push({ type: 'description', description });
  if (testCase.issue) annotation.push({ type: 'issue', description: testCase.issue });
  return { tag: testCase.tags, annotation };
}
