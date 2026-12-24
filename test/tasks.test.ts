import { readFileSync } from 'node:fs';
import { expect, test } from 'vitest';
import { createGame, fresh } from '../src/core/game.ts';
import { withChances } from '../src/core/odds.ts';
import { read } from '../src/core/save.ts';
import type { Habit, HabitDraft, IfCard, Life } from '../src/core/types.ts';
import { pastimes } from '../src/pastimes/index.ts';
import { rooms } from '../src/rooms.ts';
import { twists } from '../src/twists/index.ts';
import { soFar, specOf, TASKS, tasksOf } from '../src/twists/tasks.ts';

/** Nights that somebody asks for: when they ask, what a night comes to, and what is left for whoever has brought it about. */

const game = createGame(pastimes, twists, rooms);
const load = (name: string): Life => read(readFileSync(new URL(`./saves/${name}.json`, import.meta.url), 'utf8'), game.pastimes).life;
const NIGHT = 8 * 3600;
const candle = (when: string, key: string, ...ifs: IfCard[]): HabitDraft => ({ name: `${when} ${key}`, when: { p: 'ember', key: when }, ifs, dos: [{ p: 'ember', key, args: {} }] });
const fresher: IfCard = { p: 'ember', key: 'stale', op: 'under', v: 2 };
/** What everybody writes, and the same with one thing found out about it. */
const everybody = [candle('dark', 'light'), candle('smoke', 'trim'), candle('low', 'feed'), candle('draught', 'shield'), candle('door', 'shield')];
const careful = everybody.with(3, candle('draught', 'shield', fresher));
const as = (all: readonly HabitDraft[]): Habit[] => all.map((x, i) => fresh(x, 900 + i, 0));
const pass = (life: Life, seconds: number, here = true): Life => {
  // Company is counted as it passes, and not in one go.
  for (let left = seconds; left > 0; left -= 30) life = game.step(life, { do: 'pass', to: life.now + Math.min(30, left), here, at: here ? 'ember' : '' });
  return life;
};
const deed = (life: Life, key: string, args: Record<string, string> = {}): Life => game.step(life, { do: 'deed', p: TASKS, key, args });
const sleep = (life: Life): Life => game.step(game.step(game.step(life, { do: 'leave' }), { do: 'pass', to: life.now + NIGHT }), { do: 'return' });
/** An evening on which somebody has asked for a night on so many matches. */
const evening = (habits: readonly HabitDraft[]): Life => {
  const life = pass({ ...load('v10-pastime-2'), habits: as(habits) }, 240);
  const place = life.pastimes[TASKS]!;
  return { ...life, pastimes: { ...life.pastimes, [TASKS]: { ...place, s: { ...tasksOf(life)!, now: { p: 'ember', key: 'box', d: { n: 12 }, at: life.now, nights: 0 }, tally: null, was: null } } } };
};

test('somebody asks once there are habits enough and somebody has been there for a while, and never before', () => {
  const few = pass({ ...load('v10-pastime-2'), habits: as(everybody.slice(0, 3)) }, 600);
  expect(tasksOf(few)!.now).toBeNull();
  const life = pass({ ...load('v10-pastime-2'), habits: as(everybody) }, 600);
  expect(tasksOf(life)!.now).not.toBeNull();
  expect(specOf(game.pastimes, tasksOf(life)!.now!)).toBeDefined();
});

test('the habits that everybody writes do not bring the night about, and one thing found out does', () => {
  const nights = [1, 2, 3].map((i) => [everybody, careful].map((habits) => sleep(withChances(evening(habits), i))));
  for (const [plain, better] of nights) {
    expect(tasksOf(plain!)!.last).toMatchObject({ ok: false });
    expect(tasksOf(better!)!.last).toMatchObject({ ok: true, gift: 'chalk' });
  }
});

test('a night that is none takes nothing away, and it can be tried again on the next', () => {
  const life = evening(everybody);
  const back = sleep(life);
  expect(tasksOf(back)).toMatchObject({ now: { p: 'ember', key: 'box', nights: 1 }, gifts: [], done: {} });
  expect(back.habits.map((x) => [x.when, x.ifs, x.dos])).toEqual(life.habits.map((x) => [x.when, x.ifs, x.dos]));
});

test('a night that is only tried comes to what the same night comes to', () => {
  const life = game.step(evening(careful), { do: 'leave' });
  let last: Life = life;
  for (const x of game.along(life, [life.now + NIGHT], undefined, [])) last = x as Life;
  const tried = soFar(last, game.pastimes);
  const came = tasksOf(game.step(game.step(life, { do: 'pass', to: life.now + NIGHT }), { do: 'return' }))!.last!.came;
  expect(came).toEqual(tried);
});

