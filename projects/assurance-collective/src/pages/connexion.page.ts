import type { Locator } from '@playwright/test';
import { step } from '@qa/core';
import { env } from '../config/env';
import type { Credentials } from '../support/accounts';
import { escapeRegExp, labelPattern } from '../support/text';
import { PortailPage } from './portail-page';

/** Nature d'un élément du formulaire, telle que l'écrit un datapool. */
export type FormElementKind = 'champ' | 'bouton' | 'lien';

/**
 * Page « Espace Client » de connexion — clients.ia.ca/account/login.
 *
 * On ne l'ouvre jamais par son adresse nue : sans paramètre fromURI, elle ne sait pas vers quel espace renvoyer
 * le membre. `open()` passe donc par l'espace membre, comme le membre lui-même ; le portail redirige ici
 * (fédération SAML) en conservant la destination dans fromURI.
 *
 * Locators relevés sur une capture d'écran de la page, pas sur son code : aucun data-testid connu, d'où les
 * rôles et libellés accessibles. À confirmer par l'agent qa-scenario-writer (MCP) avant la première campagne.
 */
export class ConnexionPage extends PortailPage {
  protected readonly path = env.AC_PORTAL_URL;

  /** Toute adresse de la page de connexion, quels que soient ses paramètres. */
  readonly urlPattern = new RegExp(`^${escapeRegExp(new URL('/account/login', env.AC_LOGIN_URL).href)}`);

  readonly usernameInput = this.page.getByLabel(labelPattern("Nom d'utilisateur"));
  readonly passwordInput = this.page.getByLabel(labelPattern('Mot de passe'));
  readonly submitButton = this.page.getByRole('button', { name: labelPattern('Me connecter') });

  protected override async waitUntilReady(): Promise<void> {
    await this.submitButton.waitFor({ state: 'visible' });
    await this.waitUntilInteractive();
  }

  /** Élément du formulaire désigné par sa nature et son libellé visible (valeurs lues dans le datapool). */
  element(kind: FormElementKind, name: string): Locator {
    const pattern = labelPattern(name);
    const locate: Record<FormElementKind, () => Locator> = {
      champ: () => this.page.getByLabel(pattern),
      bouton: () => this.page.getByRole('button', { name: pattern }),
      lien: () => this.page.getByRole('link', { name: pattern }),
    };
    return locate[kind]();
  }

  /* L'identifiant n'apparaît pas dans le titre de l'étape : c'est une donnée personnelle, et le rapport circule. */
  @step('Saisir le nom d’utilisateur et le mot de passe du compte')
  async fillCredentials(credentials: Credentials): Promise<void> {
    await this.usernameInput.fill(credentials.username);
    await this.passwordInput.fill(credentials.password);
  }

  /** Texte d'essai, jamais un vrai mot de passe : il sert à vérifier le masquage de la saisie. */
  @step('Saisir un texte d’essai dans le champ « Mot de passe »')
  async typeSampleInPassword(text: string): Promise<void> {
    await this.passwordInput.fill(text);
  }

  @step('Cliquer sur « Me connecter »')
  async submit(): Promise<void> {
    await this.submitButton.click();
  }

  async login(credentials: Credentials): Promise<void> {
    await this.fillCredentials(credentials);
    await this.submit();
  }
}
