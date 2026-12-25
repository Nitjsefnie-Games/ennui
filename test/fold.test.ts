import { expect, test } from 'vitest';
import { Folded, givesWay, LOOKED, oneOf, sayRest, Stood, unsettled } from '../src/ui/fold.ts';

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

test('whoever looks through the rest first has a question that comes meanwhile before them, and not the one that they have put aside', () => {
  const rows = new Folded();
  rows.look(true, true, 'word');
  rows.back();
  expect([rows.look(true, true, 'word'), rows.is]).toEqual([true, false]);
  expect([rows.look(true, true, 'bees'), rows.is]).toEqual([true, true]);
});

test('where nothing is asked one of all that can be begun stands there: what is wanted now, then what is on offer, then what can be done', () => {
  const of = (called: number, ways: number, offers: number, deeds: number) => oneOf({ called, ways, offers, deeds });
  expect([of(1, 2, 3, 1), of(0, 2, 3, 1), of(0, 2, 0, 1), of(0, 2, 0, 0)]).toEqual(['way', 'offer', 'deed', 'way']);
  // What stands there by itself gives way to nothing.
  expect([of(1, 1, 0, 0), of(0, 0, 1, 0), of(0, 0, 0, 0)]).toEqual([undefined, undefined, undefined]);
});

test('what nobody has ever had before them is behind nothing but what somebody is in the middle of', () => {
  const of = (begun: number, unseen: 'way' | 'offer' | undefined, called: number) => oneOf({ begun, unseen, called, ways: 3, offers: 2, deeds: 1 });
  expect([of(0, 'way', 1), of(0, 'offer', 1), of(1, 'offer', 0), of(0, undefined, 1), of(0, undefined, 0)]).toEqual(['way', 'offer', 'way', 'way', 'offer']);
  // And where there is another one of these meanwhile the line says what it is.
  expect([sayRest(5, 0, ['the bucket']), sayRest(1, 0, ['the coat']), sayRest(5, 0, ['the bucket', 'the bench']), sayRest(7, 0, ['a', 'b', 'c']), sayRest(5, 2, ['the bucket'])]).toEqual([
    '5 things can wait, one new: the bucket', 'One thing can wait, one new: the coat', '5 things can wait, 2 new: the bucket and the bench', '7 things can wait, 3 new: a, b …', '5 things can wait, 3 new: the bucket …',
  ]);
});

test('what is new has been seen once it has stood there for a while, and one that has begun to goes on before another', () => {
  const stood = new Stood();
  expect(stood.first(['the coat', 'the bucket'])).toBe('the coat');
  expect(stood.passes(['the bucket'], 1000)).toEqual([]);
  expect(stood.first(['the coat', 'the bucket'])).toBe('the bucket');
  // Whoever has not looked at the page for an hour has seen nothing of it.
  expect(stood.passes(['the bucket'], 3_600_000)).toEqual([]);
  let looks = 0;
  while (stood.passes(['the bucket'], 1000).length === 0) looks += 1;
  expect(looks).toBeGreaterThan(LOOKED / 1000 / 2);
});

test('whoever has had all of them back has chosen with the next press, and a question in their place folds them up as well', () => {
  const rows = new Folded();
  rows.look(true, true, 'one');
  rows.back();
  expect([rows.look(true, true, 'one'), rows.is]).toEqual([true, false]);
  rows.up();
  expect([rows.look(true, true, 'one'), rows.is]).toEqual([true, true]);
  rows.back();
  rows.look(true, true, 'one');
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
