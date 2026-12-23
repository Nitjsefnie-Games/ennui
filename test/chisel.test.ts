import { readFileSync } from 'node:fs';
import { expect, test } from 'vitest';
import { createGame } from '../src/core/game.ts';
import { read } from '../src/core/save.ts';
import type { Args, Life } from '../src/core/types.ts';
import { chalked, chiselled, cutTales, DEAREST, EACH, office, ROOM } from '../src/pastimes/cipher/chisel.ts';
import { cipher, type Cipher } from '../src/pastimes/cipher/rules.ts';
import { clause, wordsOf, type Clause, type Thing, type Word, signOf } from '../src/pastimes/cipher/tongue.ts';
import { cipherView } from '../src/pastimes/cipher/view.ts';
import type { Hamlet } from '../src/pastimes/hamlet/rules.ts';
import { pastimes } from '../src/pastimes/index.ts';
import type { Statute } from '../src/pastimes/statute/rules.ts';
import { rooms } from '../src/rooms.ts';
import { twists } from '../src/twists/index.ts';

/** The line that the player cuts into the wall, and who sees to it. */

const game = createGame(pastimes, twists, rooms);
const of = (life: Life) => life.pastimes.cipher!.s as Cipher;
/** From before there was a chisel, with nothing else open that takes a great deal, and no habits. */
function saved(ennui = 100): Life {
  const life = structuredClone(read(readFileSync(new URL('./saves/v7-finished.json', import.meta.url), 'utf8'), game.pastimes).life);
  Object.assign(life, { ennui, habits: [] });
  Object.assign((life.pastimes.hamlet!.s as Hamlet).bucket, { open: 1, whose: 'nobody', sides: [{ name: 'Oda', trait: 'why' }, { name: 'Osk', trait: 'sings' }] });
  (life.pastimes.hamlet!.s as Hamlet).word = { who: 0, given: false, till: 1e9 };
  (life.pastimes.statute!.s as Statute).how = 'letter';
  const s = of(life);
  s.nails = [];
  for (const w of ['fire', 'tree', 'bird', 'cat', 'moon', 'water'] as const) Object.assign(s.yard[w], { n: 1, big: 1, awake: true, up: w === 'moon' });
  Object.assign(s.yard.wind, { n: 0 });
  return life;
}
const does = (life: Life, key: string, args: Args = { what: 'line' }) => game.step(life, { do: 'deed', p: 'cipher', key, args });
const watch = (life: Life, seconds: number, at = 'cipher') => {
  for (let i = 0; i < seconds; i += 3) life = game.step(life, { do: 'pass', to: life.now + 3, here: true, at });
  return life;
};
const open = (ennui?: number): Life => { const life = saved(ennui); of(life).cut.open = life.now; return life; };
const cut = (life: Life, ...words: Word[]) => words.reduce((l, w) => does(l, 'cut', { sign: signOf(of(l).tongue, w) }), does(life, 'smooth'));
/** Somebody is told to see to this, whenever that happens or for good. */
const line = (keeper: Thing, then: Clause, when?: Clause, life = open()): Life => {
  const { tongue } = of(life);
  return does(cut(life, keeper, ...(when ? [...wordsOf(when, tongue), 'then' as const] : []), ...wordsOf(then, tongue)), 'down');
};
const say = (life: Life, c: Clause) => does(life, 'speak', { who: `=${wordsOf(c, of(life).tongue).map((w) => signOf(of(life).tongue, w)).join(' ')}`, does: 'name', whom: 'none' });
const fireOut = clause('fire', 'sleep');

test('a save from before it goes on as it was, and the chisel comes once nothing else that takes as much is open', () => {
  const life = saved();
  expect(of(life)).toMatchObject({ own: null, cut: { open: 0 } });
  expect(chiselled(of(watch(life, 400)))).toBe(true);
  const busy = structuredClone(life);
  (busy.pastimes.hamlet!.s as Hamlet).bucket.whose = '';
  expect(chiselled(of(watch(busy, 400)))).toBe(false);
});

