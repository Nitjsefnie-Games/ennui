import { readFileSync } from 'node:fs';
import { expect, test } from 'vitest';
import { createGame, fresh } from '../src/core/game.ts';
import { refusal } from '../src/core/habits.ts';
import { withChances } from '../src/core/odds.ts';
import { read } from '../src/core/save.ts';
import type { DoCard, Habit, HabitDraft, IfCard, Life, WhenCard } from '../src/core/types.ts';
import { variants } from '../src/core/vary.ts';
import type { Hamlet } from '../src/pastimes/hamlet/rules.ts';
import { pastimes } from '../src/pastimes/index.ts';
import { rooms } from '../src/rooms.ts';
import { twists } from '../src/twists/index.ts';
import { GIFTS, LEAVES, NAMES, nextGift, SLATE, soFar, specOf, TASKS, tasks, tasksOf, untouched, type Gift, type Tasks } from '../src/twists/tasks.ts';
import { largeNails } from '../src/ui/nails.ts';
import { isOfUse } from '../src/ui/tasks.ts';
import { goesBy } from '../src/ui/watched.ts';

/** What is left for nights that somebody asked for, beside chalk and egg timer: a list and a pair of boots, each a word for habits that belongs to no page. */

const game = createGame(pastimes, twists, rooms);
const load = (name: string): Life => read(readFileSync(new URL(`./saves/${name}.json`, import.meta.url), 'utf8'), game.pastimes).life;
const on = (at: string): WhenCard => { const dot = at.indexOf('.'); return { p: at.slice(0, dot), key: at.slice(dot + 1) }; };
const does = (at: string, args: Record<string, string> = {}): DoCard => ({ ...on(at), args });
const asks = (at: string, op: IfCard['op'], v: number | string = 0): IfCard => ({ ...on(at), op, v });
const card = (when: string, ifs: IfCard[], ...dos: DoCard[]): HabitDraft => ({ name: when, when: on(when), ifs, dos });
const as = (all: readonly HabitDraft[], life: Life): Habit[] => all.map((x, i) => fresh(x, 900 + i, life.now));
const has = (life: Life, more: Partial<Tasks>): Life => ({ ...life, pastimes: { ...life.pastimes, [TASKS]: { ...life.pastimes[TASKS]!, s: { ...tasksOf(life)!, ...more } } } });
const pass = (life: Life, seconds: number, here = true): Life => game.step(life, { do: 'pass', to: life.now + seconds, here, at: here ? 'hamlet' : '' });
/** An evening with all of it by the door, and these habits. */
const evening = (...all: HabitDraft[]): Life => {
  const life = pass(has(pass(load('v10-pastime-2'), 1), { gifts: [...GIFTS], now: null, shut: true }), 60);
  return { ...life, habits: as(all, life) };
};
const doneBy = (life: Life, i = 0): number => life.habits.find((x) => x.id === 900 + i)!.done;

test('time away with all of it comes to the same as the same time watched', () => {
  const life = evening(
    card('hamlet.wish', [asks(`${TASKS}.listed`, 'is', 'on')], does('hamlet.put', { who: '@it', to: '@wish' })), card('hamlet.wish', [], does(`${TASKS}.enter`)),
    card(`${TASKS}.nobody`, [], does('ember.light')));
  const go = game.step(life, { do: 'leave' });
  let watched = go;
  for (let i = 0; i < 120; i++) watched = pass(watched, 60, false);
  const away = pass(go, 7200, false);
  expect(watched.habits).toEqual(away.habits);
  expect(tasksOf(watched)!.list).toEqual(tasksOf(away)!.list);
});

test('somebody on the list is called once, the first of them first, and whoever calls the next each time comes to an end', () => {
  const life = evening(card('hamlet.snow', [], does(`${TASKS}.call`)), card(`${TASKS}.called`, [], does(`${TASKS}.mark`), does(`${TASKS}.call`)));
  const names = ['p1', 'p2', 'p3', 'p4'];
  const s = pass(has(life, { list: names, marks: 0 }), 3600, false);
  expect(tasksOf(s)!.list).toEqual([]);
  expect(tasksOf(s)!.marks).toBe(4);
});

