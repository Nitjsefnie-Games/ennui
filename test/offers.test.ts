import { readdirSync, readFileSync } from 'node:fs';
import { expect, test } from 'vitest';
import { habitCost, usual } from '../src/core/habits.ts';
import { read } from '../src/core/save.ts';
import type { HabitDraft, Life } from '../src/core/types.ts';
import { createGame } from '../src/core/game.ts';
import { pastimes } from '../src/pastimes/index.ts';
import { rooms } from '../src/rooms.ts';
import { twists } from '../src/twists/index.ts';
import { fitted, Met, ranked } from '../src/ui/offers.ts';
import { nameIn } from '../src/ui/words.ts';

const [thanks, digging, heaping, wick] = [{ key: 'thanks', p: '' }, { key: 'dig', p: 'tide' }, { key: 'heap', p: 'tide' }, { key: 'trim', p: 'ember' }];
const MINUTE = 60_000;

test('what is offered last is the newest, wherever it stands among the others', () => {
  const met = new Met();
  expect(met.sort([digging, thanks], 'tide', 0)).toEqual([thanks, digging]);
  expect(met.sort([digging, heaping, thanks], 'tide', 1000)).toEqual([heaping, thanks, digging]);
});

test('what nobody has been told of stays new until somebody is', () => {
  const met = new Met();
  met.untold(met.sort([digging], 'tide', 0));
  const all = met.sort([digging, thanks], 'tide', 1000);
  expect([met.fresh(all), met.fresh(all), met.untold(all), met.fresh(all)]).toEqual([[thanks], [thanks], [thanks], []]);
});

test('an offer is heard of once, and again only after it has been gone for a while', () => {
  const met = new Met();
  const heard = (all: typeof thanks[], shown: string, now: number) => met.untold(met.sort(all, shown, now));
  expect(heard([digging, thanks], 'tide', 0)).toEqual([thanks, digging]);
  expect(heard([digging, thanks], 'tide', 1000)).toEqual([]);
  // Ennui is spent and earned again.
  expect(heard([thanks], 'tide', 2000)).toEqual([]);
  expect(heard([digging, thanks], 'tide', 3000)).toEqual([]);
  // Another page has been open for long.
  expect(heard([wick, thanks], 'ember', 4000)).toEqual([wick]);
  expect(heard([digging, thanks], 'tide', 10 * MINUTE)).toEqual([]);
  expect(heard([digging], 'tide', 11 * MINUTE)).toEqual([]);
  expect(heard([digging], 'tide', 13 * MINUTE)).toEqual([]);
  expect(heard([digging, thanks], 'tide', 13 * MINUTE)).toEqual([thanks]);
});

/** How many lines a text takes where so many letters stand side by side. */
const lines = (text: string, wide: number) => text.split(' ').reduce(([n, at], word) => (at + word.length > wide ? [n + 1, word.length + 1] : [n, at + word.length + 1]) as [number, number], [1, 0] as [number, number])[0];
/** Three lines are all there is, as on a phone. */
const room = (wide: number) => (say: string, note: string) => lines(say, wide) + (note ? lines(note, wide) : 0) <= 3;

test('of an offer everything is said that there is room for, and no word is ever cut through, whatever name a habit has', () => {
  const game = createGame(pastimes, twists, rooms);
  const saves = new URL('./saves/', import.meta.url);
  const names = readdirSync(saves).flatMap((f) => { const { life } = read(readFileSync(new URL(f, saves), 'utf8'), game.pastimes); return life.habits.map((x) => nameIn(game, life, x)); });
  expect(Math.max(...names.map((x) => x.length))).toBeGreaterThan(60);
  for (const name of names) for (const wide of [16, 34, 60]) {
    const offers = [{ say: `See what is in the way of “${name}”`, note: 'called 40 times, and it has never done anything' }, { say: 'Leave telling people where to stand to habit', note: `for 3 ennui: “${name}”` }];
    for (const o of offers) {
      const some = fitted(o, room(wide));
      expect(room(wide)(some.say, some.note)).toBe(true);
      for (const [all, part] of [[o.say, some.say], [o.note, some.note]] as const) {
        if (part === all || part === '') continue;
        const [, kept] = /^(.*)…”*$/.exec(part)!;
        expect(all.startsWith(kept!)).toBe(true);
        expect(all.slice(kept!.length)).toMatch(/^[\s,;:.“]/);
        expect(part.split('“').length).toBe(part.split('”').length);
      }
      // What comes of it is no use to whoever has not read what it is.
      if (some.say !== o.say) expect(some.note).toBe('');
      if (room(wide)(o.say, o.note)) expect(some).toEqual(o);
    }
  }
});

test('what is left out of an offer is as little as can be, and a name that is cut short still ends', () => {
  const o = { say: 'Leave digging to habit', note: 'for 3 ennui: “Dig, when the tide is out and nobody looks”' };
  expect(fitted(o, room(24))).toEqual({ say: o.say, note: 'for 3 ennui: “Dig, when the tide is out and…”' });
  expect(fitted(o, (_, note) => note.length < 14)).toEqual({ say: o.say, note: 'for 3 ennui…' });
  expect(fitted(o, (say, note) => note === '' && say.length < 16)).toEqual({ say: 'Leave digging…', note: '' });
});

test('a deed that nothing ever called for becomes a habit once somebody says when', () => {
  const game = createGame(pastimes, twists, rooms);
  const village = read(readFileSync(new URL('./saves/v10-pastime-2.json', import.meta.url), 'utf8'), game.pastimes).life;
  const sample = (to: string) => ({ at: 0, when: '', subject: '', args: { to }, sees: {}, fits: [`to=${to}`] });
  const life: Life = { ...village, ennui: 50, wonder: 1000, tired: { ...village.tired, 'hamlet.carry': 6 }, watched: { ...village.watched, 'hamlet.carry': [sample('edge'), sample('hill'), sample('field')] }, firsts: { ...village.firsts, 'deed:hamlet.carry': 1 } };
  // Of several that were done as often it is the last.
  expect(usual(life, 'hamlet', 'carry').card.args).toEqual({ to: 'field' });
  const form = { do: 'form', p: 'hamlet', key: 'carry' } as const;
  expect(game.step(life, form)).toBe(life);
  const habit: HabitDraft = { name: 'x', when: { p: 'hamlet', key: 'grown' }, ifs: [], dos: [usual(life, 'hamlet', 'carry').card] };
  const now = game.step(life, { ...form, habit });
  expect(now.habits.at(-1)).toMatchObject({ when: habit.when, dos: habit.dos });
  expect(now.ennui).toBe(life.ennui - habitCost(life, 'hamlet.carry'));
});

test('what is news comes before all else that is on offer, and what cannot be had yet after it', () => {
  const [a, b, late, news]: { later?: true; first?: true }[] = [{}, {}, { later: true }, { first: true }];
  const all = ranked([a!, late!, b!, news!]);
  expect(all.map((x) => [news, a, b, late].indexOf(x))).toEqual([0, 1, 2, 3]);
});
