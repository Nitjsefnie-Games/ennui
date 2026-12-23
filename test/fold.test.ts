import { expect, test } from 'vitest';
import { Folded, givesWay, sayRest, unsettled } from '../src/ui/fold.ts';

test('what does not belong to a question gives it its room on a phone, and is back as soon as nothing is open', () => {
  const rows = new Folded();
  expect([rows.look(false, true), rows.is]).toEqual([false, false]);
  expect([rows.look(true, true), rows.is]).toEqual([true, true]);
  // Another question in its place moves nothing.
  expect([rows.look(true, true), rows.is]).toEqual([false, true]);
  expect([rows.look(false, true), rows.is]).toEqual([true, false]);
  // On a desk there is room for both.
  expect([rows.look(true, false), rows.is]).toEqual([false, false]);
});

test('whoever has had it back keeps it for as long as something is open, and no longer', () => {
  const rows = new Folded();
  rows.look(true, true);
  rows.back();
  expect([rows.look(true, true), rows.is]).toEqual([true, false]);
  expect([rows.look(true, true), rows.is]).toEqual([false, false]);
  rows.look(false, true);
  expect([rows.look(true, true), rows.is]).toEqual([true, true]);
});

test('for a moment after the page has moved nothing is pressed by accident, and whoever has moved it is not kept waiting', () => {
  // Somebody has asked, and the last press was long ago.
  expect(unsettled(10_000, { at: 5000, moves: false })).toBe(10_700);
  // A person was pressed, who has something to ask.
  expect(unsettled(10_000, { at: 9990, moves: false })).toBe(0);
  // An answer was pressed, and where it was there is something else now.
  expect(unsettled(10_000, { at: 9990, moves: true })).toBe(10_700);
});

test('what there is to do that belongs to the question stays, and is not among what can wait', () => {
  const deeds = [{ key: 'morning' }, { key: 'copy' }];
  expect(givesWay(deeds, 'morning')).toEqual([{ key: 'copy' }]);
  expect(givesWay(deeds, '')).toEqual(deeds);
  // A yes and a no belong to it both.
  expect(givesWay([{ key: 'grant' }, { key: 'refuse' }, ...deeds], 'grant refuse')).toEqual(deeds);
});

test('the one line that is left says how much there is, and how much of it nobody has seen', () => {
  expect([[1, 0], [1, 1], [5, 0], [5, 1], [5, 2], [3, 3]].map(([all, fresh]) => sayRest(all!, fresh!))).toEqual([
    'One other thing can wait', 'One new thing can wait', '5 other things can wait', '5 other things can wait, one of them new', '5 other things can wait, 2 of them new', '3 new things can wait',
  ]);
});
