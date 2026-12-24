import { readFileSync } from 'node:fs';
import { expect, test } from 'vitest';
import { createGame } from '../src/core/game.ts';
import { read } from '../src/core/save.ts';
import type { Life } from '../src/core/types.ts';
import { canLay, laidOn, sayWant } from '../src/pastimes/cipher/coined.ts';
import { hint } from '../src/pastimes/cipher/hint.ts';
import { IDEAS } from '../src/pastimes/cipher/ideas.ts';
import { VERBS } from '../src/pastimes/cipher/made.ts';
import { cipher, reading, sayReading, STEPS, type Cipher } from '../src/pastimes/cipher/rules.ts';
import { clause, isIdea, isMade, makeTongue, parse, partsOf, sayIt, sayOut, signOf, wordOf, WORDS, wordsOf, type Word } from '../src/pastimes/cipher/tongue.ts';
import { WANTS } from '../src/pastimes/cipher/words.ts';
import { YARD } from '../src/pastimes/cipher/yard.ts';
import { pastimes } from '../src/pastimes/index.ts';
import { rooms } from '../src/rooms.ts';
import { twists } from '../src/twists/index.ts';

/** What any two signs come to when one is laid on the other. */

const game = createGame(pastimes, twists, rooms);
const of = (life: Life) => life.pastimes.cipher!.s as Cipher;
const altered = (life: Life, change: (s: Cipher) => void): Life => {
  const twin = structuredClone(life);
  change(of(twin));
  return twin;
};
const everybody = (s: Cipher) => { for (const w of YARD) Object.assign(s.yard[w], { n: 1, big: 1, awake: true, up: w === 'moon' }); };
/** A save in which two words have been made, before there were any but those of what somebody does. No habit has a say in what follows. */
const before = (): Life => {
  const { life } = read(readFileSync(new URL('./saves/v18-pastime-7.json', import.meta.url), 'utf8'), game.pastimes);
  return altered({ ...life, habits: life.habits.map((h) => ({ ...h, on: h.when.p !== 'cipher' && !h.dos.some((d) => d.p === 'cipher') })) }, (s) => { everybody(s); s.nails = []; });
};
const does = (life: Life, key: string, args = {}) => game.step(life, { do: 'deed', p: 'cipher', key, args });
const lay = (life: Life, ...words: Word[]) => does(life, 'lay', { who: `=${words.map((w) => signOf(of(life).tongue, w)).join(' ')}` });
const now = (life: Life) => life.lately.filter((t) => t.p === 'cipher' && t.at === life.now).map((t) => t.kind);
const pass = (life: Life, seconds: number) => {
  for (const to = life.now + seconds; life.now < to;) life = game.step(life, { do: 'pass', to: life.now + 3, here: true, at: 'cipher' });
  return life;
};

test('nearly any two signs come to a word, no two to the same, and each does something or says why not', () => {
  const pairs = WORDS.flatMap((a) => WORDS.map((b) => [a, b] as const));
  const words = pairs.flatMap(([a, b]) => { const w = [`${a}+${b}`, `${a}*${b}`].find((x) => isMade(x) || isIdea(x)); return w ? [sayIt(w as Word)] : []; });
  expect(words.length).toBeGreaterThan(pairs.length * 0.9);
  expect(new Set(words).size).toBe(words.length);
  for (const [key, { say, tells, does: all }] of Object.entries(IDEAS)) {
    expect(partsOf(key as 'fire*water').every((x) => WORDS.includes(x)), key).toBe(true);
    // Of what somebody does there is another list.
    expect(key.replaceAll('*', '+') in VERBS, key).toBe(false);
    // The word and what is told of it are read whole on a phone.
    expect(`“${say}.” ${tells}`.length, key).toBeLessThanOrEqual(185);
    for (const c of all) expect(sayOut({ ...c, r: 'did' }), key).not.toMatch(/undefined|not heard what/);
  }
});

test('such a word is a sign of its own: it is read, said and forbidden like any other, and goes with nobody', () => {
  for (let seed = 0; seed < 12; seed++) {
    const t = makeTongue((salt, n) => (seed * 7 + salt * 13) % n);
    expect(wordOf(t, signOf(t, 'fire*water'))).toBe('fire*water');
    expect(parse(['fire*water'], t).all).toEqual([clause('', 'fire*water')]);
    expect(parse(wordsOf(clause('', 'fire*water', '', { not: true }), t), t).all).toEqual([clause('', 'fire*water', '', { not: true })]);
    expect(parse(['cat', 'fire*water'], t).all).toHaveLength(2);
  }
});

