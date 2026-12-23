import { readFileSync } from 'node:fs';
import { afterEach, expect, test, vi } from 'vitest';
import { createGame } from '../src/core/game.ts';
import { read, write } from '../src/core/save.ts';
import type { Life, Pastime } from '../src/core/types.ts';
import { pastimes } from '../src/pastimes/index.ts';
import { rooms } from '../src/rooms.ts';
import { twists } from '../src/twists/index.ts';
import { Session } from '../src/ui/session.ts';

afterEach(() => { vi.useRealTimers(); vi.unstubAllGlobals(); });

/** What somebody who looks at a finished pastime changes there, and what they do not change for the others. */

const [QUICK, SLOW, HOUR] = [20, 120, 3600];
interface Mill { days: number }
const mill: Pastime<Mill> = {
  id: 'mill', no: 1, name: 'Mill', v: 1, begin: () => ({ days: 0 }), beats: { looked: QUICK, folded: SLOW },
  beat(s, ctx) {
    s.days += 1;
    if (ctx.counts(SLOW)) ctx.send('flour', 1);
    return ctx.folded && !ctx.looked ? SLOW : QUICK;
  },
  signals: {}, senses: {}, deeds: {}, tales: {},
};
const barn: Pastime<{ flour: number }> = {
  id: 'barn', no: 2, name: 'Barn', v: 1, begin: () => ({ flour: 0 }), beat: () => 7, takes: { flour: (s, n) => { s.flour += n; } },
  signals: {}, senses: {}, deeds: {}, tales: {},
};
const game = createGame([mill, barn] as unknown as Pastime[]);
const start = ((life) => game.step({ ...life, pastimes: { ...life.pastimes, mill: { ...life.pastimes.mill!, folded: true } } }, { do: 'return' }))(game.begin(1));
const days = (l: Life) => (l.pastimes.mill!.s as Mill).days;
const flour = (l: Life) => (l.pastimes.barn!.s as { flour: number }).flour;
const pass = (life: Life, seconds: number, at?: string) => game.step(life, { do: 'pass', to: life.now + seconds, here: at !== undefined, ...(at && { at }) });
/** Two pages, or a page and nobody there, turn about, each for so many seconds. */
function turning(seconds: number, ...pages: { at?: string; for: number }[]): Life {
  let life = start;
  const end = start.now + seconds;
  for (let i = 0; life.now < end; i++) {
    const page = pages[i % pages.length]!;
    life = pass(life, Math.min(page.for, end - life.now), page.at);
  }
  return life;
}

test('a finished place goes at its own pace while it is looked at, and slowly when it is not', () => {
  const [alone, elsewhere, looked] = [pass(start, HOUR), pass(start, HOUR, 'barn'), pass(start, HOUR, 'mill')];
  expect(days(alone) - days(start)).toBe(HOUR / SLOW);
  expect(days(elsewhere)).toBe(days(alone));
  expect(days(looked) - days(start)).toBeGreaterThanOrEqual(HOUR / QUICK - 1);
  expect(days(pass(looked, HOUR)) - days(looked)).toBeLessThanOrEqual(HOUR / SLOW + 1);
  // Whoever turns to it does not sit through the rest of a slow beat.
  const before = pass(start, 30);
  expect(days(pass(before, QUICK, 'mill'))).toBeGreaterThan(days(before));
});

test('what a place sends to the others is as much whether or not somebody looks at it', () => {
  for (const hours of [1, 10]) {
    const plain = flour(pass(start, hours * HOUR));
    expect(plain).toBe((hours * HOUR) / SLOW);
    const ways = [pass(start, hours * HOUR, 'mill'), ...[1, 3, 19, 21, 50, 119, 121].flatMap((n) =>
      [turning(hours * HOUR, { at: 'mill', for: n }, { at: 'barn', for: n }), turning(hours * HOUR, { at: 'mill', for: n }, { for: 3 * n })]),
      // Looks that fall between two rounds, and are over before either.
      turning(hours * HOUR, { for: 20 }, { at: 'mill', for: 15 }, { for: 10 }), turning(hours * HOUR, { at: 'barn', for: 30 }, { at: 'mill', for: 15 })];
    for (const way of ways) {
      expect(flour(way)).toBeLessThanOrEqual(plain + 1);
      expect(flour(way)).toBeGreaterThanOrEqual(plain - 2);
    }
  }
});

test('a look between two rounds brings no more of them to the others, wherever it falls', () => {
  for (const lead of [0, 5, 20, 47, 80, 110]) {
    let life = pass(start, lead, 'barn');
    while (life.now < start.now + HOUR) life = pass(pass(life, 15, 'mill'), 30, 'barn');
    expect(flour(life), `after ${lead} seconds`).toBeLessThanOrEqual(Math.floor((life.now - start.now) / SLOW) + 2);
  }
});

test('going back and forth between pages gains nothing over staying on one', () => {
  const stayed = days(pass(start, HOUR, 'mill'));
  for (const n of [1, 2, 5, 19, 20, 21, 60]) for (const m of [1, 7, 60]) expect(days(turning(HOUR, { at: 'mill', for: n }, { at: 'barn', for: m }))).toBeLessThanOrEqual(stayed);
});

test('whoever comes back to a page after an absence waits for a whole quick beat at most', () => {
  const long = { ...start, pastimes: { ...start.pastimes, mill: { ...start.pastimes.mill!, next: start.now + 4 * SLOW } } };
  expect(days(pass(long, QUICK, 'mill'))).toBe(days(start) + 1);
});

test('watching a page in small steps gives the same life as in one', () => {
  let small = start;
  while (small.now < start.now + HOUR) small = pass(small, 1, 'mill');
  expect(small).toEqual(pass(start, HOUR, 'mill'));
});

test('an old life opens with nobody looking at any page', () => {
  const all = createGame(pastimes, twists, rooms);
  const { life } = read(readFileSync(new URL('./saves/v6-three-finished.json', import.meta.url), 'utf8'), all.pastimes);
  expect(life.at).toBe('');
  expect(Object.values(life.pastimes).filter((p) => p.folded)).toHaveLength(3);
  expect(all.step(life, { do: 'pass', to: life.now + 60, here: true, at: 'hamlet' }).at).toBe('hamlet');
});

test('a page that nobody has touched for ten minutes is looked at by nobody', () => {
  vi.useFakeTimers({ now: 1e12, toFake: ['Date'] });
  const kept = new Map([['ennui', write({ wall: 1e12, life: start })]]);
  vi.stubGlobal('localStorage', { getItem: (k: string) => kept.get(k) ?? null, setItem: (k: string, v: string) => kept.set(k, v) });
  const session = new Session(game);
  session.page = 'mill';
  const wait = (seconds: number) => { for (let i = 0; i < seconds; i++) { vi.advanceTimersByTime(1000); session.catchUp(); } };
  wait(599);
  expect(session.life.at).toBe('mill');
  wait(1);
  expect(session.life.at).toBe('');
  const left = session.life;
  wait(HOUR);
  expect(session.life).toEqual(pass(left, HOUR));
  session.stir();
  wait(1);
  expect(session.life.at).toBe('mill');
});
