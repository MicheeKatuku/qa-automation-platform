import type { BaseCase, Scenario } from './datapool';

export interface RegisteredCase {
  scenario: Scenario;
  testCase: BaseCase;
  file: string;
}

/**
 * Registre des cas chargés dans ce processus (worker), indexé par identifiant de cas.
 * Il permet à une fixture automatique de retrouver les données du cas en cours sans que
 * le test ait à les transmettre, et garantit l'unicité des identifiants entre datapools.
 */
const registry = new Map<string, RegisteredCase>();

export function registerCase(entry: RegisteredCase): void {
  const existing = registry.get(entry.testCase.id);
  if (existing && existing.file !== entry.file) {
    throw new Error(
      `Identifiant de cas « ${entry.testCase.id} » déclaré deux fois :\n  - ${existing.file}\n  - ${entry.file}`,
    );
  }
  registry.set(entry.testCase.id, entry);
}

export function findCase(id: string): RegisteredCase | undefined {
  return registry.get(id);
}

/** Type d'annotation Playwright qui relie un test à son cas de datapool. */
export const CASE_ANNOTATION = 'case';
