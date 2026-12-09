import { BROWSER_NAMES, defineEnv, parseBrowsers, z } from '@qa/core';

/**
 * Configuration du projet Assurance collective, lue depuis l'environnement (fichier .env de la racine en local,
 * groupe de variables en CI). Toute valeur invalide arrête le lancement avec un message explicite.
 *
 * Les variables propres au projet portent le préfixe AC_ : elles cohabitent sans collision avec celles de
 * PracticeQA dans le même fichier .env.
 */
export const env = defineEnv({
  /** Fournisseur d'identité : la page « Espace Client » où le membre saisit ses identifiants. */
  AC_LOGIN_URL: z.url().default('https://clients.ia.ca'),
  /**
   * Espace membre de l'assurance collective, protégé par la connexion ci-dessus (fédération SAML).
   * C'est l'entrée réelle du membre : y accéder sans session renvoie vers AC_LOGIN_URL, puis la connexion ramène ici.
   */
  AC_PORTAL_URL: z
    .url()
    .default('https://iac.secureweb.inalco.com/HCMWPN10/memberspace/')
    .transform((url) => (url.endsWith('/') ? url : `${url}/`)),

  /**
   * Environnement ciblé. En production, les cas étiquetés @recette-uniquement (écritures, échecs de connexion
   * répétés, contrôles d'autorisation) sont ignorés d'office, même activés dans leur datapool.
   */
  AC_ENVIRONMENT: z.enum(['production', 'recette']).default('production'),

  /*
   * Compte du membre « titulaire ». Secrets : .env local (jamais versionné) ou coffre de la CI.
   * Absents, les cas qui exigent une connexion sont ignorés avec la raison, et la campagne continue.
   */
  AC_USERNAME: z.string().min(1).optional(),
  AC_PASSWORD: z.string().min(1).optional(),
  /** Numéro du contrat consulté par les parcours de l'espace membre (donnée personnelle : jamais dans un fichier versionné). */
  AC_CONTRACT_ID: z
    .string()
    .regex(/^[\w-]+$/, 'numéro de contrat : lettres, chiffres, tirets')
    .optional(),

  /**
   * Navigateurs : edge, chromium, firefox, safari (alias : webkit, msedge), séparés par des virgules.
   * Ils s'exécutent toujours dans l'ordre de priorité (Edge d'abord). Safari est piloté par WebKit, son moteur.
   */
  BROWSERS: z
    .string()
    .default('edge')
    .transform((value, ctx) => {
      try {
        return parseBrowsers(value);
      } catch (error) {
        ctx.addIssue({ code: 'custom', message: (error as Error).message });
        return z.NEVER;
      }
    })
    .pipe(z.array(z.enum(BROWSER_NAMES)).min(1, 'au moins un navigateur')),
  /** Navigation privée (InPrivate, incognito, privatebrowsing) : activée par défaut, à ne désactiver que pour un diagnostic. */
  PRIVATE_BROWSING: z.stringbool().default(true),
  /** Binaire Chromium déjà installé sur la machine (postes verrouillés, images CI personnalisées). Sans effet sur Edge. */
  CHROMIUM_EXECUTABLE_PATH: z.string().optional(),
  HEADLESS: z.stringbool().default(true),
  /*
   * Les quatre réglages suivants portent le préfixe AC_ parce qu'ils protègent le compte et les données du membre :
   * le VIDEO=retain-on-failure ou le WORKERS=4 qu'un .env partagé définit pour PracticeQA ne doivent pas s'appliquer ici.
   *
   * Vidéo et traces désactivées par défaut : l'espace membre affiche des données personnelles (contrats, santé,
   * coordonnées bancaires) et une trace Playwright enregistre aussi les valeurs saisies. À n'activer que pour un
   * diagnostic, sur un compte de test, et sans publier l'artefact.
   */
  AC_VIDEO: z.enum(['off', 'on', 'retain-on-failure', 'on-first-retry']).default('off'),
  AC_TRACE: z.enum(['off', 'on', 'retain-on-failure', 'retain-on-first-failure', 'on-first-retry']).default('off'),

  /** Un seul compte : un worker par défaut, pour ne jamais ouvrir deux sessions simultanées du même membre. */
  AC_WORKERS: z
    .string()
    .regex(/^\d+%?$/, 'nombre de workers (ex. 4) ou pourcentage des cœurs (ex. 50%)')
    .default('1')
    /* Playwright exige un nombre, ou une chaîne en « % » : « 4 » lu dans l'environnement devient 4. */
    .transform((value) => (value.endsWith('%') ? value : Number(value))),
  /** Aucune reprise par défaut : rejouer un cas, c'est rejouer une connexion sur un compte réel. */
  AC_RETRIES: z.coerce.number().int().min(0).max(3).default(0),
  /** Conserver allure-results entre deux commandes pour un rapport cumulé (vidé par défaut à chaque campagne). */
  KEEP_ALLURE_RESULTS: z.stringbool().default(false),
  CI: z.stringbool().default(false),
});
