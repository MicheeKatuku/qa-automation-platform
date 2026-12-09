#!/usr/bin/env node
/**
 * Construit le manuel technique PDF à partir des chapitres HTML de docs/manuel/chapitres/.
 *
 *   npm run docs:pdf
 *
 * Gabarit : docs/manuel/gabarit.html (styles d'impression, couverture). Chaque chapitre est un fichier
 * « NN-nom.html » inséré dans l'ordre de son numéro. Le sommaire est construit à partir des titres <h1>
 * et <h2> des chapitres. Rendu par Chromium (ou, à défaut, Microsoft Edge) via Playwright.
 */
/* global document -- les fonctions passées à page.evaluate() s’exécutent dans la page */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from '@playwright/test';

const here = path.dirname(fileURLToPath(import.meta.url));
const chaptersDir = path.join(here, 'chapitres');
const output = path.join(here, 'manuel-technique.pdf');

const template = fs.readFileSync(path.join(here, 'gabarit.html'), 'utf8');
const chapters = fs
  .readdirSync(chaptersDir)
  .filter((file) => /^\d{2}-.+\.html$/.test(file))
  .sort()
  .map((file) => fs.readFileSync(path.join(chaptersDir, file), 'utf8'))
  .join('\n');

/* Images locales (src relatif à docs/manuel/) incorporées en data URI : la page est chargée sans URL de base. */
const MIME = { '.png': 'image/png', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.svg': 'image/svg+xml' };
const withImages = (markup) =>
  markup.replace(/src="([^":]+\.(png|jpe?g|svg))"/g, (_match, relative) => {
    const file = path.resolve(here, relative);
    const mime = MIME[path.extname(file).toLowerCase()];
    return `src="data:${mime};base64,${fs.readFileSync(file).toString('base64')}"`;
  });

const version = JSON.parse(fs.readFileSync(path.join(here, '../../package.json'), 'utf8')).version;
const date = new Intl.DateTimeFormat('fr-FR', { month: 'long', year: 'numeric' }).format(new Date());
const html = template
  .replace('<!-- CHAPITRES -->', () => withImages(chapters))
  .replaceAll('{{VERSION}}', version)
  .replaceAll('{{DATE}}', date);

/*
 * Chromium fourni par Playwright (ou celui désigné par CHROMIUM_EXECUTABLE_PATH) ; à défaut, Edge installé
 * sur le poste (Windows, macOS).
 */
async function launch() {
  const executablePath = process.env.CHROMIUM_EXECUTABLE_PATH;
  try {
    return await chromium.launch(executablePath ? { executablePath } : {});
  } catch {
    return chromium.launch({ channel: 'msedge' });
  }
}

const browser = await launch();
const page = await browser.newPage();
await page.setContent(html, { waitUntil: 'load' });
await page.evaluate(() => document.fonts.ready);

/*
 * Sommaire : un lien par chapitre (h1) et par section (h2), avec ancres générées. Le numéro de chapitre
 * (<span class="n">) est affiché dans une colonne à part.
 */
await page.evaluate(() => {
  const toc = document.querySelector('#toc-list');
  if (!toc) return;
  let n = 0;
  document.querySelectorAll('main h1, main h2').forEach((heading) => {
    n += 1;
    heading.id ||= `s${n}`;
    const number = heading.querySelector('.n');
    const title = [...heading.childNodes]
      .filter((node) => node !== number)
      .map((node) => node.textContent)
      .join('')
      .trim();
    const item = document.createElement('li');
    item.className = heading.tagName === 'H1' ? 'toc-h1' : 'toc-h2';
    const link = document.createElement('a');
    link.href = `#${heading.id}`;
    if (number) {
      const num = document.createElement('span');
      num.className = 'toc-n';
      num.textContent = number.textContent.replace(/\D/g, '');
      link.append(num);
    }
    link.append(title);
    item.append(link);
    toc.append(item);
  });
});

await page.pdf({
  path: output,
  format: 'A4',
  printBackground: true,
  displayHeaderFooter: true,
  margin: { top: '20mm', bottom: '20mm', left: '18mm', right: '18mm' },
  headerTemplate: `<div style="width:100%;font:7.5px 'JetBrains Mono',monospace;color:#8A867C;padding:0 18mm;display:flex;justify-content:space-between">
      <span>QA AUTOMATION PLATFORM · MANUEL TECHNIQUE</span><span>v${version}</span></div>`,
  footerTemplate: `<div style="width:100%;font:7.5px 'JetBrains Mono',monospace;color:#8A867C;padding:0 18mm;display:flex;justify-content:space-between">
      <span>${date}</span><span><span class="pageNumber"></span> / <span class="totalPages"></span></span></div>`,
});
await browser.close();
console.log(`✓ Manuel généré : ${path.relative(process.cwd(), output)}`);
