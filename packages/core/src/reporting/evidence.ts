import type { Page, TestInfo } from '@playwright/test';
import { maskDeep } from '../security/masking';

export interface ScreenshotOptions {
  /** Capture prise au moment d'un échec : toujours pleine page. */
  failure?: boolean;
  fullPage?: boolean;
}

/**
 * Collecte les preuves d'exécution d'un test : captures d'écran et pièces jointes JSON/texte.
 *
 * Appelée à l'intérieur d'un test.step, chaque pièce jointe est rattachée à cette étape dans Allure :
 * le lecteur du rapport voit, étape par étape, ce que l'écran montrait ou ce que l'API a répondu.
 * Une capture qui échoue ne doit jamais masquer l'erreur réelle du test : elle est ignorée en silence.
 */
export class EvidenceCollector {
  private page: Page | undefined;
  private sequence = 0;

  constructor(
    private readonly testInfo: TestInfo,
    private readonly defaults: { fullPage: boolean },
  ) {}

  /** Désigne la page à photographier (appelé automatiquement par la fixture `page`). */
  bindPage(page: Page): void {
    this.page = page;
  }

  get hasPage(): boolean {
    return this.page !== undefined && !this.page.isClosed();
  }

  async screenshot(name: string, options: ScreenshotOptions = {}): Promise<void> {
    const page = this.page;
    if (!page || page.isClosed()) return;
    try {
      const body = await page.screenshot({
        fullPage: options.failure ? true : (options.fullPage ?? this.defaults.fullPage),
        animations: 'disabled',
        caret: 'hide',
        timeout: 5_000,
      });
      await this.testInfo.attach(this.label(name), { body, contentType: 'image/png' });
    } catch {
      // Page fermée, navigation en cours, délai dépassé : la capture est facultative, l'erreur du test ne l'est pas.
    }
  }

  async json(name: string, data: unknown): Promise<void> {
    await this.testInfo.attach(this.label(name), {
      body: JSON.stringify(maskDeep(data), null, 2),
      contentType: 'application/json',
    });
  }

  async text(name: string, content: string): Promise<void> {
    await this.testInfo.attach(this.label(name), { body: content, contentType: 'text/plain' });
  }

  private label(name: string): string {
    this.sequence += 1;
    return `${String(this.sequence).padStart(2, '0')} · ${name}`;
  }
}