test('a save from before there were so many goes on, and whoever lays two signs on one another sees what comes of it', () => {
  const life = before();
  expect(life.pastimes.cipher!.v).toBe(cipher.v);
  expect(of(life).coined.made.length).toBeGreaterThan(1);
  const next = lay(life, 'water', 'fall');
  expect(now(next)).toContain('idea');
  expect(of(next).coined.tried).toContain('water*fall');
  expect(of(next).signs).toContain(signOf(of(next).tongue, 'water*fall'));
  expect(sayReading(of(next), [signOf(of(next).tongue, 'water*fall')])).toBe('“Cascade”.');
  expect(of(next).book[0]!.out[0]).toMatchObject({ r: 'did', so: [{ w: 'water', d: 'fall' }] });
  // It is a word from then on, said aloud as well, and the second time nobody is surprised.
  const again = does(next, 'speak', { who: `=${signOf(of(next).tongue, 'water*fall')}`, does: 'name', whom: 'none' });
  expect(now(again)).toContain('idea-known');
  // What is new bores nobody, and what is known does.
  const tired = { ...life, tired: { ...life.tired, 'cipher.lay': 3 }, rested: {} };
  expect(lay(tired, 'water', 'fall').ennui).toBe(tired.ennui);
  expect(lay(pass(lay(tired, 'water', 'fall'), 3), 'water', 'fall').ennui).toBeGreaterThan(tired.ennui);
});

test('two that come to nothing have an answer, and it says when they would be a word the other way round', () => {
  const life = before();
  const next = lay(life, 'fire', 'then');
  expect(laidOn(of(life), [signOf(of(life).tongue, 'then'), signOf(of(life).tongue, 'fire')])).toBe('then*fire');
  expect(now(next)).toContain('coin-none');
  expect(next.lately.at(-1)!.d).toMatchObject({ turned: 1 });
  expect(of(next).coined.tried).toEqual(of(life).coined.tried);
  expect(of(next).yard).toEqual(of(life).yard);
});

test('what is wanted is for a word of either kind, and the page says how near a wrong one comes', () => {
  expect(WANTS.filter(([w]) => isIdea(w)).length).toBeGreaterThan(15);
  let life = altered(before(), (s) => { s.coined.want = { w: 'fire*water', tries: [] }; });
  life = lay(life, 'water', 'fire');
  expect(sayWant(of(life))).toContain('“Soup”: the right two, the wrong way round.');
  life = lay(life, 'fire', 'water');
  expect(now(life)).toContain('coin-right');
  expect(of(life).coined.want).toBeNull();
});

test('what somebody has made turns up without them: somebody uses it, and it stands on a stone that was cut for whoever has come back', () => {
  let life = lay(before(), 'cat', 'me');
  const heard = new Set<string>();
  let onStone = false;
  for (let i = 0; i < 500 && !(onStone && heard.has('untold') && heard.has('untold-idea')); i++) {
    life = pass(altered(life, (s) => { everybody(s); s.coined.want = null; }), 3);
    for (const t of life.lately) if (t.p === 'cipher') heard.add(t.kind);
    onStone ||= !!of(life).bed?.row.some((x) => x.includes('*'));
    if (of(life).bed && i % 4 === 0) life = does(life, 'say');
  }
  expect([...heard]).toEqual(expect.arrayContaining(['untold', 'untold-idea']));
  expect(onStone).toBe(true);
});

test('with nobody there the stones keep to the plain words', () => {
  let life = before();
  for (const w of ['fire', 'cat', 'sleep', 'moon'] as const) life = lay(pass(life, 3), w, w);
  life = altered(life, (s) => { [s.bed, s.shelf, s.coined.want, s.coined.vogue, s.below.next, s.below.orders] = [null, [], null, null, null, []]; });
  const later = game.step(life, { do: 'pass', to: life.now + 12 * 3600 });
  const { bed, shelf } = of(later);
  const all = [...(bed ? [bed] : []), ...shelf];
  expect(all.length).toBeGreaterThan(2);
  for (const { row } of all) expect(row.some((x) => /[+*]/.test(x))).toBe(false);
});

