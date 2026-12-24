import { readFileSync } from 'node:fs';
import { expect, test } from 'vitest';
import { pastimes } from '../src/pastimes/index.ts';
import { isAbout } from '../src/ui/habits.ts';
import { inOrder, inSorts, metOnly, namedOn, type Bearing, type Choice } from '../src/ui/lists.ts';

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

test('whom a card can be about begins with what the habit has to do with, and the rest stands under headings', () => {
  const [one, place, like] = ['One of them all', 'By where they stand', 'By what they are like'];
  const all = [
    { value: '@it', say: 'the one it is about', sort: one }, { value: '@idle', say: 'whoever is idle', sort: one }, { value: '@youngest', say: 'the youngest', sort: one },
    { value: '@heir', say: 'a child of the one it is about', sort: one }, { value: '@from-wood', say: 'someone from the Wood', sort: place }, { value: '@from-field', say: 'someone from the Field', sort: place },
    { value: '@is-sings', say: 'someone who sings', sort: like }, { value: '@is-afraid', say: 'someone who is afraid of the dark', sort: like },
  ];
  const put = { p: 'x', key: 'put', args: { who: '@it', to: 'wood' } };
  const cards = { ifs: [{ p: 'x', key: 'at-field', op: 'under' as const, v: 3 }], dos: [put, { p: 'x', key: 'put', args: { who: '@is-sings', to: 'hill' } }] };
  const said = (first: string, named: string[]) => inSorts(all, first, named).map((g) => [g.label, ...g.of.map((o) => o.value)]);
  expect(said('@it', namedOn(cards, put))).toEqual([
    ['What this is about', '@it', '@heir', '@from-field', '@is-sings'], [one, '@idle', '@youngest'], [place, '@from-wood'], [like, '@is-afraid'],
  ]);
  expect(said('@youngest', []).flatMap((g) => g.slice(1)).sort()).toEqual(all.map((o) => o.value).sort());
  expect(said('@youngest', [])[0]).toEqual(['What this is about', '@youngest']);
  // A short list needs no headings, and keeps its order.
  expect(inSorts([{ value: 'b', say: 'b' }, { value: 'a', say: 'a' }], 'a', [])).toEqual([{ label: '', of: [{ value: 'b', say: 'b' }, { value: 'a', say: 'a' }] }]);
});

test('whoever has not been met yet is on no list, unless a card says so already', () => {
  const all = ['@it', '@is-sings', '@is-why', '@from-wood', 'p3'].map((value) => ({ value, say: value }));
  const said = (now?: string) => metOnly(all, { 'is-sings': {}, 'is-why': {}, wick: {} }, (key) => key === 'is-sings', now).map((o) => o.value);
  expect(said()).toEqual(['@it', '@is-sings', '@from-wood', 'p3']);
  expect(said('@is-why')).toEqual(all.map((o) => o.value));
});
test('of all by whom somebody can be looked for in pastime 2 those come last by which nobody would be found just now', () => {
  const spec = pastimes.find((p) => p.id === 'hamlet')!;
  const s = JSON.parse(readFileSync(new URL('./saves/v10-pastime-2.json', import.meta.url), 'utf8')).life.pastimes.hamlet.s as { people: { trait: string; at: string }[] };
  const who = (forHabit: boolean) => spec.deeds.put!.slots![0]!.options(s, forHabit);
  const before = who(true).filter((o) => o.sort !== 'Nobody, at the moment').map((o) => o.value);
  s.people = s.people.filter((p) => p.trait !== 'hungry' && p.at !== 'wood');
  const [first, last] = [who(true).findIndex((o) => o.sort === 'Nobody, at the moment'), who(true)];
  expect(last.slice(first).map((o) => o.value)).toEqual(expect.arrayContaining(['@is-hungry', '@from-wood']));
  expect(last.slice(first).every((o) => o.sort === 'Nobody, at the moment')).toBe(true);
  expect(last.map((o) => o.value)).toEqual(expect.arrayContaining(before));
});
