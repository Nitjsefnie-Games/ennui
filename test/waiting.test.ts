import { readFileSync } from 'node:fs';
import { expect, test } from 'vitest';
import { createGame } from '../src/core/game.ts';
import { read } from '../src/core/save.ts';
import type { Life, Pastime, Waiting } from '../src/core/types.ts';
import type { Hamlet } from '../src/pastimes/hamlet/rules.ts';
import { pastimes } from '../src/pastimes/index.ts';
import type { Statute } from '../src/pastimes/statute/rules.ts';
import { rooms } from '../src/rooms.ts';
import { twists } from '../src/twists/index.ts';
import { Elsewhere, sayWaits } from '../src/ui/waiting.ts';

/** Whoever waits for an answer is named on every other page, with how long they wait. */

const place = (id: string, all: readonly Waiting[]): Pastime => ({ id, no: 1, name: id, v: 1, begin: () => ({}), beat: () => 1, signals: {}, senses: {}, deeds: {}, tales: {}, waits: () => all });
const names = (of: Elsewhere, life: Life, at: string, open = ['a', 'b', 'c']) => of.all(life, at, open).map((x) => x.key);

test('whose time is over first is named first, and nobody on the page where they are, nor on one that there is no way to', () => {
  const game = createGame([place('a', [{ key: 'long', say: 'Una waits', left: '8 days', within: 900 }]), place('b', [{ key: 'soon', say: 'Bram waits', left: 'one day', within: 90 }]), place('c', [{ key: 'days', say: 'Kit waits', left: '3 days' }, { key: 'ever', say: 'Osk waits' }])]);
  const life = game.begin(1, ['a', 'b', 'c']);
  for (const id of ['b', 'c']) life.pastimes[id] = { ...life.pastimes.a! };
  expect(names(new Elsewhere(game), life, 'still')).toEqual(['soon', 'long', 'days', 'ever']);
  expect(names(new Elsewhere(game), life, 'b')).toEqual(['long', 'days', 'ever']);
  expect(names(new Elsewhere(game), life, 'a', ['a', 'c'])).toEqual(['days', 'ever']);
  // Whoever waits for as long as anybody likes has been seen by whoever was there.
  const seen = new Elsewhere(game);
  names(seen, life, 'c');
  expect(names(seen, life, 'a')).toEqual(['soon', 'days']);
  expect(sayWaits({ say: 'Una would like your word', left: '8 days' })).toBe('Una would like your word, 8 days');
});

const game = createGame(pastimes, twists, rooms);
const life = read(readFileSync(new URL('./saves/v11-pastimes-3-and-6.json', import.meta.url), 'utf8'), game.pastimes).life;
const asked = <S>(p: string, change: (s: S) => void, ennui = 0): (string | undefined)[][] => {
  const now = structuredClone(life);
  now.ennui = ennui;
  change(now.pastimes[p]!.s as S);
  return game.pastimes.get(p)!.waits!(now.pastimes[p]!.s, game.look(now, p)).map(({ say, left }) => [say, left]);
};
const nobody = { waits: '', holder: 0, choice: '', word: { who: 0, given: false, till: 0 }, grain: 900 };

test('pastime 2 names whoever its page asks about, one at a time, and a word once it can be kept or is nearly forgotten', () => {
  const says = (change: (s: Hamlet) => void, ennui?: number) => asked<Hamlet>('hamlet', (s) => { Object.assign(s, structuredClone(nobody)); s.memory.granted = 0; change(s); }, ennui);
  expect(says(() => {})).toEqual([]);
  const word = (s: Hamlet) => { s.people[0]!.name = 'Una'; s.word = { who: s.people[0]!.id, given: false, till: s.day + 8 }; };
  expect(says(word)).toEqual([['Una would like your word', '8 days']]);
  expect(says((s) => { word(s); Object.assign(s, { choice: 'flood', until: s.day + 1 }); })).toEqual([['A river is asking the way', 'one day']]);
  expect(says((s) => { s.people[0]!.name = 'Una'; Object.assign(s, { waits: 'way-2', holder: s.people[0]!.id }); })).toEqual([['Una has something to show', undefined]]);
  const owed = (days: number) => (s: Hamlet) => { s.dead.unshift({ id: 9999, name: 'Una', at: '', days: 30 }); s.word = { who: 9999, given: true, till: s.day + days }; };
  expect(says(owed(20))).toEqual([]);
  expect(says(owed(20), 30)).toEqual([['Una has your word', '20 days']]);
  expect(says(owed(3))).toEqual([['Una has your word', '3 days']]);
});

test('pastime 6 names whoever has brought a petition, and not for how long, so that it is named until somebody has looked', () => {
  const says = (change: (s: Statute) => void) => asked<Statute>('statute', (s) => { s.end = 0; change(s); });
  expect(says((s) => { s.petition = null; })).toEqual([]);
  expect(says((s) => { s.petition = { by: 'Moss', day: s.day - 1, edit: { do: 'strike', law: s.laws[0]!.id } }; })).toEqual([['Moss has brought a petition', undefined]]);
});
