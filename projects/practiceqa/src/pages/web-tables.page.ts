import type { Locator } from '@playwright/test';
import { step } from '@qa/core';
import { SitePage } from './site-page';

export type SortColumn = 'id' | 'customer' | 'amount' | 'date' | 'status';

/** Page « Web Tables » — /elements/web-tables (sélection de lignes et tri multi-pages) */
export class WebTablesPage extends SitePage {
  protected readonly path = '/elements/web-tables';

  readonly usersTable = this.testId('users-table');
  readonly selectAllUsers = this.testId('select-all-users');
  readonly selectedUsers = this.testId('selected-users');

  readonly sortableTable = this.testId('sortable-table');
  readonly sortSummary = this.testId('sort-summary');
  readonly sortRows = this.testId('sort-row');
  readonly pageInfo = this.testId('sort-page-info');

  protected override async waitUntilReady(): Promise<void> {
    await this.usersTable.waitFor({ state: 'visible' });
    await this.waitUntilInteractive();
  }

  /** Ligne du tableau des employés contenant tous les textes donnés (nom, équipe, ville…). */
  userRow(...texts: string[]): Locator {
    return texts.reduce((rows, text) => rows.filter({ hasText: text }), this.usersTable.getByTestId('user-row'));
  }

  @step('Cocher la ligne contenant {0} {1}')
  async selectUser(...texts: string[]): Promise<void> {
    await this.userRow(...texts)
      .getByRole('checkbox')
      .check();
  }

  @step('Cocher « Select all users »')
  async selectAll(): Promise<void> {
    await this.selectAllUsers.check();
  }

  @step('Cliquer {1} fois sur l’en-tête de colonne « {0} »')
  async sortBy(column: SortColumn, clicks: number): Promise<void> {
    for (let i = 0; i < clicks; i += 1) await this.testId(`sort-${column}`).click();
  }

  /** Valeurs de la première colonne (Order ID) des lignes affichées. */
  async visibleOrderIds(): Promise<string[]> {
    return this.sortRows.locator('td:first-child').allTextContents();
  }

  @step('Lire les identifiants employés affichés')
  async selectedUserIds(): Promise<string[]> {
    const text = await this.selectedUsers.textContent();
    return (text ?? '')
      .replace(/^Selected:\s*/, '')
      .split(',')
      .map((id) => id.trim())
      .filter(Boolean);
  }
}
