#!/usr/bin/env node
/**
 * Installe les navigateurs demandés par BROWSERS (défaut : edge), et eux seuls.
 *
 * Une seule source de vérité : le catalogue de @qa/core (noms, alias, ordre de priorité, nom
 * d'installation). GitHub, GitLab et Azure appellent ce script au lieu de répéter la liste ; Jenkins,
 * dont les conteneurs n'ont pas les droits root, utilise l'image ci/playwright-edge.Dockerfile.
 *
 *   node scripts/install-browsers.mjs               # navigateurs seuls (image Docker Playwright, poste)
 *   node scripts/install-browsers.mjs --with-deps   # + dépendances système (agent Linux nu)
 *
 * Edge (msedge) n'est pas embarqué par Playwright : sur Linux il s'installe depuis le dépôt apt de
 * Microsoft (droits root, obtenus via sudo si besoin) ; sur Windows il est déjà présent et l'installation
 * est simplement signalée comme existante.
 */
import { spawnSync } from 'node:child_process';
import { BROWSER_PROFILES, loadDotenv, parseBrowsers } from '@qa/core';

loadDotenv();
const value = process.env.BROWSERS?.trim();
const browsers = parseBrowsers(value && value !== '$(BROWSERS)' ? value : 'edge');

/* Parcours hybrides : premier navigateur Chromium demandé, sinon Edge (même règle que playwright.config.ts). */
if (!browsers.some((name) => BROWSER_PROFILES[name].engine === 'chromium')) browsers.unshift('edge');

const targets = [...new Set(browsers.map((name) => BROWSER_PROFILES[name].installName))];
console.log(`Navigateurs à installer : ${browsers.map((name) => BROWSER_PROFILES[name].label).join(', ')}`);

const result = spawnSync('npx', ['playwright', 'install', ...process.argv.slice(2), ...targets], {
  stdio: 'inherit',
  shell: process.platform === 'win32',
});
process.exit(result.status ?? 1);
