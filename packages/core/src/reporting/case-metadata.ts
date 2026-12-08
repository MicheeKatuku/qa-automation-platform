import * as allure from 'allure-js-commons';
import type { RegisteredCase } from '../data/case-registry';
import { MASK, isSensitiveKey } from '../security/masking';

function flatten(value: unknown, prefix: string, out: Array<[string, string]>): void {
  if (value !== null && typeof value === 'object' && !Array.isArray(value)) {
    for (const [key, inner] of Object.entries(value)) flatten(inner, prefix ? `${prefix}.${key}` : key, out);
    return;
  }
  const leaf = prefix.split('.').pop() ?? prefix;
  const rendered = typeof value === 'string' ? value : JSON.stringify(value);
  out.push([prefix, isSensitiveKey(leaf) && rendered ? MASK : rendered]);
}

/**
 * Publie dans Allure les données du cas en cours sous forme de paramètres (masqués si sensibles).
 * Les paramètres sont « exclus » du calcul d'historique : un ${uniq} différent à chaque exécution
 * ne casse donc pas la continuité de l'historique d'un test.
 */
export async function publishCaseMetadata(entry: RegisteredCase): Promise<void> {
  const pairs: Array<[string, string]> = [];
  flatten(entry.testCase.data, 'data', pairs);
  flatten(entry.testCase.expected, 'expected', pairs);
  await allure.parameter('Cas', entry.testCase.id, { excluded: true });
  for (const [name, value] of pairs) await allure.parameter(name, value, { excluded: true });
  if (entry.scenario.specification) {
    await allure.label('specification', entry.scenario.specification);
  }
}
