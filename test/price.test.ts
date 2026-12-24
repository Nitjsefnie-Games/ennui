import { readFileSync } from 'node:fs';
import { expect, test } from 'vitest';
import { createGame } from '../src/core/game.ts';
import { priceOf } from '../src/core/habits.ts';
import { read, write as keep } from '../src/core/save.ts';
import type { DoCard, HabitDraft, Life } from '../src/core/types.ts';
import { pastimes } from '../src/pastimes/index.ts';
import { rooms } from '../src/rooms.ts';
import { twists } from '../src/twists/index.ts';
import { sayPrice } from '../src/ui/habits.ts';
import { playsWell } from './player.ts';

/** What a habit takes goes by what it does when it is taken, and by nothing that stood on it before. */

const game = createGame(pastimes);
const card = (key: string): DoCard => ({ p: 'ember', key, args: {} });
const does = (...keys: string[]): HabitDraft => ({ name: 'mine', when: { p: 'ember', key: 'dark' }, ifs: [], dos: keys.map(card) });
/** Somebody who is sick of feeding it, and a little of trimming, with that much ennui. */
const tired = (ennui: number): Life => ({ ...game.step(playsWell(game, game.begin(4), 400), { do: 'deed', p: 'ember', key: 'feed' }), wonder: 400, ennui, habits: [], tired: { 'ember.feed': 8, 'ember.trim': 6 } });
const write = (life: Life, habit: HabitDraft): Life => game.step(life, { do: 'write', habit });
const form = (life: Life, habit: HabitDraft): Life => game.step(life, { do: 'form', p: 'ember', key: 'feed', habit });

test('what a hand is tired of makes a habit cheap on whichever card it stands, and however that came to be written', () => {
  for (const habit of [does('feed'), does('feed', 'light'), does('light', 'feed')]) for (const take of [write, form]) {
    const now = take(tired(3), habit);
    expect([now.ennui, now.habits.length, now.tired['ember.feed']]).toEqual([0, 1, 0]);
  }
  // Of two such things it goes by the one that somebody is most tired of, and the other is still theirs to be sick of.
  expect(write(tired(3), does('trim', 'feed')).tired).toMatchObject({ 'ember.feed': 0, 'ember.trim': 6 });
});

test('an offer that has been rewritten into something else takes what that takes', () => {
  const short = tired(9);
  expect(form(short, does('light'))).toBe(short);
  const now = form(tired(10), does('light'));
  // The offer stands as it was: nothing has been made of it.
  expect([now.ennui, now.tired['ember.feed']]).toEqual([0, 8]);
  expect(form(tired(9), does('trim')).ennui).toBe(5);
});

test('whoever rewrites what was cheap into something else owes the rest, once', () => {
  const cheap = write(tired(9), does('feed'));
  const { id } = cheap.habits[0]!;
  const as = (life: Life, ...keys: string[]) => write(life, { ...does(...keys), id });
  // As long as it goes on doing that, all other words on it are free.
  expect(as(cheap, 'light', 'feed').ennui).toBe(6);
  expect(write(cheap, { ...does('feed'), id, when: { p: 'ember', key: 'smoke' } }).ennui).toBe(6);
  expect(as(cheap, 'light')).toBe(cheap);
  // That is kept with it.
  expect(priceOf(read(keep({ wall: 0, life: cheap }), game.pastimes).life, game.pastimes, { ...does('light'), id }).n).toBe(7);
  expect(sayPrice(game, cheap, { ...does('light'), id })).toMatch(/only 3 .* 7 more, and you have 6/);
  // Something else that they are tired of is cheap as well, and it can go back to what it was for nothing.
  const other = as(cheap, 'trim');
  expect([other.ennui, as(other, 'feed').ennui]).toEqual([5, 5]);
  const paid = as({ ...cheap, ennui: 7 }, 'light');
  expect([paid.ennui, as(paid, 'shield').ennui]).toEqual([0, 0]);
  expect(paid.habits[0]).not.toHaveProperty('paid');
});

test('a habit from before that was kept with it has been paid for, whatever it was had for', () => {
  const whole = createGame(pastimes, twists, rooms);
  const { life } = read(readFileSync(new URL('./saves/v12-purse.json', import.meta.url), 'utf8'), whole.pastimes);
  const poor = { ...life, ennui: 0, wonder: 9000 };
  for (const h of poor.habits.filter((x) => !x.nature).slice(0, 12)) expect(priceOf(poor, whole.pastimes, { id: h.id, dos: [card('look')] }).n).toBe(0);
});
