import { step } from '@qa/core';
import { SitePage } from './site-page';

export interface LoginInput {
  username: string;
  password: string;
  rememberMe?: boolean;
}

/** Page « Login Form » — /elements/login-form */
export class LoginFormPage extends SitePage {
  protected readonly path = '/elements/login-form';

  readonly usernameInput = this.testId('login-username');
  readonly passwordInput = this.testId('login-password');
  readonly rememberMeCheckbox = this.testId('login-remember');
  readonly submitButton = this.testId('login-submit');
  readonly successMessage = this.testId('login-success');
  readonly errorMessage = this.testId('login-error');
  readonly attemptsRemaining = this.testId('attempts-remaining');

  protected override async waitUntilReady(): Promise<void> {
    await this.submitButton.waitFor({ state: 'visible' });
    await this.waitUntilInteractive();
  }

  @step('Saisir l’identifiant « {0.username} » et le mot de passe')
  async fillCredentials(input: LoginInput): Promise<void> {
    await this.usernameInput.fill(input.username);
    await this.passwordInput.fill(input.password);
    await this.rememberMeCheckbox.setChecked(input.rememberMe ?? false);
  }

  @step('Cliquer sur « Log in »')
  async submit(): Promise<void> {
    await this.submitButton.click();
  }

  async login(input: LoginInput): Promise<void> {
    await this.fillCredentials(input);
    await this.submit();
  }
}
