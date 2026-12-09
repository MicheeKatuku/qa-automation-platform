import type { BrowserContext, Page } from '@playwright/test';

/** Traces qu'un site peut laisser dans le navigateur, et que la navigation privée doit effacer. */
export type BrowserTrace = 'localStorage' | 'cookie' | 'indexedDB';

const PROBE_PAGE = `<!doctype html><html lang="fr"><head><meta charset="utf-8"><title>Sonde de navigation privée</title>
<style>body{font:16px system-ui,sans-serif;margin:48px;color:#16181c}code{background:#eee;padding:2px 6px}</style></head>
<body><h1>Sonde de navigation privée</h1><p>Page synthétique servie par le test : aucune requête ne quitte la machine.</p>
<p>Trace observée : <code id="state">—</code></p></body></html>`;

/**
 * Sonde de navigation privée.
 *
 * Elle ouvre une origine fictive (« .test », réservée, jamais résolue sur Internet) dont la page est
 * servie par Playwright lui-même : aucune requête réseau, aucun chargement du site testé. On y écrit
 * une trace (stockage local, cookie persistant, base IndexedDB), puis on la recherche depuis une autre
 * fenêtre. En navigation privée, la trace ne doit jamais traverser d'une fenêtre à l'autre.
 */
export class PrivacyProbe {
  static readonly ORIGIN = 'https://navigation-privee.test';
  private static readonly KEY = 'qa-trace';

  constructor(readonly page: Page) {}

  /** Ouvre la page de la sonde dans la fenêtre de cette sonde. */
  async open(): Promise<void> {
    await this.page.route(`${PrivacyProbe.ORIGIN}/**`, (route) =>
      route.fulfill({ status: 200, contentType: 'text/html; charset=utf-8', body: PROBE_PAGE }),
    );
    await this.page.goto(`${PrivacyProbe.ORIGIN}/`);
  }

  /** Écrit une trace portant la valeur `marker`. Le cookie est persistant (un an) : seule la navigation privée l'efface. */
  async write(trace: BrowserTrace, marker: string): Promise<void> {
    await this.page.evaluate(
      async ({ trace, key, marker }) => {
        if (trace === 'localStorage') localStorage.setItem(key, marker);
        if (trace === 'cookie') document.cookie = `${key}=${marker}; path=/; max-age=31536000; secure; samesite=strict`;
        if (trace === 'indexedDB') {
          await new Promise<void>((resolve, reject) => {
            const open = indexedDB.open(key, 1);
            open.onupgradeneeded = () => open.result.createObjectStore('traces');
            open.onerror = () => reject(open.error ?? new Error('IndexedDB indisponible'));
            open.onsuccess = () => {
              const tx = open.result.transaction('traces', 'readwrite');
              tx.objectStore('traces').put(marker, key);
              tx.oncomplete = () => {
                open.result.close();
                resolve();
              };
              tx.onerror = () => reject(tx.error ?? new Error('écriture IndexedDB refusée'));
            };
          });
        }
        const state = document.getElementById('state');
        if (state) state.textContent = `${trace} = ${marker}`;
      },
      { trace, key: PrivacyProbe.KEY, marker },
    );
  }

  /** Lit la trace ; renvoie null si elle est absente. */
  async read(trace: BrowserTrace): Promise<string | null> {
    return this.page.evaluate(
      async ({ trace, key }) => {
        let value: string | null = null;
        if (trace === 'localStorage') value = localStorage.getItem(key);
        if (trace === 'cookie') {
          const pair = document.cookie.split('; ').find((entry) => entry.startsWith(`${key}=`));
          value = pair ? pair.slice(key.length + 1) : null;
        }
        if (trace === 'indexedDB') {
          value = await new Promise<string | null>((resolve) => {
            const open = indexedDB.open(key, 1);
            open.onupgradeneeded = () => open.result.createObjectStore('traces');
            open.onerror = () => resolve(null);
            open.onsuccess = () => {
              const request = open.result.transaction('traces', 'readonly').objectStore('traces').get(key);
              request.onsuccess = () => {
                open.result.close();
                resolve(typeof request.result === 'string' ? request.result : null);
              };
              request.onerror = () => resolve(null);
            };
          });
        }
        const state = document.getElementById('state');
        if (state) state.textContent = `${trace} = ${value ?? 'absente'}`;
        return value;
      },
      { trace, key: PrivacyProbe.KEY },
    );
  }
}

/**
 * Vrai si le contexte est éphémère. Un contexte persistant (launchPersistentContext) écrit un profil
 * sur le disque et n'est rattaché à aucun objet Browser : Playwright renvoie alors null.
 */
export function isEphemeralContext(context: BrowserContext): boolean {
  return context.browser() !== null;
}
