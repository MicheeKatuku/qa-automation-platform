import { BasePage } from '@qa/core';

/**
 * Socle des pages du portail : la connexion (clients.ia.ca) et l'espace membre (iac.secureweb.inalco.com).
 *
 * Chaque application a son propre signal « la page réagit aux actions de l'utilisateur » (PracticeQA attend
 * l'élément <next-route-announcer> de Next.js). Celui du portail n'est pas encore connu : on attend l'événement
 * « load ». Le premier échec de type « clic sans effet » ou « formulaire soumis vide » désignera le vrai
 * signal ; il se déclare ici, une seule fois, pour toutes les pages.
 */
export abstract class PortailPage extends BasePage {
  protected async waitUntilInteractive(): Promise<void> {
    await this.page.waitForLoadState('load');
  }
}
