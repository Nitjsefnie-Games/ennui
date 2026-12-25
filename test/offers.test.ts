import { readdirSync, readFileSync } from 'node:fs';
import { expect, test } from 'vitest';
import { habitCost, usual } from '../src/core/habits.ts';
import { read } from '../src/core/save.ts';
import type { HabitDraft, Life } from '../src/core/types.ts';
import { createGame } from '../src/core/game.ts';
import { pastimes } from '../src/pastimes/index.ts';
import { rooms } from '../src/rooms.ts';
import { twists } from '../src/twists/index.ts';
import { fitted, forHabit, Met, ranked, shortOf, type Offer } from '../src/ui/offers.ts';
import { ended, nameIn } from '../src/ui/words.ts';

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

/** What stands in front each time that the row is looked at: `rows` says after how many seconds, and what is on offer then. */
const front = (rows: readonly (readonly [seconds: number, ...all: (Pick<Offer, 'key' | 'p' | 'hasty' | 'first' | 'fresh' | 'goal' | 'later' | 'asks'>)[]])[]): string[] => {
  const met = new Met();
  return rows.map(([s, ...all]) => met.steady(ranked(met.sort(all, 'ember', s * 1000)), s * 1000)[0]!.key);
};

test('what comes and goes every few seconds takes no place in front of what stands there, whatever that is', () => {
  const [match, why, feed] = [{ key: 'light', p: 'ember' }, { key: 'why', p: 'ember', asks: true as const }, { key: 'feed yet', p: 'ember', later: true as const }];
  // It is there only while it is dark. The first time it is something new.
  for (const stands of [why, wick, feed]) expect(front([[0, stands], [3, stands, match], [5, stands], [12, stands, match], [15, stands], [22, stands, match], [26, stands]])).toEqual([stands.key, 'light', ...Array<string>(5).fill(stands.key)]);
  // Two that come and go do not change places either.
  expect(front([[0, wick, match, feed], [2, feed], [4, feed, wick], [7, feed, match, wick], [25, wick], [28, match, wick]])).toEqual(['light', 'feed yet', 'feed yet', 'feed yet', 'trim', 'trim']);
});

test('what has come back and stays has the place that it had, but never that of a question about what has just gone wrong', () => {
  const [match, why, feed] = [{ key: 'light', p: 'ember' }, { key: 'why', p: 'ember', asks: true as const }, { key: 'feed yet', p: 'ember', later: true as const }];
  expect(front([[0, feed], [3, feed, match], [5, feed], [12, feed, match], [20, feed, match], [30, feed, match]])).toEqual(['feed yet', 'light', 'feed yet', 'feed yet', 'feed yet', 'light']);
  expect(front([[0, why], [3, why, match], [5, why], [12, why, match], [50, why, match]])).toEqual(['why', 'light', 'why', 'why', 'why']);
  // Nor what is new, once it has been there for long enough to be read, for as long as the question is asked.
  expect(front([[0, why], [3, why, wick], [17, why, wick], [18, why, wick], [60, why, wick], [61, wick]])).toEqual(['why', 'trim', 'trim', 'why', 'why', 'trim']);
  // What nobody has ever had stays before it.
  const bench = { key: 'bench', p: 'ember', fresh: 'the bench' };
  expect(front([[0, why], [3, why, bench], [60, why, bench]])).toEqual(['why', 'bench', 'bench']);
  // The question has been gone as well, and has its place again before all that is older.
  expect(front([[0, wick], [3, wick, why], [90, wick], [120, wick, why], [140, wick, why]])).toEqual(['trim', 'why', 'trim', 'trim', 'why']);
});

test('what will not wait, what is news and what somebody saves for is in front as soon as it is back', () => {
  for (const x of [{ ...digging, p: 'ember', hasty: true }, { ...digging, p: 'ember', first: true as const }, { ...digging, p: 'ember', goal: true }]) expect(front([[0, wick], [3, wick, x], [5, wick], [8, wick, x]])).toEqual(['trim', 'dig', 'trim', 'dig']);
});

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
        // What is left out is one piece, between two words.
        const [, first, last] = /^(.*?) ?…”* ?(.*)$/.exec(part)!;
        expect(all.startsWith(first!)).toBe(true);
        expect(all.endsWith(last!)).toBe(true);
        expect(all.slice(first!.length)).toMatch(/^[\s,;:.“]/);
        expect(last === '' || all.slice(0, -last!.length).endsWith(' ')).toBe(true);
        expect(part.split('“').length).toBe(part.split('”').length);
      }
      // What comes of it is no use to whoever has not read what it is.
      if (some.say !== o.say) expect(some.note).toBe('');
      if (room(wide)(o.say, o.note)) expect(some).toEqual(o);
    }
  }
});

