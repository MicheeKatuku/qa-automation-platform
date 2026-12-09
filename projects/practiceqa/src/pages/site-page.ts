import { BasePage } from '@qa/core';

/**
 * Socle des pages de PracticeQAAutomation, application Next.js rendue côté serveur.
 *
 * Champs et boutons sont visibles avant que le script de la page ne leur attache un comportement
 * (« hydratation »). Un clic trop précoce soumet alors le formulaire de façon native : la page se recharge,
 * vide, sans aucun message. La trace d'un échec de TC-LOGIN-001 le montre (navigation vers « login-form? »),
 * même après l'événement « load ».
 *
 * État observable retenu : Next.js insère l'élément <next-route-announcer> côté client, une fois
 * l'application montée. Sa présence signifie « la page réagit aux actions de l'utilisateur ».
 */
export abstract class SitePage extends BasePage {
  protected async waitUntilInteractive(): Promise<void> {
    await this.page.locator('next-route-announcer').waitFor({ state: 'attached' });
  }
}
