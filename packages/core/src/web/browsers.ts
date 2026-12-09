import {
  devices,
  type LaunchOptions,
  type PlaywrightTestOptions,
  type PlaywrightWorkerOptions,
} from '@playwright/test';

/**
 * Catalogue des navigateurs, du plus prioritaire au moins prioritaire.
 *
 * L'ordre a un sens : c'est celui des projets Playwright, donc celui du rapport, et le premier
 * navigateur de la liste est le navigateur de référence (parcours hybrides, agents IA).
 */
export const BROWSER_NAMES = ['edge', 'chromium', 'firefox', 'safari'] as const;
export type BrowserName = (typeof BROWSER_NAMES)[number];

type Engine = 'chromium' | 'firefox' | 'webkit';

export interface BrowserProfile {
  /** Nom affiché dans les rapports. */
  readonly label: string;
  /** Moteur piloté par Playwright. */
  readonly engine: Engine;
  /** Canal d'un navigateur de marque installé sur la machine (Edge) ; absent = binaire fourni par Playwright. */
  readonly channel?: string;
  /** Profil d'appareil Playwright (agent utilisateur, taille d'écran, échelle). */
  readonly device: string;
  /** Nom à passer à `npx playwright install`. */
  readonly installName: string;
}

export const BROWSER_PROFILES: Readonly<Record<BrowserName, BrowserProfile>> = {
  edge: {
    label: 'Microsoft Edge',
    engine: 'chromium',
    channel: 'msedge',
    device: 'Desktop Edge',
    installName: 'msedge',
  },
  chromium: { label: 'Chromium', engine: 'chromium', device: 'Desktop Chrome', installName: 'chromium' },
  firefox: { label: 'Firefox', engine: 'firefox', device: 'Desktop Firefox', installName: 'firefox' },
  /*
   * Playwright ne pilote pas Safari.app : il pilote WebKit, le moteur de Safari, compilé pour chaque
   * système (Linux et Windows compris) avec le profil « Desktop Safari ». C'est la meilleure approximation
   * automatisable ; une validation sur un vrai Safari macOS reste un contrôle manuel ou une ferme d'appareils.
   */
  safari: { label: 'Safari (WebKit)', engine: 'webkit', device: 'Desktop Safari', installName: 'webkit' },
};

/** Anciens noms et noms de moteur acceptés pour ne casser aucune configuration existante. */
const ALIASES: Readonly<Record<string, BrowserName>> = { webkit: 'safari', msedge: 'edge' };

/**
 * Lit une liste de navigateurs (« edge, firefox, safari ») : alias résolus, doublons retirés,
 * puis remise dans l'ordre de priorité du catalogue, quel que soit l'ordre de saisie.
 * Lève une erreur explicite sur un nom inconnu.
 */
export function parseBrowsers(value: string): BrowserName[] {
  const requested = new Set<BrowserName>();
  for (const raw of value.split(',')) {
    const name = raw.trim().toLowerCase();
    if (!name) continue;
    const resolved = ALIASES[name] ?? name;
    if (!(BROWSER_NAMES as readonly string[]).includes(resolved)) {
      throw new Error(
        `navigateur inconnu « ${raw.trim()} » (attendus : ${BROWSER_NAMES.join(', ')} ; alias : webkit, msedge)`,
      );
    }
    requested.add(resolved as BrowserName);
  }
  return BROWSER_NAMES.filter((name) => requested.has(name));
}

/**
 * Options de lancement de la navigation privée, par moteur.
 *
 * Avec Playwright, chaque test reçoit déjà un contexte neuf et éphémère : profil en mémoire, rien
 * d'écrit sur le disque, rien de partagé avec le test voisin. C'est la définition même d'une fenêtre
 * privée. On le rend en plus explicite au niveau du navigateur, avec le drapeau natif de chacun :
 *   - Edge : --inprivate ; Chromium : --incognito ;
 *   - Firefox : préférence browser.privatebrowsing.autostart (toutes les fenêtres en privé) ;
 *   - WebKit : pas de drapeau, ses contextes non persistants sont son mode « Navigation privée ».
 * Un contexte persistant (launchPersistentContext) ou un storageState réutilisé casserait ce contrat :
 * le scénario SC-WEB-PRIVATE du projet le vérifie à chaque campagne.
 */
export function privateLaunchOptions(name: BrowserName): LaunchOptions {
  switch (name) {
    case 'edge':
      return { args: ['--inprivate'] };
    case 'chromium':
      return { args: ['--incognito'] };
    case 'firefox':
      return { firefoxUserPrefs: { 'browser.privatebrowsing.autostart': true } };
    case 'safari':
      return {};
  }
}

export interface BrowserUseOptions {
  /** Navigation privée (défaut : true). */
  private?: boolean;
  /** Binaire déjà installé (postes verrouillés, images CI personnalisées). */
  executablePath?: string;
}

/**
 * Bloc `use` d'un projet Playwright pour un navigateur du catalogue : profil d'appareil, canal,
 * drapeaux de navigation privée et, au besoin, binaire imposé.
 *
 *   projects: browsers.map((name) => ({ name: `web-${name}`, use: browserUse(name) }))
 */
export function browserUse(
  name: BrowserName,
  options: BrowserUseOptions = {},
): Partial<PlaywrightTestOptions & PlaywrightWorkerOptions> {
  const profile = BROWSER_PROFILES[name];
  const launchOptions: LaunchOptions = {
    ...(options.private === false ? {} : privateLaunchOptions(name)),
    ...(options.executablePath ? { executablePath: options.executablePath } : {}),
  };
  return {
    ...devices[profile.device],
    browserName: profile.engine,
    ...(profile.channel ? { channel: profile.channel } : {}),
    launchOptions,
  };
}