test('what has been left are words for habits that nobody has otherwise', () => {
  const before = evening(careful);
  expect(Object.keys(before.firsts).filter((x) => x.includes(`:${TASKS}.mark`))).toEqual([]);
  const life = pass(sleep(before), 60);
  const own: HabitDraft = { name: 'count', when: { p: 'ember', key: 'smoke' }, ifs: [{ p: TASKS, key: 'marks', op: 'under', v: 3 }], dos: [{ p: TASKS, key: 'mark', args: {} }] };
  const written = game.step({ ...life, ennui: 50 }, { do: 'write', habit: own });
  expect(written.habits).toHaveLength(life.habits.length + 1);
  const { now } = written;
  expect(tasksOf(game.step(written, { do: 'pass', to: now + 3600 }))!.marks).toBe(3);
});

test('an egg timer rings after as long as it was turned for, about what it was turned for', () => {
  const life = evening(everybody);
  const place = life.pastimes[TASKS]!;
  const mine: Life = { ...life, pastimes: { ...life.pastimes, [TASKS]: { ...place, s: { ...tasksOf(life)!, gifts: ['chalk', 'egg'] } } } };
  const turned = game.step(mine, { do: 'deed', p: TASKS, key: 'turn', args: { long: '300' } });
  expect(tasksOf(game.step(turned, { do: 'pass', to: mine.now + 299 }))!.egg).toBe(mine.now + 300);
  const rung = game.step(turned, { do: 'pass', to: mine.now + 300 });
  expect(tasksOf(rung)!.egg).toBe(0);
  expect(`signal:${TASKS}.rings` in rung.firsts).toBe(true);
});

test('whoever would rather not is not asked again before they ask', () => {
  const shut = pass(deed(evening(everybody), 'shut'), 1800);
  expect(tasksOf(shut)!.now).toBeNull();
  expect(tasksOf(deed(shut, 'open'))!.now).not.toBeNull();
});

test('a break of half an hour is no night, and neither brings one about nor counts as one that failed', () => {
  const life = evening(careful);
  const back = game.step(game.step(game.step(life, { do: 'leave' }), { do: 'pass', to: life.now + 1800 }), { do: 'return' });
  expect(tasksOf(back)).toMatchObject({ now: { key: 'box', nights: 0 }, last: null, gifts: [] });
});

/** The plain habits with the better one on the slate, in the place of the one that is struck out. */
const thoughtOf = (): Life => {
  const life = evening(everybody);
  return deed(deed(life, 'note', { draft: JSON.stringify(careful[3]) }), 'strike', { id: '903' });
};
test('what is on the slate is lent for one night when it has been found to do, costs nothing, and is gone in the morning', () => {
  const life = thoughtOf();
  expect(tasksOf(sleep(life))!.last).toMatchObject({ ok: false });
  const lent = deed(life, 'lend');
  const back = sleep(lent);
  expect(tasksOf(back)!.last).toMatchObject({ ok: true, lent: [{ when: { key: 'draught' } }] });
  expect(back.habits.map((x) => [x.id, x.on])).toEqual(life.habits.map((x) => [x.id, x.on]));
  // A night can leave some by itself, with it or without it.
  expect(back.ennui).toBe(sleep(life).ennui);
  expect(tasksOf(back)!.slate).toEqual({ drafts: [], struck: [] });
});

test('whoever changes something on the slate has not tried that yet, and a break leaves it lent', () => {
  const lent = deed(thoughtOf(), 'lend');
  const rested = game.step(game.step(game.step(lent, { do: 'leave' }), { do: 'pass', to: lent.now + 900 }), { do: 'return' });
  expect(tasksOf(rested)!.slate.lent).toBe(true);
  expect(rested.habits.map((x) => x.id)).toEqual(lent.habits.map((x) => x.id));
  expect(tasksOf(deed(lent, 'rub', { at: '0' }))!.slate.lent).toBeUndefined();
});

test('nothing goes on the slate that has not been met, or that cannot be read', () => {
  const life = evening(everybody);
  for (const draft of ['', '{', '{}', JSON.stringify({ ...careful[3], dos: [{ p: 'bazaar', key: 'swap', args: { give: 'ring', who: '@any' } }] }), JSON.stringify({ ...careful[3], id: 900 })]) expect(deed(life, 'note', { draft })).toBe(life);
});
