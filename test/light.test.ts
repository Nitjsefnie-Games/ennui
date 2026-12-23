import { readFileSync } from 'node:fs';
import { describe, expect, test } from 'vitest';
import { sayTale } from '../src/core/chronicle.ts';
import { createGame } from '../src/core/game.ts';
import { fresh } from '../src/core/habits.ts';
import { read } from '../src/core/save.ts';
import type { Habit, Life, Tale } from '../src/core/types.ts';
import { AHEAD } from '../src/pastimes/ember/end.ts';
import type { Guest } from '../src/pastimes/ember/guests.ts';
import { flame } from '../src/pastimes/ember/kinds.ts';
import type { Ember } from '../src/pastimes/ember/rules.ts';
import { BURNS, CHAIRS, stage } from '../src/pastimes/ember/works.ts';
import { pastimes } from '../src/pastimes/index.ts';
import { rooms } from '../src/rooms.ts';
import { howNow, tell } from '../src/twists/telling.ts';
import { twists } from '../src/twists/index.ts';

/** What comes to the light of pastime 1 once it has become a part of the others, what they put up on the wall, and what is said of it all. */

const game = createGame(pastimes, twists, rooms);
const saved = (name: string) => structuredClone(read(readFileSync(new URL(`./saves/${name}.json`, import.meta.url), 'utf8'), game.pastimes).life);
const candle = (life: Life) => life.pastimes.ember!.s as Ember;
const watch = (life: Life, seconds: number, at = 'ember', each: (life: Life, was: Life) => void = () => {}) => {
  for (const to = life.now + seconds; life.now < to;) {
    const was = life;
    life = game.step(life, { do: 'pass', to: life.now + 2, here: true, at });
    each(life, was);
  }
  return life;
};
/** It has been burning for so long with somebody about, and these have been met. */
function burning(sat: number, met: readonly Guest[] = [], name = 'v10-pastime-2'): Life {
  const life = saved(name);
  const s = candle(life);
  Object.assign(s, { lit: true, wax: 700, wick: 400, shield: 0, coming: 0, lull: 99, cold: 0, warming: false, far: false });
  s.end.sat = sat;
  s.guests.ends = Object.fromEntries(met.map((x) => [x, '']));
  return life;
}

test('nobody comes in the first ten minutes, nor to an empty room before they have been seen, nor to another page', () => {
  const met = (life: Life) => Object.keys(candle(life).guests.ends);
  expect(met(watch(burning(0), 560))).toEqual([]);
  expect(met(watch(burning(0), 720))).toEqual(['moth']);
  expect(met(watch(burning(2000), 400, 'hamlet'))).toEqual([]);
  expect(met(game.step(burning(2000), { do: 'pass', to: burning(0).now + 40_000 }))).toEqual([]);
  // Whoever looks for a few minutes has seen all of them, one after the other.
  expect(met(watch(burning(2000), 300))).toEqual(['moth', 'thief', 'fox']);
});

test('whoever looks for a minute finds somebody there, or something that was not so the last time', () => {
  for (let i = 0; i < 6; i++) {
    let there = false;
    watch({ ...burning(2000 + i * 200, ['moth', 'thief', 'fox']), habits: [] }, 74, 'ember', (life) => { there ||= candle(life).guests.who !== ''; });
    expect(there).toBe(true);
  }
});

