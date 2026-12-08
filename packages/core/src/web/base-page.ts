import type { Locator, Page, Response } from '@playwright/test';

/**
 * Socle des Page Objects.
 *
 * Règles du projet :
 *  - un Page Object expose des intentions métier (login, submit…) et des locators, jamais d'assertion
 *    sur le résultat attendu d'un cas : les vérifications vivent dans les tests, pilotées par le datapool ;
 *  - les locators privilégient l'ordre : getByTestId (attribut de test configuré par le projet) > getByRole > getByLabel ;
 *  - aucune attente fixe (waitForTimeout) : on attend un état observable.
 */
export abstract class BasePage {
  /** Chemin relatif à baseURL, ex. « /compte/connexion ». */
  protected abstract readonly path: string;

  constructor(readonly page: Page) {}

  /** Ouvre la page et attend qu'elle soit prête. */
  async open(query?: Record<string, string>): Promise<Response | null> {
    const search = query ? `?${new URLSearchParams(query).toString()}` : '';
    const response = await this.page.goto(`${this.path}${search}`);
    await this.waitUntilReady();
    return response;
  }

  /** État observable qui signifie « page utilisable ». À surcharger. */
  protected async waitUntilReady(): Promise<void> {
    await this.page.waitForLoadState('domcontentloaded');
  }

  protected testId(id: string): Locator {
    return this.page.getByTestId(id);
  }
}

/** Socle des composants réutilisables (barre de navigation, tableau, modale…), ancrés sur un locator racine. */
export abstract class BaseComponent {
  constructor(protected readonly root: Locator) {}

  protected testId(id: string): Locator {
    return this.root.getByTestId(id);
  }
}
