#!/usr/bin/env node
/**
 * Sentinelle : « tester les tests ».
 *
 * Le serveur Practice API embarque des anomalies activables (PRACTICE_API_MODE=buggy). On exécute la suite API
 * contre ce serveur défectueux et on exige que CHAQUE anomalie soit détectée par le cas prévu, et qu'aucun autre
 * cas n'échoue. Si un test perd son pouvoir de détection (assertion affaiblie, contrat rendu permissif…), la
 * sentinelle échoue alors que la suite normale resterait verte.
 *
 * Usage : node scripts/check-bug-detection.mjs   (depuis projects/practiceqa, harnais compilé)
 */
import { spawnSync } from 'node:child_process';
import { mkdirSync, readFileSync } from 'node:fs';
import path from 'node:path';

/**
 * Anomalie injectée → cas qui doivent échouer. Les huit anomalies du mode buggy sont couvertes ; B7 l'est par un
 * serveur dédié aux jetons de 2 s (fixture practiceApiWithTokenTtl), dont le cas attend l'expiration réelle.
 */
const EXPECTED_DETECTIONS = {
  B1: ['TC-API-ADM-001'],
  B2: ['TC-API-ADM-004', 'TC-API-ADM-005'],
  B3: ['TC-API-PRD-007'],
  B4: ['TC-API-ACC-001'],
  B5: ['TC-API-ACC-005'],
  B6: ['TC-API-ORD-001'],
  B7: ['TC-API-AUTH-009'],
  B8: ['TC-API-PRD-003'],
};

const reportFile = path.resolve('reports/sentinel/results.json');
mkdirSync(path.dirname(reportFile), { recursive: true });

const run = spawnSync('npx', ['playwright', 'test', '--project=api', '--reporter=json', '--retries=0'], {
  stdio: ['ignore', 'ignore', 'inherit'],
  shell: process.platform === 'win32',
  // KEEP_ALLURE_RESULTS : la sentinelle n'écrit rien dans Allure et ne doit pas effacer la dernière campagne.
  env: {
    ...process.env,
    PRACTICE_API_MODE: 'buggy',
    PLAYWRIGHT_JSON_OUTPUT_NAME: reportFile,
    KEEP_ALLURE_RESULTS: 'true',
  },
});
if (run.error) throw run.error;

/** Parcourt l'arbre du rapport JSON de Playwright et renvoie l'identifiant TC-… et le verdict de chaque cas. */
function* specs(suite) {
  for (const spec of suite.specs ?? []) yield spec;
  for (const child of suite.suites ?? []) yield* specs(child);
}
const report = JSON.parse(readFileSync(reportFile, 'utf8'));
const verdicts = new Map();
for (const suite of report.suites) {
  for (const spec of specs(suite)) {
    const id = /^(TC-[A-Z0-9-]+)/.exec(spec.title)?.[1];
    if (id) verdicts.set(id, spec.ok);
  }
}

const expectedFailures = new Set(Object.values(EXPECTED_DETECTIONS).flat());
const problems = [];
for (const [bug, cases] of Object.entries(EXPECTED_DETECTIONS)) {
  for (const id of cases) {
    if (!verdicts.has(id)) problems.push(`${bug} : le cas ${id} n'a pas été exécuté`);
    else if (verdicts.get(id)) problems.push(`${bug} : le cas ${id} est passé, l'anomalie n'est plus détectée`);
  }
}
for (const [id, ok] of verdicts) {
  if (!ok && !expectedFailures.has(id)) problems.push(`${id} échoue alors qu'aucune anomalie ne le concerne`);
}

if (problems.length > 0) {
  console.error(`\n✗ Sentinelle en échec (${verdicts.size} cas exécutés) :\n  • ${problems.join('\n  • ')}`);
  process.exit(1);
}
console.log(
  `✓ Sentinelle : ${Object.keys(EXPECTED_DETECTIONS).length} anomalies détectées par ${expectedFailures.size} cas, ` +
    `${verdicts.size - expectedFailures.size} autres cas verts.`,
);
