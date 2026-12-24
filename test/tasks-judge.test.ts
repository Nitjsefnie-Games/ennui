import { expect, test } from 'vitest';
import { countDeed, judgeNight, lookAt, newTally } from '../src/core/tasks.ts';
import type { Ctx, IfCard, Life, Need, Pastime } from '../src/core/types.ts';

/** What somebody asks of a night is counted in one way, whether that night has been or is only tried. */

const pond = { senses: { frogs: { say: 'the frogs', read: (s: number) => s } } } as unknown as Pastime;
const pastimes = new Map([['pond', pond]]);
const pondOf = (frogs: number) => ({ pastimes: { pond: { s: frogs } } }) as unknown as Life;
const look = () => ({}) as Ctx;
const frogs = (op: 'atLeast' | 'under', v: number): IfCard => ({ p: 'pond', key: 'frogs', op, v });
const needs: readonly Need[] = [
  { say: 'splashes, two at most', of: 'tale', name: 'pond.splash', most: 2 },
  { say: 'stones thrown, one at least', of: 'deed', name: 'pond.throw', least: 1 },
  { say: 'one frog or two, for half of the night', of: 'time', so: [frogs('atLeast', 1), frogs('under', 3)], least: 500 },
  { say: 'no frog as you go', of: 'evening', so: frogs('under', 1) },
  { say: 'three frogs when you are back', of: 'morning', so: frogs('atLeast', 3) },
];
function night(seen: readonly number[], splashes: number, throws: number) {
  const tally = newTally(0, needs);
  for (const n of seen) lookAt(tally, needs, pondOf(n), pastimes, look);
  for (let i = 0; i < throws; i++) countDeed(tally, needs, 'pond.throw', 1);
  countDeed(tally, needs, 'pond.sit', 2);
  return judgeNight(needs, { counts: { 'pond.splash': splashes } }, tally);
}

test('a night is what was asked for when each thing that was asked for is so', () => {
  expect(night([0, 1, 2, 3], 2, 1)).toEqual([2, 1, 500, 1, 1].map((n) => ({ n, ok: true })));
});

test('of a night that is not it is known by how much each thing was missed', () => {
  expect(night([1, 3, 4, 0], 3, 0)).toEqual([3, 0, 250, 0, 0].map((n) => ({ n, ok: false })));
});

test('what is asked of a place that has not opened is not so', () => {
  const tally = newTally(0, needs);
  lookAt(tally, needs, { pastimes: {} }, pastimes, look);
  expect(judgeNight(needs, { counts: {} }, tally).map((x) => x.ok)).toEqual([true, false, false, false, false]);
});