test('what is left out of an offer is as little as can be, and it is not how it ends', () => {
  const o = { say: 'Leave digging to habit', note: 'for 3 ennui: “Dig, when the tide is out and nobody looks”' };
  expect(fitted(o, room(24))).toEqual({ say: o.say, note: 'for 3 ennui: “Dig, … is out and nobody looks”' });
  expect(fitted(o, (_, note) => note.length < 14)).toEqual({ say: o.say, note: 'for 3 ennui…' });
  expect(fitted(o, (say, note) => note === '' && say.length < 16)).toEqual({ say: 'Leave … habit', note: '' });
});

test('where there is no room for it the shorter way to say it is taken, before anything is left out', () => {
  const o = { say: 'Leave digging to habit', note: 'for 8 ennui, and you have 4: “Dig, when nobody looks”', brief: ['for 8 ennui: “Dig, when nobody looks”'] };
  expect(fitted(o, (_, note) => note.length < 60)).toEqual({ say: o.say, note: o.note });
  expect(fitted(o, (_, note) => note.length < 40)).toEqual({ say: o.say, note: o.brief[0] });
  expect(fitted(o, (_, note) => note.length < 32)).toEqual({ say: o.say, note: 'for 8 ennui: “Dig, … looks”' });
});

test('a habit that is on offer says when it would do it, and with little room that goes before all else but the price', () => {
  const says = (o: Parameters<typeof forHabit>[0], most: number) => fitted({ say: 'Never trim the wick again', ...forHabit(o) }, (_, note) => note.length <= most).note;
  const low = { cost: 8, have: 4, cards: ['When the tallow runs low', 'if the wick is under 4 tenths'] };
  expect(says(low, 200)).toBe('for 8 ennui, and you have 4: a habit does it when the tallow runs low, if the wick is under 4 tenths');
  expect(says(low, 45)).toBe('for 8 ennui: when the tallow runs low, if …');
  expect(says(low, 40)).toBe('for 8 ennui: when the tallow runs low');
  expect(says({ ...low, cards: low.cards.slice(0, 1) }, 45)).toBe('for 8 ennui: when the tallow runs low');
  // Where nothing ever called for it nobody can say, and where there are many ways to do it it is said which.
  expect(says({ cost: 8 }, 200)).toBe('for 8 ennui: a habit does it, once you have said when');
  const put = { cost: 6, name: 'Put the oldest at the Field', cards: ['When someone is ready to work'] };
  expect(says(put, 200)).toBe('for 6 ennui: “Put the oldest at the Field”, when someone is ready to work');
  expect(says(put, 60)).toBe('for 6 ennui: “Put the oldest at the Field”');
});

test('a sentence that is too long keeps its last part, and never makes one name of two', () => {
  const short = (text: string, n: number) => ended(text, (x) => x.length <= n);
  expect(short('and stay until they do not mind you any more, for 30 ennui', 44)).toBe('and stay until they do not… for 30 ennui');
  expect(short('it stands wherever you say, for an afternoon and 14 ennui', 50)).toBe('it stands wherever… for an afternoon and 14 ennui');
  expect(short('“Put the oldest at the Field” would take no room: for 5 ennui', 50)).toBe('“Put … the Field” would take no room: for 5 ennui');
  expect(short('“Let the cat in”, “Put the oldest at the Field”. One leaves in a minute', 40)).toBe('“Let …” One leaves in a minute');
  // A habit may have a name with another in it.
  expect(short('in the way of “Say “wind come”, when it is dark”', 40)).toBe('in the way of “Say … when it is dark”');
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

test('what is news comes before all else that is on offer, then what somebody saves for, and what cannot be had yet after all of it', () => {
  const [a, b, goal, late, news]: { later?: true; first?: true; goal?: boolean }[] = [{}, {}, { goal: true }, { later: true }, { first: true }];
  const all = ranked([a!, late!, b!, goal!, news!]);
  expect(all.map((x) => [news, goal, a, b, late].indexOf(x))).toEqual([0, 1, 2, 3, 4]);
});

test('among other things an offer goes by a few words: what is new by its name, a habit as one, and anything else as it is said', () => {
  const of = (key: string, p: string, say: string, fresh?: string) => shortOf({ key, p, say, ...(fresh && { fresh }) });
  expect([of('hamlet ? bench', 'hamlet', 'Sit on the bench', 'the bench'), of('hamlet put yet', 'hamlet', 'Never put anybody anywhere again'), of('hamlet ? ears', 'hamlet', 'Listen to Ibb'), of(' why 3', 'hamlet', 'Ask it why'), of(' go it', 'cipher', 'Go on without this')])
    .toEqual(['the bench', 'a habit', 'listen to Ibb', 'a habit to ask why', 'go on without this']);
});
