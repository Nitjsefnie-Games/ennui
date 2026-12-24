import { expect, test } from 'vitest';
import type { Tale } from '../src/core/types.ts';
import { TASKS } from '../src/twists/tasks.ts';
import { isOfMorning, lookingUp, Missed } from '../src/ui/missed.ts';

/** What nobody could read on the page can be read in the Chronicle: little of it, and once. */

const tale = (at: number, w: number): Tale => ({ at, p: 'hamlet', kind: `k${at}`, d: {}, w, h: 0, card: 0 });
const said = (all: readonly Tale[]) => all.map((t) => t.at);

test('of all that was missed the few that matter most are kept, the last one first, and no talk', () => {
  const missed = new Missed();
  missed.add(tale(1, 9), tale(2, 2), tale(3, 4), tale(4, 5), tale(5, 6), tale(6, 7), tale(7, 8));
  expect(said(missed.show())).toEqual([7, 6, 5, 4, 1]);
  // The same thing is not missed twice.
  missed.add(tale(8, 9), tale(8, 9));
  expect(said(missed.show())).toEqual([8]);
});

test('what has been read after all is not among them, and what has been shown goes once there is something else', () => {
  const missed = new Missed();
  missed.add(tale(1, 9), tale(2, 9));
  missed.reads(tale(1, 9));
  expect(said(missed.show())).toEqual([2]);
  // Whoever goes back to that page finds it still there.
  expect(said(missed.show())).toEqual([2]);
  missed.add(tale(3, 5));
  expect(said(missed.show())).toEqual([3]);
});

test('whoever looks up is told the one thing that matters most, and nothing of the rest is lost', () => {
  const all = [tale(1, 5), tale(2, 14), tale(3, 8)];
  const at = ({ news, left }: ReturnType<typeof lookingUp>) => [news?.at, said(left)];
  expect(at(lookingUp(all, () => false, false))).toEqual([2, [1, 3]]);
  // Where something large stands before them already all of it is for the Chronicle, unless they have worked for it.
  expect(at(lookingUp(all, () => false, true))).toEqual([undefined, [1, 2, 3]]);
  expect(at(lookingUp(all, (t) => t.at === 1, true))).toEqual([1, [2, 3]]);
});

test('only what somebody would be sorry to have missed is worth a mark, and only until they have looked', () => {
  const missed = new Missed();
  missed.add(tale(1, 9));
  expect(missed.isGrave).toBe(false);
  missed.add(tale(2, 12));
  expect(missed.isGrave).toBe(true);
  missed.show();
  expect(missed.isGrave).toBe(false);
});

test('what the morning tells of a night that was asked for has not been missed, and what is told of the next one can be', () => {
  const of = (p: string, at: number) => isOfMorning({ p, at }, 1000);
  expect([of(TASKS, 1000), of(TASKS, 5000), of(TASKS, 900), of('hamlet', 1000), isOfMorning({ p: TASKS, at: 1000 }, undefined)]).toEqual([true, false, false, false, false]);
});