/** Somebody has come, and is answered like this by a hand. */
function answered(who: Guest, how: string, change: Partial<Ember> = {}): Life {
  const life = { ...burning(2000, ['moth', 'thief', 'fox']), habits: [] };
  Object.assign(candle(life), change);
  Object.assign(candle(life).guests, { who, left: 9 });
  const next = game.step(life, { do: 'deed', p: 'ember', key: who, args: { how } });
  expect(next).not.toBe(life);
  expect(candle(next).guests.who).toBe('');
  return next;
}
describe('each of them can be answered in two ways, and which is better depends on the night', () => {
  test('a moth, by whether the air is still', () => {
    expect(candle(answered('moth', 'catch'))).toMatchObject({ lit: true, guests: { held: expect.any(Number) } });
    expect(candle(answered('moth', 'catch')).guests.held).toBeGreaterThan(20);
    expect(candle(answered('moth', 'catch', { coming: 2, force: 2 })).lit).toBe(false);
    expect(candle(watch(answered('moth', 'wave', { coming: 2, force: 3 }), 6)).lit).toBe(true);
    // The hand is at the door for a while.
    const away = answered('moth', 'catch');
    expect(game.step(away, { do: 'deed', p: 'ember', key: 'shield' })).toBe(away);
    expect(game.step(watch(away, 12), { do: 'deed', p: 'ember', key: 'shield' })).not.toBe(away);
  });
  test('a thief, by what there is in the dish', () => {
    const before = flame(candle(burning(2000)));
    expect(flame(candle(answered('thief', 'join')))).toBeGreaterThan(before + 200);
    expect(candle(answered('thief', 'join', { wax: 400 })).lit).toBe(false);
    expect(candle(answered('thief', 'pick', { wax: 400, wick: 800 }))).toMatchObject({ lit: true, wax: 400, wick: 450 });
  });
  test('a fox, by how tall the flame is, and whether it has seen that dog too often', () => {
    const tall = { wick: 640 };
    expect(candle(answered('fox', 'dog', tall)).guests).toMatchObject({ ajar: false, windows: expect.any(Number) });
    expect(flame(candle(answered('fox', 'dog', tall)))).toBeGreaterThan(flame({ ...candle(burning(2000)), wick: 640 }));
    expect(candle(answered('fox', 'dog')).guests).toMatchObject({ ajar: true, windows: 0 });
    expect(candle(answered('fox', 'dark')).guests.held).toBeGreaterThan(10);
    let life = answered('fox', 'dog', tall);
    const show = (how: string) => {
      Object.assign(candle(life), tall, { lit: true, wax: 700 });
      Object.assign(candle(life).guests, { who: 'fox', left: 9, windows: 0, dim: 0, ajar: false });
      life = structuredClone(game.step(life, { do: 'deed', p: 'ember', key: 'fox', args: { how } }));
      return candle(life).guests.ajar;
    };
    expect([1, 2, 3, 4, 5].map(() => show('dog'))).toEqual([false, false, false, false, true]);
    show('dark');
    expect(show('dog')).toBe(false);
  });
});

const alone = createGame(pastimes.slice(0, 1));
type Rule = [when: string, does: string, ...ifs: [key: string, op: 'atLeast' | 'is', v: number | string][]];
const habits = (...all: Rule[]): Habit[] => all.map(([when, act, ...ifs], i) => {
  const [key, how] = act.split(' ') as [string, string?];
  return fresh({ name: `${when} ${i}`, when: { p: 'ember', key: when }, ifs: ifs.map(([key, op, v]) => ({ p: 'ember', key, op, v })), dos: [{ p: 'ember', key, args: how ? { how } : {} }] }, i + 1, 0);
});
/** How much light there is on average over a few nights, for a candle that burns like the first one. */
function light(...rules: Rule[]): number {
  let [sum, n] = [0, 0];
  for (const seed of [1, 2, 3, 4, 5, 6]) {
    const life = structuredClone(alone.begin(seed));
    life.pastimes.ember!.folded = true;
    const s = candle(life);
    Object.assign(s, { cold: seed * 140, far: true, seen: 16, met: { draught: true, smoke: true, low: true, dark: true, shadow: true, people: true } });
    s.guests.ends = { moth: '', thief: '', fox: '' };
    life.habits = habits(['draught', 'shield'], ['smoke', 'trim'], ['low', 'feed'], ['dark', 'light'], ...rules);
    for (const l of alone.along(life, Array.from({ length: 2880 }, (_, i) => (i + 1) * 10))) [sum, n] = [sum + flame(candle(l)), n + 1];
  }
  return sum / n;
}
test('a habit can learn the answer, and one that asks first does better than one that always does the same', () => {
  const none = light();
  const asks: Record<Guest, Rule[]> = {
    moth: [['moth', 'moth catch', ['air', 'is', 'still']], ['moth', 'moth wave']],
    thief: [['thief', 'thief join', ['wax', 'atLeast', 500]], ['thief', 'thief pick']],
    fox: [['fox', 'fox dog', ['flame', 'atLeast', 600]], ['fox', 'fox dark']],
  };
  for (const [who, rules] of Object.entries(asks)) {
    const best = light(...rules);
    for (const [, does] of rules) expect(best, does).toBeGreaterThan(light([who, does]) + 2);
    expect(best, who).toBeGreaterThan(none + 5);
  }
  expect(light(...Object.values(asks).flat())).toBeGreaterThan(none + 40);
}, 30_000);

