import { expect, test } from 'vitest';
import { pastimes } from '../src/pastimes/index.ts';
import { isAbout } from '../src/ui/habits.ts';
import { inOrder, type Bearing, type Choice } from '../src/ui/lists.ts';

const to: Bearing = {
  own: 'b', places: ['a', 'b', 'c'], name: (p) => p.toUpperCase(),
  about: (v) => v === 'b.sack' || v === 'c.draught', fresh: (v) => v === 'b.new' || v === 'c.new',
};
const words: Choice[] = [
  ['mind.x', 'an odd one'], ['c.z', 'the zeal'], ['c.new', 'something'], ['c.draught', 'a draught'], ['b.w', 'the wood'], ['b.new', 'rain'], ['b.f', 'the field'],
  ['b.sack', 'the sacks'], ['a.w', 'the wick'], ['a.f', 'The flame'], ['b.g', 'getting on'],
];

test('what a habit is about comes first, then its place, then what is new elsewhere, then the others as on the page', () => {
  expect(inOrder(words, to)).toEqual([
    { label: 'What this is about', of: [['c.draught', 'a draught'], ['b.sack', 'the sacks']] },
    { label: 'B', of: [['b.f', 'the field'], ['b.g', 'getting on'], ['b.new', 'rain'], ['b.w', 'the wood']] },
    { label: 'New elsewhere', of: [['c.new', 'something']] },
    { label: 'A', of: [['a.f', 'The flame'], ['a.w', 'the wick']] },
    { label: 'C', of: [['c.z', 'the zeal']] },
    { label: 'MIND', of: [['mind.x', 'an odd one']] },
  ]);
});
test('nothing is lost or said twice', () => {
  expect(inOrder(words, to).flatMap((g) => g.of).sort()).toEqual([...words].sort());
});
test('a word goes with what is on the other cards', () => {
  const game = { pastimes: new Map(pastimes.map((p) => [p.id, p])) };
  const wick = { when: { p: 'ember', key: 'smoke' }, dos: [{ p: 'ember', key: 'trim', args: {} }] };
  const is = (kind: 'signal' | 'sense' | 'deed', p: string, key: string) => isAbout(game, wick, kind, { p, key });
  expect([is('sense', 'ember', 'wick'), is('signal', 'ember', 'smoke'), is('deed', 'ember', 'trim')]).toEqual([true, true, true]);
  expect([is('sense', 'ember', 'wax'), is('signal', 'ember', 'dark'), is('deed', 'ember', 'shield'), is('sense', 'hamlet', 'wick')]).toEqual([false, false, false, false]);
});
