import { expect, test } from 'vitest';
import { createGame } from '../src/core/game.ts';
import type { Tale } from '../src/core/types.ts';
import type { Hamlet } from '../src/pastimes/hamlet/rules.ts';
import { pastimes } from '../src/pastimes/index.ts';
import { rooms } from '../src/rooms.ts';
import { twists } from '../src/twists/index.ts';
import { LARGE, nextOf, Standing } from '../src/ui/large.ts';
import { MANNERS, play } from './players.ts';

/** What is large is there until somebody has read it, what happened first is told first, and little is large. */

test('it stands until somebody who was there for long enough goes on to something else', () => {
  const line = new Standing(0, 10_000);
  const sees = (from: number, to: number) => { for (let t = from; t <= to; t += 500) line.passes(t, true); };
  sees(0, 1000);
  // The press that brought it about says nothing, nor does one before anybody can have read it.
  expect(line.stirs(1000)).toBe(false);
  sees(1000, 9000);
  expect(line.stirs(9000)).toBe(false);
  expect(line.rested).toBe(false);
  sees(9000, 11_500);
  expect(line.rested).toBe(true);
  expect(line.stirs(11_500)).toBe(true);
});

test('whoever looks up after minutes finds it, and has time to read it', () => {
  const line = new Standing(0, 10_000);
  line.passes(500, true);
  expect(line.stirs(500)).toBe(false);
  line.passes(240_000, true);
  expect(line.stirs(240_000)).toBe(false);
  line.passes(245_000, true);
  expect(line.stirs(245_000)).toBe(false);
  line.passes(251_000, true);
  expect(line.stirs(251_000)).toBe(true);
});

test('behind a sheet nobody reads it', () => {
  const line = new Standing(0, 10_000);
  line.stirs(0);
  line.passes(30_000, false);
  expect(line.stirs(30_000)).toBe(false);
  expect(line.rested).toBe(false);
});

const tale = (kind: string, w: number, p = 'hamlet'): Tale => ({ at: 0, p, kind, d: {}, w, h: 0, card: 0 });
const kinds = (all: readonly Tale[]) => all.map((t) => t.kind);
/** What is said, one after the other, by weight, where nothing keeps anything back. */
function said(all: readonly Tale[]): string[] {
  const out: string[] = [];
  for (let left = all; ;) {
    const x = nextOf(left, (t) => -t.w, (t) => t.w >= 12);
    if (!x) return out;
    out.push(x.next.kind);
    left = x.rest;
  }
}

test('of one place what happened first is told first, and what is not worth waiting for is left out', () => {
  expect(said([tale('river', 12), tale('small', 3), tale('went', 14), tale('after', 3)])).toEqual(['river', 'went', 'after']);
  // Another place has its own order.
  expect(said([tale('cake', 4, 'bazaar'), tale('went', 14)])).toEqual(['went', 'cake']);
  // What nobody is to hear yet waits, and nothing is lost by that.
  const { next, rest } = nextOf([tale('later', 20), tale('now', 4)], (t) => (t.w === 20 ? Infinity : 0), (t) => t.w >= 12)!;
  expect([next.kind, kinds(rest)]).toEqual(['now', ['later']]);
  expect(nextOf([tale('later', 20)], () => Infinity, () => true)).toBeUndefined();
  expect(nextOf([], () => 0, () => true)).toBeUndefined();
});

test('what has been answered is not asked any more', () => {
  const { tales } = pastimes.find((p) => p.id === 'hamlet')!;
  const life = play(createGame(pastimes, twists, rooms), MANNERS[0]!, 1, { now: 1300 }).life;
  const s = structuredClone(life.pastimes.hamlet!.s) as Hamlet;
  Object.assign(s, { waits: 'road', holder: 1, word: { who: 7, given: false, till: 99 } });
  const asked = ['holds', 'outside', 'overdue', 'word-asked'];
  expect(asked.map((x) => tales[x]!.stays!(s))).toEqual(asked.map(() => true));
  Object.assign(s, { waits: '', holder: 0, word: { ...s.word, given: true } });
  expect(asked.map((x) => tales[x]!.stays!(s))).toEqual(asked.map(() => false));
});

test('a handful of things in an hour are large', () => {
  const game = createGame(pastimes, twists, rooms);
  const large = new Map<string, number>();
  const step = game.step.bind(game);
  Object.defineProperty(game, 'step', { value: (...[life, input, witness]: Parameters<typeof step>) => {
    const next = step(life, input, witness);
    for (const t of next.lately) if (t.w >= LARGE && !t.quiet) large.set(`${t.p}.${t.kind} ${t.at}`, t.at);
    return next;
  } });
  play(game, MANNERS[0]!, 1, { now: 3600 });
  expect(large.size).toBeGreaterThanOrEqual(6);
  expect(large.size).toBeLessThanOrEqual(15);
  expect([...large.keys()].some((x) => x.startsWith('hamlet.found-road'))).toBe(true);
});