test('nobody is on the list twice, and the first makes room when it is full', () => {
  const life = evening(card('hamlet.grown', [], does(`${TASKS}.enter`)));
  const full = Array.from({ length: NAMES }, (_, i) => `x${i}`);
  const s = tasksOf(pass(has(life, { list: full }), 3 * 3600, false))!;
  expect(s.list).toHaveLength(NAMES);
  expect(new Set(s.list).size).toBe(NAMES);
  expect(s.list).not.toContain('x0');
  expect(tasksOf(life)!.list).toEqual([]);
});

test('what nobody else sees to is seen to by whoever waits for that, about the same one, and nothing else is', () => {
  const put = does('hamlet.put', { who: '@it', to: 'field' });
  const rest = card(`${TASKS}.nobody`, [], put);
  const life = pass(evening(rest), 3 * 3600, false);
  expect(doneBy(life)).toBeGreaterThan(5);
  expect((life.pastimes.hamlet!.s as Hamlet).people.some((x) => x.at === 'field' && x.by === 900)).toBe(true);
  // What it has seen to is nothing that nobody has seen to.
  const none = pass(evening(), 3 * 3600, false);
  expect(life.story.unanswered['hamlet.grown'] ?? 0).toBeLessThan(none.story.unanswered['hamlet.grown']!);
});

test('nobody can write any of it before it is left, and nothing that the page tries by itself has any of it for whoever has not begun with it', () => {
  const life = pass(load('v10-pastime-2'), 60);
  const all = [card('hamlet.died', [], does(`${TASKS}.enter`)), card(`${TASKS}.called`, [], does('ember.trim')), card('hamlet.died', [asks(`${TASKS}.listed`, 'is', 'on')], does('ember.trim')), card(`${TASKS}.nobody`, [], does('ember.light'))];
  for (const x of all) expect(refusal(life, game.pastimes, x, 0)).toBeDefined();
  const mine = evening();
  for (const x of all) expect(refusal(mine, game.pastimes, x, 0)).toBeUndefined();
  expect(variants(game.pastimes, mine, card('hamlet.died', [], does('ember.trim'))).some((x) => JSON.stringify(x.draft).includes(`"${TASKS}"`))).toBe(false);
});

test('each of them comes once, spaced out over a life, and whoever had more nights before there was such a thing gets one with each', () => {
  const nights = (n: number, gifts: Gift[]) => nextGift({ done: { 'ember.box': n }, gifts });
  const order: [number, Gift][] = [];
  const gifts: Gift[] = [];
  for (let n = 0; n < 20; n++) { const x = nights(n, gifts); if (x) { order.push([n + 1, x]); gifts.push(x); } }
  expect(order).toEqual(GIFTS.map((x) => [LEAVES[x], x]));
  expect(nights(12, ['chalk', 'egg'])).toBe('list');
  expect(nights(13, ['chalk', 'egg', 'list'])).toBe('boots');
});

test('the nails say which nights leave such a thing, and when it is the turn of the next', () => {
  const life = evening();
  const say = (had: number, gifts: Gift[], hung: number[], all = 28) => largeNails(has(life, { gifts, hung }), all, had);
  expect(say(2, ['chalk', 'egg'], [1, 2]).at).toEqual(GIFTS.map((x) => LEAVES[x]));
  expect(say(2, ['chalk', 'egg'], [1, 2]).say).toContain('after one other.');
  expect(say(3, ['chalk', 'egg'], [1, 2]).say).toContain('The next one is such a nail.');
  // Where nothing of the kind was left there is no such nail, and the next night has it.
  expect(say(9, ['chalk', 'egg'], [1, 2])).toMatchObject({ at: [1, 2, 10, 11], say: expect.stringContaining('The next one is such a nail.') });
  expect(say(12, [...GIFTS], [1, 2, 10, 11])).toEqual({ at: [1, 2, 10, 11], say: '' });
  expect(say(0, [], [], 3).at).toEqual([1, 2]);
});

