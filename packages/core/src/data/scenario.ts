import { test as base, type TestDetails } from '@playwright/test';
import { caseDetails, caseTitle, scenarioDetails, scenarioTitle } from '../reporting/case-details';
import type { BaseCase, Datapool } from './datapool';

interface Tracker {
  pool: Datapool<BaseCase>;
  declared: Set<string>;
}

let activeTracker: Tracker | undefined;

/**
 * Bloc describe d'un scénario de datapool.
 *
 * À la fin de la collecte, il vérifie que chaque cas du datapool a été déclaré comme test :
 * un cas qu'aucun filtre ne retient est une perte silencieuse de couverture, on la refuse.
 */
export function describeScenario<C extends BaseCase>(pool: Datapool<C>, body: () => void): void {
  base.describe(scenarioTitle(pool.scenario), scenarioDetails(pool.scenario), () => {
    const previous = activeTracker;
    const tracker: Tracker = { pool, declared: new Set<string>() };
    activeTracker = tracker;
    try {
      body();
    } finally {
      activeTracker = previous;
    }
    const missing = pool.cases.filter((testCase) => !tracker.declared.has(testCase.id)).map((testCase) => testCase.id);
    if (missing.length > 0) {
      throw new Error(
        `${pool.file}\nCas jamais déclarés comme tests : ${missing.join(', ')}.\n` +
          'Vérifiez les filtres passés à forEachCase : chaque cas doit être retenu par exactement un groupe.',
      );
    }
  });
}

function withSkipReason(details: TestDetails, reason: string): TestDetails {
  const annotations = details.annotation === undefined ? [] : [details.annotation].flat();
  return { ...details, annotation: [...annotations, { type: 'skip', description: reason }] };
}

/**
 * Déclare un test par cas du datapool (éventuellement filtré). Chaque test est indépendant :
 * l'échec d'un cas n'empêche jamais l'exécution des suivants.
 *
 *   forEachCase(pool, (tc) => {
 *     test(caseTitle(tc), caseDetails(pool.scenario, tc), async ({ loginPage, steps }) => { ... });
 *   }, (tc) => tc.expected.outcome === 'success');
 *
 * Un cas `enabled: false` est déclaré « ignoré » avec sa raison : il reste visible dans les rapports.
 */
export function forEachCase<C extends BaseCase, N extends C>(
  pool: Datapool<C>,
  declare: (testCase: N) => void,
  where: (testCase: C) => testCase is N,
): void;
export function forEachCase<C extends BaseCase>(
  pool: Datapool<C>,
  declare: (testCase: C) => void,
  where?: (testCase: C) => boolean,
): void;
export function forEachCase<C extends BaseCase>(
  pool: Datapool<C>,
  declare: (testCase: C) => void,
  where?: (testCase: C) => boolean,
): void {
  for (const testCase of pool.cases) {
    if (where && !where(testCase)) continue;
    if (activeTracker && activeTracker.pool === (pool as Datapool<BaseCase>)) {
      if (activeTracker.declared.has(testCase.id)) {
        throw new Error(`${pool.file} : le cas ${testCase.id} est retenu par plusieurs groupes de forEachCase`);
      }
      activeTracker.declared.add(testCase.id);
    }
    if (!testCase.enabled) {
      const reason = testCase.skipReason ?? 'Cas désactivé dans le datapool';
      base.skip(caseTitle(testCase), withSkipReason(caseDetails(pool.scenario, testCase), reason), () => {});
      continue;
    }
    declare(testCase);
  }
}
