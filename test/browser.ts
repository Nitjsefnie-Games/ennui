import { spawn, type ChildProcess } from 'node:child_process';
import { existsSync, mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { delimiter, join } from 'node:path';

const NAMES = ['google-chrome', 'google-chrome-stable', 'chromium', 'chromium-browser', 'chrome'];
/** The browser that is there: the one that `ENNUI_BROWSER` names, or the first on the path. */
export const browser: string | undefined = process.env.ENNUI_BROWSER
  ?? (process.env.PATH ?? '').split(delimiter).flatMap((dir) => NAMES.map((name) => join(dir, name))).find((x) => existsSync(x));

/** Takes away what a browser had for itself. It may be writing there still. */
const gone = (home: string) => rmSync(home, { recursive: true, force: true, maxRetries: 5 });

type Answer = { result?: Record<string, unknown>; error?: { message: string } };

/** A browser without a window, asked in the browser's own protocol. */
export class Browser {
  #n = 0;
  readonly #asked = new Map<number, (x: Answer) => void>();
  readonly #process: ChildProcess;
  readonly #home: string;
  readonly #socket: WebSocket;
  readonly #left: () => void;

  private constructor(process: ChildProcess, home: string, socket: WebSocket, left: () => void) {
    [this.#process, this.#home, this.#socket, this.#left] = [process, home, socket, left];
    socket.onmessage = ({ data }) => {
      const { id, ...answer } = JSON.parse(String(data)) as Answer & { id?: number };
      const waits = this.#asked.get(id ?? 0);
      if (typeof waits === 'function') waits(answer);
      this.#asked.delete(id ?? 0);
    };
  }

  static async open(file: string): Promise<Browser> {
    const home = mkdtempSync(join(tmpdir(), 'ennui-'));
    const args = ['--headless', '--no-sandbox', '--disable-gpu', '--hide-scrollbars', '--no-first-run', '--remote-debugging-port=0', `--user-data-dir=${home}`, 'about:blank'];
    const child = spawn(file, args, { stdio: ['ignore', 'ignore', 'pipe'] });
    // Whoever has opened it may throw before they close it, and nothing can be waited for by then.
    const left = () => {
      child.kill('SIGKILL');
      // Those that it has started go on writing there until they have noticed.
      for (let n = 0; n < 20 && existsSync(home); n++) {
        gone(home);
        Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, 100);
      }
    };
    process.on('exit', left);
    const at = await new Promise<string>((found, lost) => {
      let said = '';
      child.stderr.on('data', (x) => {
        said += String(x);
        const url = /DevTools listening on (\S+)/.exec(said)?.[1];
        if (url) found(url);
      });
      child.on('exit', () => lost(new Error(`The browser has gone: ${said}`)));
    });
    const socket = new WebSocket(at);
    await new Promise((open, failed) => { socket.onopen = open; socket.onerror = failed; });
    return new Browser(child, home, socket, left);
  }

  async ask(method: string, params: Record<string, unknown> = {}, sessionId?: string): Promise<Record<string, unknown>> {
    const id = ++this.#n;
    const { result, error } = await new Promise<Answer>((done) => {
      this.#asked.set(id, done);
      this.#socket.send(JSON.stringify({ id, method, params, sessionId }));
    });
    if (error) throw new Error(`${method}: ${error.message}`);
    return result!;
  }

  /** A page of its own that is so large, with nothing on it yet. */
  async page([width, height]: readonly [number, number]): Promise<Page> {
    const { browserContextId } = await this.ask('Target.createBrowserContext');
    const { targetId } = await this.ask('Target.createTarget', { url: 'about:blank', browserContextId, width, height });
    const { sessionId } = await this.ask('Target.attachToTarget', { targetId, flatten: true });
    const ask = (method: string, params?: Record<string, unknown>) => this.ask(method, params, sessionId as string);
    await ask('Page.enable');
    await ask('Emulation.setDeviceMetricsOverride', { width, height, deviceScaleFactor: 1, mobile: true });
    await ask('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-reduced-motion', value: 'reduce' }] });
    return { ask, close: () => this.ask('Target.disposeBrowserContext', { browserContextId }) };
  }

  async close(): Promise<void> {
    const ended = new Promise((done) => this.#process.on('exit', done));
    this.#socket.close();
    this.#process.kill();
    await ended;
    gone(this.#home);
    process.off('exit', this.#left);
  }
}

export interface Page {
  ask(method: string, params?: Record<string, unknown>): Promise<Record<string, unknown>>;
  close(): Promise<unknown>;
}

/** What a function comes to on a page. It is sent there as it is written, so it knows nothing but what it is given. */
export async function on<A extends unknown[], R>(page: Page, does: (...args: A) => R, ...args: A): Promise<Awaited<R>> {
  const { result: { objectId } } = await page.ask('Runtime.evaluate', { expression: 'globalThis' }) as { result: { objectId: string } };
  const { result, exceptionDetails } = await page.ask('Runtime.callFunctionOn', { functionDeclaration: String(does), objectId, arguments: args.map((value) => ({ value })), returnByValue: true, awaitPromise: true }) as { result: { value: Awaited<R> }; exceptionDetails?: { exception?: { description?: string } } };
  if (exceptionDetails) throw new Error(exceptionDetails.exception?.description ?? 'The page has thrown something');
  return result.value;
}

/** On a page before the game begins: it is a moment after the save was written. */
export function soon(): void {
  const now = Date.now.bind(Date);
  const by = JSON.parse(localStorage.getItem('ennui')!).wall + 5000 - now();
  Date.now = () => now() + by;
}
export const pause = (ms: number) => new Promise((done) => setTimeout(done, ms));
/** Waits until something on the page is so. A page that is on its way to another has no answer. */
export async function until(page: Page, is: () => boolean, tries = 300): Promise<void> {
  for (let n = 0; !(await on(page, is).catch(() => false)); n++) {
    if (n === tries) throw new Error(`It has never been so: ${is}`);
    await pause(100);
  }
}
export const press = (page: Page, name: string) => on(page, (name) => {
  const root = [...document.querySelectorAll('dialog[open]')].at(-1) ?? document;
  const it = [...root.querySelectorAll<HTMLElement>('button:not([disabled]), summary')].find((x) => x.checkVisibility() && (x.getAttribute('aria-label') ?? x.innerText).includes(name));
  it?.click();
  return !!it;
}, name);