test('what they put up on the wall can be seen to grow for an hour, and is spoken of only once it has been there to be seen', () => {
  let life = burning(0);
  life.habits = [];
  Object.assign(candle(life), { works: 0 });
  // Nothing else is to be settled, and the candle burns by itself.
  const stages: number[] = [];
  const said: { kind: string; at: number }[] = [];
  for (let sat = 0; sat <= 3900; sat += 60) {
    Object.assign(candle(life), { lit: true, wax: 700, wick: 400 });
    life = structuredClone(watch(life, 60, 'ember', (l, was) => said.push(...l.lately.filter((t) => t.at > was.now && t.kind.startsWith('works-')).map((t) => ({ kind: t.kind, at: stage(candle(l)) })))));
    stages.push(stage(candle(life)));
  }
  expect(stages.slice(0, 9)).toEqual(Array(9).fill(0));
  expect(stages).toEqual(stages.toSorted((a, b) => a - b));
  expect(new Set(stages).size).toBeGreaterThan(7);
  expect(said.map((x) => x.kind)).toEqual(['works-stake', 'works-ladder', 'works-tall', 'works-done']);
  expect(said[0]!.at).toBeGreaterThan(1);
  Object.assign(candle(life).end, { open: life.now });
  expect(stage(candle(life))).toBe(CHAIRS);
  Object.assign(candle(life), { kind: 'same' });
  Object.assign(candle(life).end, { sat: 0 });
  expect(stage(candle(life))).toBe(BURNS);
  const told: string[] = [];
  watch(life, 320, 'ember', (l, was) => told.push(...l.lately.filter((t) => t.at > was.now && t.p === 'ember').map((t) => t.kind)));
  expect(told.filter((x) => x === 'theirs')).toHaveLength(1);
});

test.each(['v5-second-life', 'v9-pastime-2', 'v10-pastime-2'])('nobody hears of the candle twice in the same words within an hour of sitting beside it, nor in the morning after (%s)', (name) => {
  const all: { text: string; company: number; at: number }[] = [];
  let company = 0;
  const listen = (life: Life, seconds: number) => watch(life, seconds, 'ember', (l, was) => {
    company += 2;
    const news = l.lately.filter((t) => t.p === 'ember' && t.at > was.now);
    all.push(...news.filter((t: Tale) => howNow(game.pastimes, l, t).say).map((t) => ({ text: sayTale(t, game.pastimes), company, at: t.at })));
  });
  let life = saved(name);
  candle(life).end.sat = Math.max(candle(life).end.sat, 1400);
  life = listen(life, 3000);
  life = game.step(game.step(game.step(life, { do: 'leave' }), { do: 'pass', to: life.now + 8 * 3600 }), { do: 'return' });
  for (const { t, n, short } of tell(game.pastimes, life, life.past.at(-1)!).lines) if (t.p === 'ember' && !(short && n > 1)) all.push({ text: sayTale(t, game.pastimes), company, at: life.now });
  listen(life, 600);
  const last = new Map<string, number>();
  for (const { text, company: now } of all) {
    expect(text).not.toMatch(/undefined|NaN|@/);
    expect(now - (last.get(text) ?? -9999), text).toBeGreaterThan(3600);
    last.set(text, now);
  }
  expect(all.length).toBeGreaterThan(25);
}, 30_000);

test('a candle from before anybody came to its light goes on, and one in a later life is as far as it was', () => {
  const old = (name: string) => JSON.parse(readFileSync(new URL(`./saves/${name}.json`, import.meta.url), 'utf8')).life as Life;
  const first = old('v10-pastime-2');
  expect(first.pastimes.ember!.v).toBeLessThan(5);
  expect(candle(first)).not.toHaveProperty('guests');
  expect(candle(saved('v10-pastime-2'))).toMatchObject({ wax: candle(first).wax, wick: candle(first).wick, works: 0, guests: { who: '', ends: {} }, said: { company: 0, told: {} } });
  const later = old('v5-second-life');
  expect(later.finished.ember).toBeGreaterThan(0);
  expect(candle(saved('v5-second-life')).end.sat).toBeGreaterThanOrEqual(AHEAD);
});
