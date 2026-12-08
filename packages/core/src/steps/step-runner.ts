import { test } from '@playwright/test';
import type { EvidenceCollector } from '../reporting/evidence';
import { callerLocation } from '../utils/caller-location';

export type StepKeyword = 'given' | 'when' | 'then' | 'and' | 'but' | 'step';
export type ScreenshotPolicy = 'all' | 'failure' | 'off';
export type StepBody<T> = () => Promise<T> | T;

export interface StepOptions {
  /** Désactive la capture de fin d'étape pour cette étape seulement (ex. étape purement API). */
  screenshot?: boolean;
  /** Capture de fin d'étape en pleine page. */
  fullPage?: boolean;
}

const KEYWORDS: Record<'fr' | 'en', Record<StepKeyword, string>> = {
  fr: { given: 'Étant donné', when: 'Quand', then: 'Alors', and: 'Et', but: 'Mais', step: 'Étape :' },
  en: { given: 'Given', when: 'When', then: 'Then', and: 'And', but: 'But', step: 'Step:' },
};

/**
 * Étapes métier d'un scénario, au format Given / When / Then.
 *
 *  - chaque étape devient un test.step nommé, visible dans Allure et dans le rapport Playwright ;
 *  - une capture d'écran est jointe à la fin de chaque étape réussie (politique « all ») ;
 *  - si l'étape échoue, une capture pleine page est jointe à l'étape fautive, puis l'erreur est relancée.
 */
export class StepRunner {
  constructor(
    private readonly evidence: EvidenceCollector,
    private readonly policy: ScreenshotPolicy,
    private readonly language: 'fr' | 'en' = 'fr',
  ) {}

  given<T>(title: string, body: StepBody<T>, options?: StepOptions): Promise<T> {
    return this.run('given', title, body, options);
  }

  when<T>(title: string, body: StepBody<T>, options?: StepOptions): Promise<T> {
    return this.run('when', title, body, options);
  }

  then<T>(title: string, body: StepBody<T>, options?: StepOptions): Promise<T> {
    return this.run('then', title, body, options);
  }

  and<T>(title: string, body: StepBody<T>, options?: StepOptions): Promise<T> {
    return this.run('and', title, body, options);
  }

  but<T>(title: string, body: StepBody<T>, options?: StepOptions): Promise<T> {
    return this.run('but', title, body, options);
  }

  /** Étape neutre, sans mot-clé Gherkin (préparation technique, nettoyage…). */
  step<T>(title: string, body: StepBody<T>, options?: StepOptions): Promise<T> {
    return this.run('step', title, body, options);
  }

  private run<T>(keyword: StepKeyword, title: string, body: StepBody<T>, options: StepOptions = {}): Promise<T> {
    const label = `${KEYWORDS[this.language][keyword]} ${title}`;
    const location = callerLocation();
    return test.step(
      label,
      async () => {
        let result: T;
        try {
          result = await body();
        } catch (error) {
          if (this.policy !== 'off') await this.evidence.screenshot(`ÉCHEC · ${label}`, { failure: true });
          throw error;
        }
        if (this.policy === 'all' && options.screenshot !== false) {
          await this.evidence.screenshot(label, options.fullPage === undefined ? {} : { fullPage: options.fullPage });
        }
        return result;
      },
      location ? { location } : {},
    );
  }
}
