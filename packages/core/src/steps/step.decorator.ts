import { test } from '@playwright/test';
import { MASK, isSensitiveKey, maskDeep } from '../security/masking';

function render(value: unknown): string {
  if (value === undefined) return '';
  if (typeof value === 'string') return value;
  return JSON.stringify(maskDeep(value));
}

/** Remplace {0}, {1}… et {0.champ} par les arguments de la méthode (champs sensibles masqués). */
function formatTitle(template: string, args: unknown[]): string {
  return template.replace(/\{(\d+)(?:\.([\w.]+))?\}/g, (_match, index: string, propPath?: string) => {
    let value: unknown = args[Number(index)];
    if (propPath) {
      for (const key of propPath.split('.')) {
        if (isSensitiveKey(key)) return MASK;
        value = value !== null && typeof value === 'object' ? (value as Record<string, unknown>)[key] : undefined;
      }
    }
    return render(value);
  });
}

/**
 * Décorateur de méthode de Page Object : l'appel apparaît comme une sous-étape dans les rapports.
 *
 *   @step('Saisir l’identifiant {0}')
 *   async fillUsername(username: string) { ... }
 *
 * L'option box rattache une éventuelle erreur à la ligne du test qui a appelé la méthode.
 * N'utilisez pas de champs privés JavaScript (#champ) dans une classe décorée : Playwright ne les
 * transpile pas ; préférez le mot-clé TypeScript `private`.
 */
export function step(title?: string) {
  return function decorate<This extends object, Args extends unknown[], R>(
    target: (this: This, ...args: Args) => Promise<R>,
    context: ClassMethodDecoratorContext<This, (this: This, ...args: Args) => Promise<R>>,
  ) {
    const methodName = String(context.name);
    return function replacement(this: This, ...args: Args): Promise<R> {
      const name = title ? formatTitle(title, args) : `${this.constructor.name}.${methodName}`;
      return test.step(name, () => target.call(this, ...args), { box: true });
    };
  };
}
