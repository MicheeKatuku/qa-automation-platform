#!/usr/bin/env node
/**
 * Contrôle de traçabilité datapool ↔ spécification Gherkin.
 *
 * Pour chaque datapool : le champ `scenario.specification` désigne un fichier .scenario.md existant, ce fichier
 * cite l'identifiant du scénario (SC-…) et chacun de ses cas (TC-…). Un cas ajouté au datapool sans être décrit
 * dans la spécification, ou une spécification renommée, fait échouer `npm run ci:verify`.
 *
 * Usage : node scripts/check-traceability.mjs   (depuis projects/assurance-collective)
 */
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import path from 'node:path';

const root = path.resolve(import.meta.dirname, '..');
const datapoolDir = path.join(root, 'datapool');

/** Tous les fichiers *.datapool.json, récursivement. */
function* datapools(dir) {
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) yield* datapools(full);
    else if (entry.name.endsWith('.datapool.json')) yield full;
  }
}

const problems = [];
let scenarios = 0;
let cases = 0;
for (const file of datapools(datapoolDir)) {
  const where = path.relative(root, file);
  const { scenario, cases: poolCases = [] } = JSON.parse(readFileSync(file, 'utf8'));
  scenarios += 1;
  cases += poolCases.length;
  if (!scenario?.specification) {
    problems.push(`${where} : champ scenario.specification absent`);
    continue;
  }
  const spec = path.join(root, scenario.specification);
  if (!existsSync(spec)) {
    problems.push(`${where} : spécification introuvable (${scenario.specification})`);
    continue;
  }
  const text = readFileSync(spec, 'utf8');
  if (!text.includes(scenario.id)) problems.push(`${scenario.specification} : ne cite pas ${scenario.id}`);
  for (const testCase of poolCases) {
    if (!text.includes(testCase.id)) problems.push(`${scenario.specification} : ne cite pas ${testCase.id} (${where})`);
  }
}

if (problems.length > 0) {
  console.error(`✗ Traçabilité incomplète :\n  • ${problems.join('\n  • ')}`);
  process.exit(1);
}
console.log(`✓ Traçabilité : ${scenarios} scénarios et ${cases} cas reliés à leur spécification Gherkin.`);