test('whatever has been left and is on no card yet is known', () => {
  const life = evening(card(`${TASKS}.nobody`, [], does('ember.light')));
  expect(untouched(life)).toEqual(['chalk', 'egg', 'list']);
});

test('a save from before the list opens with nobody on it', () => {
  for (const name of ['v25-first-morning', 'v25-second-morning']) {
    const { list, gifts, hung } = tasksOf(load(name))!;
    expect(list).toEqual([]);
    expect(hung).toEqual(gifts.map((_, i) => i + 1));
  }
});

test('what has been left goes along into the next life, and nobody is on the list there', () => {
  const s = tasksOf(has(evening(), { list: ['p1'], hung: [1, 2, 4, 8] }))!;
  expect(tasks.goesOn!(s)).toMatchObject({ gifts: [...GIFTS], hung: [1, 2, 4, 8], list: [] });
});

/** So many people who have asked twice by the evening to be elsewhere, and nobody has listened: the third time they sit down, whatever there is on the slate. */
function asked(life: Life, n: number): Life {
  const s = life.pastimes.hamlet!.s as Hamlet;
  const some = s.people.filter((p) => p.trait !== 'goat' && s.day - p.born > 8 && p.till - s.day > 6).slice(0, n).map((p) => p.id);
  const people = s.people.map((p) => (some.includes(p.id) ? { ...p, at: 'field' as const, wish: 'wood' as const, since: s.day - 9, asked: 2, kept: false, held: 0 } : p));
  return { ...life, pastimes: { ...life.pastimes, hamlet: { ...life.pastimes.hamlet!, s: { ...s, people } } } };
}
/** Whether such a night is what is wanted with these habits, three times. */
const comes = (key: string, by: Gift, ...all: HabitDraft[]): boolean[] => nights(key, by, 0, all).map((x) => x.ok);
function nights(key: string, by: Gift, before: number, all: readonly HabitDraft[], chances: readonly number[] = [1, 2, 3]): { ok: boolean; sat: number }[] {
  const life = asked(pass({ ...load('v19-pastime-2'), habits: [] }, 1), before);
  const eve = game.step(has({ ...life, habits: as(all, life) }, { gifts: [...GIFTS], now: { p: 'hamlet', key, d: { by }, at: life.now, nights: 0 }, tally: null, was: null }), { do: 'leave' });
  return chances.map((i) => {
    let last: Life = eve;
    for (const x of game.along(withChances(eve, i), [eve.now + 8 * 3600], undefined, [])) last = x as Life;
    return { ok: soFar(last, game.pastimes)!.every((x) => x.ok), sat: last.story.counts['hamlet.strike'] ?? 0 };
  });
}
const put = (who: string, to: string): DoCard => does('hamlet.put', { who, to });
const candle = [card('ember.dark', [], does('ember.light')), card('ember.low', [], does('ember.feed')), card('ember.smoke', [], does('ember.trim'))];

test('a night on which everybody has to ask twice takes somebody who knows whom, and in the right order', () => {
  const work = [...candle, card('hamlet.grown', [], put('@it', '@missed'))];
  const [grant, enter] = [card('hamlet.wish', [asks(`${TASKS}.listed`, 'is', 'on')], put('@it', '@wish')), card('hamlet.wish', [], does(`${TASKS}.enter`))];
  expect(comes('ask', 'list', ...work, grant, enter)).toEqual([true, true, true]);
  // Written down first they are on it by the time that the other one looks.
  expect(comes('ask', 'list', ...work, enter, grant)).toEqual([false, false, false]);
  expect(comes('ask', 'list', ...work, card('hamlet.wish', [], put('@it', '@wish')))).toEqual([false, false, false]);
  expect(comes('ask', 'list', ...work)).toEqual([false, false, false]);
  const timer = [card('hamlet.wish', [asks(`${TASKS}.egg`, 'is', 'still')], does(`${TASKS}.turn`, { long: '300' })), card(`${TASKS}.rings`, [], put('@it', '@wish'))];
  expect(comes('ask', 'list', ...work, ...timer)).toContain(false);
});

