import { step } from '@qa/core';
import { SitePage } from './site-page';

export type ConsoleUser = 'ravi' | 'meera' | 'admin';

export interface ConsoleRequest {
  method: 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE';
  path: string;
  body?: unknown;
}

/**
 * Console « Try it here » de la page /api-practice : elle envoie, depuis le navigateur,
 * des requêtes vers la Practice API qui tourne en local. C'est le point de jonction des tests hybrides.
 */
export class ApiConsolePage extends SitePage {
  protected readonly path = '/api-practice';

  readonly console = this.testId('api-console');
  readonly portInput = this.testId('api-port');
  readonly checkButton = this.testId('api-check');
  readonly connectionStatus = this.testId('api-conn');
  readonly methodSelect = this.testId('api-method');
  readonly pathInput = this.testId('api-path');
  readonly bodyInput = this.testId('api-body');
  readonly sendButton = this.testId('api-send');
  readonly responseStatus = this.testId('api-status');
  readonly responseBody = this.testId('api-response');

  protected override async waitUntilReady(): Promise<void> {
    await this.console.waitFor({ state: 'visible' });
    await this.waitUntilInteractive();
  }

  @step('Connecter la console au serveur local (port {0})')
  async connect(port: number): Promise<void> {
    await this.portInput.fill(String(port));
    await this.checkButton.click();
    await this.connectionStatus.filter({ hasText: 'Connected' }).waitFor();
  }

  @step('Se connecter dans la console en tant que « {0} »')
  async loginAs(user: ConsoleUser): Promise<void> {
    await this.testId(`api-login-${user}`).click();
    await this.connectionStatus.filter({ hasText: `Logged in as ${user}` }).waitFor();
  }

  @step('Envoyer {0.method} {0.path} depuis la console')
  async send(request: ConsoleRequest): Promise<void> {
    await this.methodSelect.selectOption(request.method);
    await this.pathInput.fill(request.path);
    if (request.body !== undefined) await this.bodyInput.fill(JSON.stringify(request.body, null, 2));
    await this.sendButton.click();
    await this.responseStatus.waitFor({ state: 'visible' });
  }

  /** Corps de la réponse affichée, interprété en JSON. */
  async responseJson<T = unknown>(): Promise<T> {
    return JSON.parse((await this.responseBody.textContent()) ?? 'null') as T;
  }
}
