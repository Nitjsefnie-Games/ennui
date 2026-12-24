import { expect, test } from 'vitest';
import type { Tale } from '../src/core/types.ts';
import { Missed } from '../src/ui/missed.ts';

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
