import { mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { build, preview, type PreviewServer } from 'vite';
import { afterAll, beforeAll, expect, test } from 'vitest';
import type { Life } from '../src/core/types.ts';
import { Browser, browser, on, pause, press, soon, until, type Page } from './browser.ts';

/** What a page says whose evening gives way to another one while it finds something out. */

const seen = test.skipIf(!browser && !process.env.CI);
let [home, server, chrome]: [string, PreviewServer | undefined, Browser | undefined] = ['', undefined, undefined];
beforeAll(async () => {
  if (!browser) return;
  home = mkdtempSync(join(tmpdir(), 'ennui-built-'));
  await build({ logLevel: 'error', build: { outDir: home, emptyOutDir: true } });
  server = await preview({ logLevel: 'silent', build: { outDir: home }, preview: { port: 0, host: '127.0.0.1' } });
  chrome = await Browser.open(browser);
}, 300_000);
afterAll(async () => {
  await chrome?.close();
  await server?.close();
  if (home) rmSync(home, { recursive: true, force: true });
});

type Held = typeof globalThis & { held?: (() => void)[] | undefined };
/** From here on no night is lived elsewhere until the evening has given way. */
const holds = (page: Page) => on(page, () => { (globalThis as Held).held = []; });
/** On a page before the game begins: what it does each half second it does twenty times as often, and nobody else lives a night for as long as they are held. */
function holding(): void {
  const every = setInterval;
  globalThis.setInterval = ((does: () => void, ms: number) => every(does, ms === 500 ? 25 : ms)) as typeof setInterval;
  const send = Worker.prototype.postMessage;
  Worker.prototype.postMessage = function (this: Worker, asked: unknown) {
    const { held } = globalThis as Held;
    if (held) held.push(() => send.call(this, asked)); else send.call(this, asked);
  };
}
/** So many seconds go by at once. */
const later = (page: Page, seconds: number) => on(page, (ms) => { const now = Date.now.bind(Date); Date.now = () => now() + ms; }, seconds * 1000);
/** The morning after the first night of somebody with eight habits. They open something that begins a search, and the evening gives way before it is over: half an hour goes by with no hand on the page, a little at a time, or somebody would have been away. */
async function turning(opening: (page: Page) => Promise<unknown>): Promise<Page> {
  const save = JSON.parse(readFileSync(new URL('./saves/v25-first-morning.json', import.meta.url), 'utf8')) as { life: Life; judged?: unknown };
  delete save.judged;
  // Something is dear, and each of them has done enough to give something back.
  save.life.ennui = 0;
  for (const x of save.life.habits) x.done = 500;
  const [url, page] = [server!.resolvedUrls!.local[0]!, await chrome!.page([390, 664])];
  await page.ask('Page.navigate', { url: `${url}icon.svg` });
  await until(page, () => location.pathname.endsWith('.svg') && document.readyState === 'complete');
  await on(page, (save) => localStorage.setItem('ennui', save), JSON.stringify(save));
  await page.ask('Page.addScriptToEvaluateOnNewDocument', { source: `(${soon})();(${holding})()` });
  await page.ask('Page.navigate', { url });
  await until(page, () => !!document.querySelector('.tabs button'));
  await on(page, () => document.querySelector<HTMLDialogElement>('dialog[open]')?.close());
  await opening(page);
  await pause(500);
  for (let n = 0; n < 50; n++) { await later(page, 50); await pause(60); }
  await on(page, () => { const { held } = globalThis as Held; (globalThis as Held).held = undefined; for (const goes of held!) goes(); });
  return page;
}

for (const [where, keys] of [['the page of the ennui', ['Ennui', 'See which']], ['the page on which several are left out', ['Habits', 'Leave out several']]] as const)
  seen(`every line is still said on ${where}`, async () => {
    const page = await turning(async (page) => { await holds(page); for (const x of keys) { expect(await press(page, x), x).toBe(true); await pause(300); } });
    expect(await on(page, () => [...document.querySelectorAll('dialog[open] small')].filter((x) => x.textContent === '…').length)).toBeGreaterThan(0);
    await until(page, () => ![...document.querySelectorAll('dialog[open] small')].some((x) => x.textContent === '…'));
    await page.close();
  });
seen('the morning says its last sentence once every habit has been judged, and nothing of it is left unsaid', async () => {
  // It is told of a short break by itself, and nobody touches it.
  const page = await turning(async (page) => {
    await later(page, 600);
    await on(page, async () => {
      while (!/It has gone through/.test(document.querySelector('dialog[open] .helps-most')?.textContent ?? '')) await new Promise((done) => setTimeout(done, 5));
      (globalThis as Held).held = [];
    });
  });
  // What it finds out is said behind its headings as well.
  await on(page, () => { for (const x of document.querySelectorAll<HTMLDetailsElement>('dialog[open] .part')) x.open = true; });
  await until(page, () => !/The page (looks|tries|goes)/.test(document.querySelector<HTMLElement>('dialog[open]')!.innerText), 900);
  const { judged, life } = await on(page, () => { dispatchEvent(new Event('pagehide')); return JSON.parse(localStorage.getItem('ennui')!) as { judged: { tried: string; worth: unknown[] }; life: Life }; });
  expect(judged.tried).not.toBe('');
  expect(judged.worth).toHaveLength(life.habits.filter((x) => x.on).length);
  await page.close();
});
seen('where something is lacking the morning has one thing to do about it from the first moment, and what is found later does not take its place', async () => {
  const save = readFileSync(new URL('./saves/v14-pastime-2.json', import.meta.url), 'utf8');
  const [url, page] = [server!.resolvedUrls!.local[0]!, await chrome!.page([390, 664])];
  await page.ask('Page.navigate', { url: `${url}icon.svg` });
  await until(page, () => location.pathname.endsWith('.svg') && document.readyState === 'complete');
  await on(page, (save) => localStorage.setItem('ennui', save), save);
  // Eight hours after somebody has left.
  await page.ask('Page.addScriptToEvaluateOnNewDocument', { source: `{ const [now, by] = [Date.now.bind(Date), ${(JSON.parse(save) as { wall: number }).wall + 8 * 3_600_000} - Date.now()]; Date.now = () => now() + by; }` });
  await page.ask('Page.navigate', { url });
  await until(page, () => !!document.querySelector('dialog[open] .wants-you'));
  const wants = () => on(page, () => [...document.querySelectorAll('dialog[open] .wants-you')].map((x) => [...x.querySelectorAll('.eases button span')].map((y) => y.textContent)));
  const [first] = await wants();
  expect([first!.length, await on(page, () => document.querySelectorAll('dialog[open] .lead > p:first-child').length)]).toEqual([1, 1]);
  await pause(4000);
  expect(await wants()).toEqual([first]);
  expect(await on(page, () => [...document.querySelectorAll('dialog[open] .part > summary')].map((x) => x.textContent))).toContain('What would help most');
  await page.close();
});
