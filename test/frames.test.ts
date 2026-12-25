import { readFileSync } from 'node:fs';
import { afterEach, beforeEach, expect, test, vi } from 'vitest';
import { again } from '../src/core/again.ts';
import { createGame } from '../src/core/game.ts';
import { OTHERS } from '../src/core/odds.ts';
import { read } from '../src/core/save.ts';
import type { Life } from '../src/core/types.ts';
import { pastimes } from '../src/pastimes/index.ts';
import { rooms } from '../src/rooms.ts';
import { twists } from '../src/twists/index.ts';
import type { Told } from '../src/ui/frames.ts';
import type { Eve } from '../src/ui/odds.ts';

const game = createGame(pastimes, twists, rooms);
const SECONDS = 1200;
const saved = (name: string): Life => game.step(read(readFileSync(new URL(`./saves/${name}.json`, import.meta.url), 'utf8'), game.pastimes).life, { do: 'leave' });
const evening = (): Life => saved('v2-pastime-2');

/** Frames that somebody has asked for, and whoever lives nights elsewhere. */
let waiting: (() => void)[] = [];
let sleepers: Fake[] = [];
let answers: (told: Told) => unknown = () => ({ answer: {} });
/** One that answers when it is told to. */
class Fake {
  told: Told[] = [];
  readonly #hears: Record<string, (e: object) => void> = {};
  constructor() { sleepers.push(this); }
  addEventListener(what: string, hears: (e: object) => void) { this.#hears[what] = hears; }
  postMessage(told: Told) { this.told.push(structuredClone(told)); }
  terminate() {}
  answer() { this.#hears.message!({ data: structuredClone(answers(this.told.at(-1)!)) }); }
  fails() { this.#hears.error!({ message: 'it is ill' }); }
}
const frame = () => { for (const f of waiting.splice(0)) f(); };

beforeEach(() => {
  [waiting, sleepers, answers] = [[], [], () => ({ answer: {} })];
  vi.resetModules();
  vi.stubGlobal('requestAnimationFrame', (f: () => void) => waiting.push(f));
  vi.stubGlobal('navigator', { hardwareConcurrency: 2 });
  vi.stubGlobal('Worker', Fake);
});
afterEach(() => { vi.unstubAllGlobals(); vi.restoreAllMocks(); });

const without = ({ life, habits }: Eve, i: number): Eve => ({ life, habits: habits.filter((_, k) => k !== i) });
/** What the nights with all habits and without the first of them come to, lived in frames until they are known. */
async function oddsInFrames(meanwhile: (n: number) => void) {
  const { inFrames } = await import('../src/ui/frames.ts');
  const { leaving, nightsSoFar, oddsBetween } = await import('../src/ui/odds.ts');
  const life = leaving(game, evening(), 'hamlet');
  const now: Eve = { life, habits: life.habits };
  let odds: unknown;
  inFrames((function* (): Generator<void, void> { odds = yield* oddsBetween(game, SECONDS, without(now, 0), now); })(), () => true);
  for (let n = 0; !odds; n++) { frame(); meanwhile(n); }
  return { odds, nights: nightsSoFar(SECONDS, without(now, 0), now) };
}
/** The same with nobody to live them elsewhere. */
async function oddsHere() {
  vi.resetModules();
  vi.stubGlobal('Worker', undefined);
  return oddsInFrames(() => {});
}

/** Has them answer as the worker does. Gives back what has been answered. */
async function asTheWorker(): Promise<unknown[]> {
  const [hears, says]: [((e: { data: Told }) => void)[], unknown[]] = [[], []];
  vi.stubGlobal('addEventListener', (_: string, f: (e: { data: Told }) => void) => hears.push(f));
  vi.stubGlobal('postMessage', (x: unknown) => says.push(x));
  await import('../src/ui/sleeper.worker.ts');
  answers = (told) => { hears[0]!({ data: told }); return says.at(-1); };
  return says;
}

test('nights that are lived elsewhere come to the same as those that the page lives itself', async () => {
  const says = await asTheWorker();
  const sent = await oddsInFrames(() => { if (sleepers[0]!.told.length > says.length) sleepers[0]!.answer(); });
  const { told } = sleepers[0]!;
  expect(told.length).toBeGreaterThanOrEqual(2 * OTHERS);
  // The evening itself is sent once, for all of the nights that begin with it.
  expect(told.filter((x) => x.comes)).toHaveLength(1);
  expect(sent).toEqual(await oddsHere());
});

test('a night that somebody asks for comes to the same, and so does what kept each habit from doing any good', async () => {
  await asTheWorker();
  const { inFrames, liveOne } = await import('../src/ui/frames.ts');
  const { live } = await import('../src/ui/sleeper.ts');
  const life = saved('v21-asked-for-and-tried');
  for (const what of ['tried', 'why', 'undone', 'close', 'night'] as const) {
    const asked = { what, life, habits: life.habits, seconds: SECONDS };
    const here = live(game, asked);
    let next = here.next();
    while (!next.done) next = here.next();
    let sent: unknown;
    inFrames((function* (): Generator<void, void> { sent = yield* liveOne(game, '', asked); })(), () => true);
    frame();
    sleepers[0]!.answer();
    frame();
    expect(sent, what).toEqual(next.value);
  }
});

test('a night that was given up is not taken for another one that begins with the same evening', async () => {
  const { inFrames } = await import('../src/ui/frames.ts');
  const { tryNights } = await import('../src/ui/trial.ts');
  answers = ({ asked }) => ({ answer: { i: asked.i } });
  const life = evening();
  const page = { first: true };
  const got: unknown[] = [];
  const asks = (is: readonly number[]) => (function* (): Generator<void, void> { got.push(...yield* tryNights(game, is.map((i) => ({ life, i, later: 0 })), [], SECONDS)); })();
  inFrames(asks([5, 6]), () => page.first);
  frame();
  // Somebody is living the first of them as nobody waits for it any more, and the next page has them in another order.
  page.first = false;
  inFrames(asks([6, 5]), () => true);
  for (let n = 0; n < 6; n++) { if (sleepers[0]!.told.length > n) sleepers[0]!.answer(); frame(); }
  expect(got).toEqual([{ i: 6 }, { i: 5 }]);
});

test('two things that nobody saw to in the same minutes are two questions, with an answer each', async () => {
  const { inFrames } = await import('../src/ui/frames.ts');
  const { search } = await import('../src/ui/moment.ts');
  answers = ({ asked }) => ({ answer: asked.sought!.tries.map(() => undefined) });
  const life = saved('v21-asked-for-and-tried');
  const nights = again(game, life, [], life.now + 600);
  let next = nights.next();
  while (!next.done) next = nights.next();
  const was = next.value;
  const left = Object.entries(was.unanswered).filter(([, n]) => n > 0).slice(0, 2);
  expect(left).toHaveLength(2);
  const [habit] = life.habits;
  const page = { first: true };
  left.forEach(([name, n], i) => {
    const [p, key] = name.split('.') as [string, string];
    const matter = { stretch: { left: life, to: life.now + 600, did: [], hands: [] }, call: { p, key, n } };
    inFrames(search(game, matter, was, [], habit!.id, [{ card: 0, draft: habit! }], () => []), () => i > 0 || page.first);
  });
  for (let n = 0; n < 5000 && (sleepers[0]?.told.length ?? 0) < 1; n++) frame();
  // The first is given up while somebody is at it, and the second is not taken for the same.
  page.first = false;
  for (let n = 0; n < 5000 && sleepers[0]!.told.length < 2; n++) { sleepers[0]!.answer(); frame(); }
  expect(sleepers[0]!.told.map(({ asked }) => `${asked.sought!.trouble.call!.p}.${asked.sought!.trouble.call!.key}`)).toEqual(left.map(([name]) => name));
});

test('whoever does not come back, or cannot be told of a night, leaves it to the page', async () => {
  const said = vi.spyOn(console, 'warn').mockImplementation(() => {});
  // The four that begin with it are waited for, and nobody ever answers.
  const ends = (n: number) => { if (n > 50_000) throw new Error('the page waits for ever'); };
  const silent = await oddsInFrames(ends);
  vi.resetModules();
  vi.stubGlobal('Worker', class extends Fake { override postMessage() { throw new Error('it cannot be cloned'); } });
  const unsent = await oddsInFrames(ends);
  expect(said).toHaveBeenCalledTimes(2);
  const here = await oddsHere();
  expect(silent).toEqual(here);
  expect(unsent).toEqual(here);
});

test('where nobody can live them elsewhere, or somebody falls ill, the page lives them itself', async () => {
  const said = vi.spyOn(console, 'warn').mockImplementation(() => {});
  const ill = await oddsInFrames((n) => { if (n === 0) sleepers[0]!.fails(); });
  expect(said).toHaveBeenCalledOnce();
  vi.resetModules();
  vi.stubGlobal('Worker', class { constructor() { throw new Error('not here'); } });
  const none = await oddsInFrames(() => {});
  const here = await oddsHere();
  expect(ill).toEqual(here);
  expect(none).toEqual(here);
});

test('what stands above is asked for first, and what nobody waits for any more is not lived', async () => {
  const { BELOW, BUDGET, inFrames, liveAll } = await import('../src/ui/frames.ts');
  const life = evening();
  const page = { below: true };
  const asks = (seconds: number, n: number) => liveAll(game, Array.from({ length: n }, (_, i) => ({ key: `${seconds} ${i}`, asked: { what: 'brief' as const, life, i: 1, habits: [], seconds }, then() {} })));
  inFrames(asks(2, 3), () => page.below, BELOW);
  inFrames(asks(1, 2), () => true, BUDGET);
  frame();
  const [{ told }] = sleepers as [Fake];
  for (let i = 0; i < 2; i++) { sleepers[0]!.answer(); frame(); }
  expect(told.map((x) => x.asked.seconds)).toEqual([1, 1, 2]);
  page.below = false;
  frame();
  sleepers[0]!.answer();
  frame();
  expect(told).toHaveLength(3);
  expect(waiting).toHaveLength(0);
});

test('whoever is free waits a frame for what matters more before they begin what can wait', async () => {
  const { BELOW, inFrames, liveAll } = await import('../src/ui/frames.ts');
  const life = evening();
  const asks = (seconds: number) => liveAll(game, [{ key: `${seconds}`, asked: { what: 'brief' as const, life, i: 1, habits: [], seconds }, then() {} }]);
  inFrames(asks(3), () => true, BELOW);
  inFrames((function* (): Generator<void, void> { yield* asks(1); yield* asks(2); })(), () => true);
  frame();
  for (let i = 0; i < 2; i++) { sleepers[0]!.answer(); frame(); }
  expect(sleepers[0]!.told.map((x) => x.asked.seconds)).toEqual([1, 2, 3]);
});

test('whoever has begun a night has the others that begin like it, and somebody else begins another', async () => {
  vi.stubGlobal('navigator', { hardwareConcurrency: 3 });
  const { inFrames, liveAll } = await import('../src/ui/frames.ts');
  const life = evening();
  const night = (i: number, seconds: number) => ({ key: `${i} ${seconds}`, asked: { what: 'brief' as const, life, i, habits: [], seconds }, then() {} });
  let over = false;
  inFrames((function* (): Generator<void, void> { yield* liveAll(game, [night(1, 1), night(1, 2), night(2, 1), night(2, 2)]); over = true; })(), () => true);
  // One of them is told of the evening in each frame.
  frame();
  frame();
  for (const x of sleepers) x.answer();
  frame();
  for (const x of sleepers) x.answer();
  frame();
  expect(sleepers.map(({ told }) => told.map(({ asked }) => [asked.i, asked.seconds]))).toEqual([[[1, 1], [1, 2]], [[2, 1], [2, 2]]]);
  expect(over).toBe(true);
});

test('ten things that are found out at once have one frame together, and all of them are found out', async () => {
  const { BUDGET, inFrames } = await import('../src/ui/frames.ts');
  let ms = 0;
  vi.spyOn(performance, 'now').mockImplementation(() => ms);
  const done: number[] = [];
  for (let i = 0; i < 10; i++) inFrames((function* (): Generator<void, void> { for (let k = 0; k < 20; k++) { ms += 4; yield; } done.push(i); })(), () => true);
  while (waiting.length > 0) {
    const begun = ms;
    frame();
    expect(ms - begun).toBeLessThanOrEqual(BUDGET + 4);
  }
  expect(done).toEqual([0, 1, 2, 3, 4, 5, 6, 7, 8, 9]);
});
