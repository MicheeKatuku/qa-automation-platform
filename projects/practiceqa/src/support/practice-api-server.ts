import { createHash } from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { LocalService, findFreePort } from '@qa/core';

/** Serveur d'API d'entraînement embarqué (voir tools/practiceqa-api/README.md). */
export const PRACTICE_API_SCRIPT = path.resolve(__dirname, '../../tools/practiceqa-api/practiceqa-api.mjs');
export const PRACTICE_API_SHA256 = '470d9b1eb4c531fcbf516230182de221c4e7cc46694375305f46fc1a44353be3';

export type PracticeApiMode = 'clean' | 'buggy';

export interface PracticeApiServer {
  /** URL de base pour les appels API (boucle locale IPv4). */
  readonly baseURL: string;
  /** Port d'écoute : la console Web du site s'y connecte dans les tests hybrides. */
  readonly port: number;
  /** true = serveur dédié à ce worker, que l'on peut réinitialiser sans gêner personne. */
  readonly isolated: boolean;
  readonly mode: PracticeApiMode;
  stop(): Promise<void>;
}

/**
 * Contrôle d'intégrité : on n'exécute jamais un script tiers dont l'empreinte a changé.
 *
 * L'empreinte officielle est celle du fichier en fins de ligne LF. Une extraction Git sous Windows
 * (core.autocrlf) le réécrit en CRLF sans changer une ligne de code : on ramène donc CRLF à LF avant
 * le calcul. Toute autre modification, même d'un caractère, reste détectée.
 */
export function verifyPracticeApiScript(): void {
  const content = fs.readFileSync(PRACTICE_API_SCRIPT, 'utf8').replace(/\r\n/g, '\n');
  const digest = createHash('sha256').update(content, 'utf8').digest('hex');
  if (digest !== PRACTICE_API_SHA256) {
    throw new Error(
      `Empreinte inattendue pour ${PRACTICE_API_SCRIPT}\n  attendue : ${PRACTICE_API_SHA256}\n  obtenue  : ${digest}\n` +
        'Le fichier a été modifié. Voir tools/practiceqa-api/README.md avant toute mise à jour.',
    );
  }
}

export interface PracticeApiOptions {
  /**
   * Durée de vie des jetons, en secondes entières ≥ 1 (option --token-ttl du serveur, 900 par défaut).
   * Une valeur courte rend l'expiration observable en quelques secondes.
   */
  tokenTtlSeconds?: number;
}

/** Démarre un serveur dédié sur un port libre (nouvelle tentative si le port vient d'être pris). */
export async function startPracticeApi(
  mode: PracticeApiMode,
  label: string,
  options: PracticeApiOptions = {},
): Promise<PracticeApiServer> {
  verifyPracticeApiScript();
  const ttl = options.tokenTtlSeconds === undefined ? [] : [`--token-ttl=${options.tokenTtlSeconds}`];
  let lastError: unknown;
  for (let attempt = 1; attempt <= 3; attempt += 1) {
    const port = await findFreePort();
    try {
      const service = await LocalService.start({
        name: `Practice API (${label})`,
        command: process.execPath,
        args: [PRACTICE_API_SCRIPT, `--port=${port}`, '--quiet', ...(mode === 'buggy' ? ['--buggy'] : []), ...ttl],
        healthUrl: `http://127.0.0.1:${port}/api/health`,
      });
      return { baseURL: `http://127.0.0.1:${port}`, port, isolated: true, mode, stop: () => service.stop() };
    } catch (error) {
      lastError = error;
    }
  }
  throw lastError;
}

/** Serveur existant et partagé (PRACTICE_API_URL) : jamais réinitialisé par les tests. */
export function sharedPracticeApi(baseURL: string, mode: PracticeApiMode): PracticeApiServer {
  const url = new URL(baseURL);
  return {
    baseURL: url.origin,
    port: Number(url.port || (url.protocol === 'https:' ? 443 : 80)),
    isolated: false,
    mode,
    stop: async () => {},
  };
}