test('one sign can be laid on another long before the wall has been read, and somebody behind it asks for more', () => {
  const second = read(readFileSync(new URL('./saves/v5-second-life.json', import.meta.url), 'utf8'), game.pastimes).life;
  const place = (s: unknown): Life => ({ ...second, seed: 5, here: second.now, deal: ['cipher'], twists: [], habits: [], pastimes: { cipher: { v: cipher.v, opened: second.now, folded: false, next: second.now + 1, s } } });
  let life = place(cipher.begin(game.look(place({}), 'cipher')));
  const start = life.now;
  for (let i = 0; i < 900 && !of(life).coined.want; i++) {
    const move = i % 4 === 0 ? hint.play(of(life), game.look(life, 'cipher')) : undefined;
    if (move) life = does(life, move.key, move.args ?? {});
    life = pass(life, 3);
  }
  expect(canLay(of(life))).toBe(true);
  expect(of(life).coined.want).not.toBeNull();
  expect(isIdea(of(life).coined.want!.w)).toBe(true);
  expect(of(life).read).toBe(false);
  expect(of(life).step).toBeLessThan(STEPS.length);
  expect((life.now - start) / 60).toBeLessThan(35);
  // Whatever is asked for is made of words that have been heard of.
  expect(partsOf(of(life).coined.want!.w as 'fire*water').every((w) => of(life).words.includes(w))).toBe(true);
});

test('a habit is offered the pairs that a hand has laid, and can lay each of them', () => {
  const life = lay(before(), 'water', 'fall');
  const { lay: deed } = cipher.deeds;
  const all = deed!.slots![0]!.options(of(life), true);
  expect(all.map((x) => x.say)).toContain('“cascade”');
  for (const { value } of all) expect(deed!.can(of(life), { who: value }, { ...game.look(life, 'cipher'), habit: 7 })).toBe(true);
});

test('what there is no more room for is no choice on a card either', () => {
  let life = before();
  for (const w of ['fire', 'water', 'tree', 'bird', 'wind', 'door', 'cat'] as const) life = lay(pass(life, 3), w, w);
  expect(of(life).coined.made.length).toBeLessThanOrEqual(5);
  for (const saying of of(life).sayings) expect(saying.split(' ').every((x) => of(life).signs.includes(x))).toBe(true);
});

test('whoever works out what the signs mean is not held up by a word made of two of them, whatever hangs under either', () => {
  const life = altered(lay(before(), 'sleep', 'sing'), (s) => { for (const w of ['sleep', 'sing'] as const) delete s.gloss[s.tongue.signs[w]]; });
  const move = hint.play(of(life), game.look(life, 'cipher'));
  expect(move === undefined || cipher.deeds[move.key]!.can(of(life), move.args ?? {}, game.look(life, 'cipher'))).toBe(true);
});

test('whoever plays it for the boredom test says of a deed only what it asks for', () => {
  const life = altered(before(), (s) => { s.coined.want = { w: 'fire*water', tries: [] }; s.read = true; s.below.been = 1; s.own = { row: [], says: { all: [], stray: [] }, keeper: 'me', n: 0, till: 0 }; });
  const moves = Array.from({ length: 80 }, (_, i) => hint.play(of(life), game.look({ ...life, now: life.now + i }, 'cipher'))).filter((x) => x !== undefined);
  expect(moves.map((x) => x.key)).toContain('lay');
  for (const { key, args = {} } of moves) expect(Object.keys(args).sort(), key).toEqual((cipher.deeds[key]!.slots ?? []).map((x) => x.name).sort());
});

test('whoever is to become something, and has not been told what, says so', () => {
  const t = makeTongue(() => 0);
  expect(sayOut({ ...clause('cat', 'become'), r: 'did' })).toBe('The cat would have become something else, and has not heard what.');
  const life = before();
  const row = parse(wordsOf(clause('cat', 'become', 'bird'), t), t);
  expect(row.all).toEqual([clause('cat', 'become', 'bird')]);
  expect(reading(of(life), wordsOf(clause('cat', 'become', 'bird'), of(life).tongue).map((w) => signOf(of(life).tongue, w))).sentence!.all).toHaveLength(1);
});