test('an evening on which somebody has asked twice already does not spoil what is right', () => {
  const work = [...candle, card('hamlet.grown', [], put('@it', '@missed'))];
  const list = [card('hamlet.wish', [asks(`${TASKS}.listed`, 'is', 'on')], put('@it', '@wish')), card('hamlet.wish', [], does(`${TASKS}.enter`))];
  const boots = card(`${TASKS}.nobody`, [], put('@it', '@wish'), put('@it', '@missed'));
  const [one, two] = [nights('ask', 'list', 2, [...work, ...list], [1, 2, 3, 4, 5, 6]), nights('one', 'boots', 2, [...candle, boots])];
  expect(two.map((x) => x.ok)).toEqual([true, true, true]);
  // It can still happen on some night that there is no room for somebody where they would like to be.
  expect(one.filter((x) => x.ok).length).toBeGreaterThanOrEqual(5);
  // They had sat down all the same.
  expect([...one, ...two].reduce((n, x) => n + x.sat, 0)).toBeGreaterThan(0);
});

test('a night on which nobody had to ask twice is told otherwise than one on which it was no use', () => {
  const [say] = specOf(game.pastimes, { p: 'hamlet', key: 'ask' })!.amiss;
  const [atOnce, never] = [0, 23].map((n) => say!({ by: 'list' }, 37, (tale) => (tale === 'hamlet.strike' ? n : 0)));
  expect(atOnce).toContain('Nobody had to ask twice');
  expect(never).not.toContain('Nobody had to ask twice');
});

test('one habit looks after a whole village if it is asked about everything, and not if it waits for one thing', () => {
  expect(comes('one', 'boots', ...candle, card(`${TASKS}.nobody`, [], put('@it', '@wish'), put('@it', '@missed')))).toEqual([true, true, true]);
  expect(comes('one', 'boots', ...candle, card(`${TASKS}.nobody`, [], put('@it', '@wish'), put('@idle', '@missed')))).toEqual([true, true, true]);
  for (const when of ['hamlet.grown', 'hamlet.wish', 'hamlet.died']) expect(comes('one', 'boots', ...candle, card(when, [], put('@it', '@wish'), put('@it', '@missed'), put('@idle', '@missed'))), when).toContain(false);
});

test('what was made for one of them is asked for soon after it was left, never before, and that is where it comes up again', () => {
  const life = { ...pass(load('v19-pastime-2'), 1) };
  const mine: Life = { ...life, habits: as([...candle, card('hamlet.grown', [], put('@it', '@missed')), card('hamlet.wish', [], put('@it', '@wish'))], life) };
  const next = (...gifts: Gift[]) => tasksOf(game.step(has(mine, { shut: true, now: null, last: null, done: { 'ember.box': 1, 'hamlet.stool': 1 }, gifts }), { do: 'deed', p: TASKS, key: 'open' }))!.now!;
  expect(next('chalk', 'egg').d.by).toBeUndefined();
  expect(next('chalk', 'egg', 'list')).toMatchObject({ key: 'ask', d: { by: 'list' } });
  expect(['ask', 'one']).toContain(next('chalk', 'egg', 'boots').key);
  const needs = specOf(game.pastimes, { p: 'hamlet', key: 'one' })!.needs({ by: 'boots' });
  expect(GIFTS.filter((x) => isOfUse(x, needs, { by: 'boots' }))).toEqual(['boots']);
  // Waiting for that goes by nothing which marks, timer or list could change.
  const boots = (...more: DoCard[]) => [fresh(card(`${TASKS}.nobody`, [], put('@it', '@missed'), ...more), SLATE, 0)];
  expect(goesBy(game, boots())).toEqual([]);
  expect(goesBy(game, boots(does(`${TASKS}.mark`))).map((x) => x.key)).toContain('marks');
});