test('a short line leaves some of the ennui, no habit spends what the rest can take, and no sign comes off again', () => {
  const poor = open(DEAREST - 1);
  expect(does(poor, 'smooth')).toBe(poor);
  expect(chalked(of(does(open(), 'mark')))).toBe(DEAREST);
  let life = cut(open(), 'cat', 'fire');
  expect(chalked(of(life))).toBe(EACH * (ROOM - 1));
  expect(100 - life.ennui).toBe(DEAREST - EACH * (ROOM - 1));
  expect(does(life, 'wipe')).toBe(life);
  for (let i = 0; i < 9; i++) life = does(life, 'cut', { sign: of(life).tongue.signs.tree });
  expect(of(life).cut.row).toHaveLength(ROOM + 1);
  expect(100 - life.ennui).toBe(DEAREST);
  // It is said once in a life.
  const down = does(life, 'down');
  expect(does(down, 'smooth')).toBe(down);
  expect(chiselled(of(down))).toBe(false);
});

test('what is forbidden on the wall does not happen for as long as whoever sees to it is there and awake', () => {
  const life = line('cat', { ...fireOut, not: true });
  expect(of(life).own).toMatchObject({ keeper: 'cat' });
  expect(of(say(life, fireOut)).yard.fire.awake).toBe(true);
  for (const change of [{ awake: false }, { n: 0 }, { big: 2 }]) {
    const other = structuredClone(life);
    Object.assign(of(other).yard.cat, change);
    expect(office(of(other), true)).not.toBe('on');
    expect(of(say(other, fireOut)).yard.fire.awake).toBe(false);
  }
});

test('what is to follow each time follows, and whoever has seen to it often enough is too important for it until they are told to shrink', () => {
  let life = line('cat', clause('fire', 'come'), fireOut);
  let n = 0;
  while (of(say(life, fireOut)).yard.fire.awake && n < 20) { life = say(life, fireOut); n += 1; }
  expect(n).toBeGreaterThan(2);
  expect(n).toBeLessThan(20);
  expect(of(life).yard.cat.big).toBe(2);
  expect(life.heard.map((x) => x.key)).toContain('cipher.grand');
  expect(of(say(say(life, clause('cat', 'shrink')), fireOut)).yard.fire.awake).toBe(true);
});

test('nor does it happen when everybody is told to do it', () => {
  const life = line('cat', { ...fireOut, not: true });
  expect(of(say(life, clause('', 'sleep'))).yard).toMatchObject({ fire: { awake: true }, tree: { awake: false } });
});

test('whoever has cut one in another life is told of it in other words', () => {
  for (const kind of Object.keys(cutTales).filter((x) => /^(marked|smoothed|cut-|sworn-)/.test(x))) {
    const [say] = cutTales[kind]!.say;
    expect(say!({ line: 'X.', w: 'cat', again: 1 }), kind).not.toBe(say!({ line: 'X.', w: 'cat' }));
  }
});

test('the player keeps a line of their own until they are told to sleep', () => {
  const life = line('me', { ...fireOut, not: true });
  expect(of(say(life, fireOut)).yard.fire.awake).toBe(true);
  expect(of(say(say(life, clause('me', 'sleep')), fireOut)).yard.fire.awake).toBe(false);
});

test('it goes by what the signs mean and not by what somebody takes them for', () => {
  const life = open();
  const s = of(life);
  const { cat, moon, go, then, eat } = s.tongue.signs;
  [s.gloss[cat], s.gloss[moon]] = ['moon', 'cat'];
  const wrong = does(cut(life, 'cat', 'fire'), 'down');
  expect(of(wrong).own!.keeper).toBe('cat');
  expect(wrong.lately.map((t) => t.kind)).toContain('cut-idle');
  // At the head there is a word that nobody is called: it is left to whoever has always done it.
  expect([go, then, eat]).toHaveLength(3);
  expect(of(does(cut(open(), 'go', 'fire', 'sleep'), 'down')).own!.keeper).toBe('me');
});

test('a night from before it is gone through again with the line in it, and the morning says who sees to it', () => {
  const [then, now] = [of(saved()), line('tree', { ...fireOut, not: true })];
  expect(cipher.settled!(then, then)).toBe(undefined);
  expect(cipher.settled!(then, of(now))!.own).toMatchObject({ keeper: 'tree' });
  expect(cipherView.became!(saved(), now, 0)).toMatch(/The tree sees to it/);
});
