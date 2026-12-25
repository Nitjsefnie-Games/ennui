import { readFileSync } from 'node:fs';
import { expect, test } from 'vitest';
import { createGame } from '../src/core/game.ts';
import { NOBODY_NOW } from '../src/core/habits.ts';
import { read } from '../src/core/save.ts';
import { pastimes } from '../src/pastimes/index.ts';
import { rooms } from '../src/rooms.ts';
import { twists } from '../src/twists/index.ts';
import { goesBy, isAbout } from '../src/ui/habits.ts';
import { inOrder, inSorts, metOnly, namedOn, nearOf, nobodyIs, seek, type Bearing, type Choice } from '../src/ui/lists.ts';

const to: Bearing = {
  own: 'b', places: ['a', 'b', 'c'], name: (p) => p.toUpperCase(),
  about: (v) => v === 'b.sack' || v === 'c.draught',
};
const words: Choice[] = [
  ['mind.x', 'an odd one'], ['c.z', 'the zeal'], ['c.new', 'something'], ['c.draught', 'a draught'], ['b.w', 'the wood'], ['b.new', 'rain'], ['b.f', 'the field'],
  ['b.sack', 'the sacks'], ['a.w', 'the wick'], ['a.f', 'The flame'], ['b.g', 'getting on'],
];

test('what a habit is about comes first, then its place, then the others as on the page, and nothing has another place for being new', () => {
  expect(inOrder(words, to)).toEqual([
    { label: 'What this is about', of: [['c.draught', 'a draught'], ['b.sack', 'the sacks']] },
    { label: 'B', of: [['b.f', 'the field'], ['b.g', 'getting on'], ['b.new', 'rain'], ['b.w', 'the wood']] },
    { label: 'A', of: [['a.f', 'The flame'], ['a.w', 'the wick']] },
    { label: 'C', of: [['c.new', 'something'], ['c.z', 'the zeal']] },
    { label: 'MIND', of: [['mind.x', 'an odd one']] },
  ]);
});
test('what is near is what it is about and its own place, and all of it where there is neither', () => {
  expect(nearOf(inOrder(words, to), to).map((g) => g.label)).toEqual(['What this is about', 'B']);
  const others = inOrder(words.filter(([v]) => !v.startsWith('b.') && v !== 'c.draught'), to);
  expect(nearOf(others, to)).toEqual(others);
});
test('the pages of its other cards are near as well, and come right after its own', () => {
  const all = { ...to, also: new Set(['b', 'c']) };
  expect(inOrder(words, all).map((g) => g.label)).toEqual(['What this is about', 'B', 'C', 'A', 'MIND']);
  expect(nearOf(inOrder(words, all), all).map((g) => g.label)).toEqual(['What this is about', 'B', 'C']);
});
test('nothing is lost or said twice', () => {
  expect(inOrder(words, to).flatMap((g) => g.of).sort()).toEqual([...words].sort());
});
test('a word is found by the beginnings of what is written, or by the place it stands under', () => {
  const all = [{ label: 'What this is about', of: [['b.cough', 'someone starts to cough']] as Choice[] }, { label: 'Hamlet', of: [['b.wood', 'there is not wood enough'], ['b.dies', 'someone dies']] as Choice[] }, { label: 'Ember', of: [['a.smoke', 'the wick smokes']] as Choice[] }];
  const found = (text: string) => seek(all, text).map(({ label, of }) => [label, ...of.map(([v]) => v)]);
  expect(found('SOME')).toEqual([['What this is about', 'b.cough'], ['Hamlet', 'b.dies']]);
  expect(found('enough wood')).toEqual([['Hamlet', 'b.wood']]);
  expect(found('hamlet dies')).toEqual([['Hamlet', 'b.dies']]);
  // What this is about belongs to its place all the same.
  expect(found('b')).toEqual([['What this is about', 'b.cough'], ['Hamlet', 'b.wood', 'b.dies']]);
  // Whoever writes “coughs” means the cough, and whoever writes the end of a word means nothing here.
  expect(found('coughs')).toEqual([['What this is about', 'b.cough']]);
  expect(found('mokes')).toEqual([]);
  expect(found(' ')).toEqual(all.map(({ label, of }) => [label, ...of.map(([v]) => v)]));
});
test('a moment is found by what the page counts for it, which its own words need not say', () => {
  const game = createGame(pastimes, twists, rooms);
  const all = Object.entries(game.pastimes.get('hamlet')!.signals).map(([key, { say }]): Choice => [key, say, -1, goesBy(game, 'signal', { p: 'hamlet', key })]);
  expect(all.every(([, say]) => !/bread/.test(say))).toBe(true);
  expect(seek([{ label: 'Hamlet', of: all }], 'bread').flatMap(({ of }) => of.map(([, say]) => say))).toContain('the grain runs low');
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
  const s = { told: {}, hunger: { bare: -1 }, ...JSON.parse(readFileSync(new URL('./saves/v10-pastime-2.json', import.meta.url), 'utf8')).life.pastimes.hamlet.s } as { people: { trait: string; at: string }[] };
  const who = () => spec.deeds.put!.slots![0]!.options(s, true);
  const before = who().map((o) => o.value);
  s.people = s.people.filter((p) => p.trait !== 'hungry' && p.at !== 'wood');
  const last = inSorts(who(), '@it', []).at(-1)!;
  expect(last.label).toBe(NOBODY_NOW);
  expect(last.of.map((o) => o.value)).toEqual(expect.arrayContaining(['@is-hungry', '@from-wood']));
  // What the page tries by itself goes through them in the same order, whoever is there.
  expect(who().map((o) => o.value)).toEqual(before);
});
test('a condition that can be so of nobody who is there comes last of all, so that nobody begins with it', () => {
  const spec = pastimes.find((p) => p.id === 'hamlet')!;
  const s = read(readFileSync(new URL('./saves/v10-pastime-2.json', import.meta.url), 'utf8'), createGame(pastimes, twists, rooms).pastimes).life.pastimes.hamlet!.s as { people: { trait: string }[]; dead: { trait: string }[] };
  const [none, one] = ['hungry', s.people.find((p) => p.trait !== 'hungry')!.trait];
  s.people = s.people.filter((p) => p.trait !== none);
  // That one of the dead was like that makes no difference.
  s.dead[0]!.trait = none;
  const nobody = nobodyIs(spec, s);
  expect([nobody.has(`is-${none}`), nobody.has(`is-${one}`)]).toEqual([true, false]);
  const groups = inOrder([[`b.is-${none}`, 'somebody who is hungry'], ['b.w', 'the wood'], ['a.w', 'the wick']], { ...to, nobody: (v) => nobody.has(v.slice(2)) });
  expect(groups.map((g) => [g.label, ...g.of.map(([v]) => v)])).toEqual([['B', 'b.w'], ['A', 'a.w'], [NOBODY_NOW, `b.is-${none}`]]);
});
