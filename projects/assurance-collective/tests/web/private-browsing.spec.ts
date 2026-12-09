import {
  caseDetails,
  caseTitle,
  describeScenario,
  forEachCase,
  isEphemeralContext,
  PrivacyProbe,
  type StepRunner,
} from '@qa/core';
import type { Page } from '@playwright/test';
import { PrivateBrowsingCase, loadDatapool } from '../../src/datapool';
import { expect, test } from '../../src/fixtures';

const pool = loadDatapool('web/private-browsing.datapool.json', PrivateBrowsingCase);

const traceLabel = {
  localStorage: 'stockage local',
  cookie: 'cookie persistant',
  indexedDB: 'base IndexedDB',
} as const;

/** Étapes communes : ouvrir une fenêtre privée, y déposer la trace du cas, vérifier qu'elle a bien été écrite. */
async function leaveTrace(steps: StepRunner, openWindow: () => Promise<Page>, tc: PrivateBrowsingCase) {
  const { trace, marker } = tc.data;
  let probe!: PrivacyProbe;
  await steps.given('une fenêtre privée est ouverte sur le site', async () => {
    probe = new PrivacyProbe(await openWindow());
    await probe.open();
    expect(isEphemeralContext(probe.page.context()), 'contexte éphémère, sans profil sur le disque').toBe(true);
  });
  await steps.when(`le site y dépose un ${traceLabel[trace]} « ${marker} »`, () => probe.write(trace, marker));
  await steps.and(`le ${traceLabel[trace]} est bien lisible dans cette fenêtre`, async () =>
    expect(await probe.read(trace)).toBe(marker),
  );
  return probe;
}

describeScenario(pool, () => {
  test.describe('Après fermeture de la fenêtre', () => {
    forEachCase(
      pool,
      (tc) => {
        test(caseTitle(tc), caseDetails(pool.scenario, tc), async ({ openWindow, steps }) => {
          const label = traceLabel[tc.data.trace];
          const first = await leaveTrace(steps, openWindow, tc);
          let second!: PrivacyProbe;
          await steps.and('l’utilisateur ferme la fenêtre privée', () => first.page.context().close());
          await steps.and('il ouvre une nouvelle fenêtre privée sur le même site', async () => {
            second = new PrivacyProbe(await openWindow());
            await second.open();
          });
          await steps.then(`le ${label} y est introuvable`, async () =>
            expect(await second.read(tc.data.trace)).toBe(tc.expected.traceInOtherWindow),
          );
        });
      },
      (tc) => tc.data.window === 'after-close',
    );
  });

  test.describe('Fenêtres privées simultanées', () => {
    forEachCase(
      pool,
      (tc) => {
        test(caseTitle(tc), caseDetails(pool.scenario, tc), async ({ openWindow, steps }) => {
          const label = traceLabel[tc.data.trace];
          const first = await leaveTrace(steps, openWindow, tc);
          let second!: PrivacyProbe;
          await steps.and('il ouvre une seconde fenêtre privée, en même temps, sur le même site', async () => {
            second = new PrivacyProbe(await openWindow());
            await second.open();
          });
          await steps.then(`le ${label} y est introuvable`, async () =>
            expect(await second.read(tc.data.trace)).toBe(tc.expected.traceInOtherWindow),
          );
          await steps.and(`la première fenêtre conserve son ${label}`, async () =>
            expect(await first.read(tc.data.trace)).toBe(tc.data.marker),
          );
        });
      },
      (tc) => tc.data.window === 'concurrent',
    );
  });
});
