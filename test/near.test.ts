import { readFileSync } from 'node:fs';
import { expect, test } from 'vitest';
import { createGame } from '../src/core/game.ts';
import { mix } from '../src/core/rand.ts';
import { read } from '../src/core/save.ts';
import type { Args, Input, Life, Pastime } from '../src/core/types.ts';
import { pastimes } from '../src/pastimes/index.ts';
import { advice, deedOf, far, sayStep, steps, taken, type Move, type Step } from '../src/pastimes/statute/near.ts';
import { edited, type How } from '../src/pastimes/statute/law.ts';
import { sayWay, statute, valid, type Statute } from '../src/pastimes/statute/rules.ts';
import { happens, leaves, markOf, minds, missing, noSides, STEPS, wishOf, type Which } from '../src/pastimes/statute/sides.ts';
import { QUARRELS } from '../src/pastimes/statute/stories.ts';
import { WANTS } from '../src/pastimes/statute/wants.ts';
import { kindOf } from '../src/pastimes/statute/words.ts';
import { rooms } from '../src/rooms.ts';
import { twists } from '../src/twists/index.ts';

const game = createGame([{ ...statute, later: false } as unknown as Pastime]);
const whole = createGame(pastimes, twists, rooms);
const of = (life: Life) => life.pastimes.statute!.s as Statute;
const text = (name: string) => readFileSync(new URL(`./saves/${name}.json`, import.meta.url), 'utf8');
const quarrel = read(text('v13-pastime-6'), game.pastimes).life;
const full = read(text('v11-pastimes-3-and-6'), whole.pastimes).life;
const deed = (life: Life, key: string, args: Args = {}) => game.step(life, { do: 'deed', p: 'statute', key, args });
const pass = (life: Life, seconds: number) => game.step(life, { do: 'pass', to: life.now + seconds, here: true });

/** One of many boards that have been written on for a while, and somebody on it who waits for one of the many things that somebody can wait for. */
function board(n: number): { s: Statute; x: Which } {
  const roll = (salt: number, of: number) => mix(326, n, salt) % of;
  const s = structuredClone(of(roll(0, 2) ? full : quarrel));
  const keys = Object.keys(QUARRELS);
  const key = keys[roll(1, keys.length)]!;
  const x: Which = roll(2, 2) ? 'a' : 'b';
  const side = (y: Which) => ({ who: y === 'a' ? 'Ann' : 'Ben', step: y === x ? roll(3, STEPS) : 0 });
  Object.assign(s, { how: (['letter', 'turns', 'meant', 'names'] as How[])[roll(4, 4)], petition: null, customs: [], sides: { ...noSides(), open: { key, a: side('a'), b: side('b'), mine: x, put: false, round: roll(5, 2), since: s.day, rush: 0, said: 0, at: 0, tried: [] } } });
  if (s.how === 'names') s.laws = s.laws.map((l) => ({ ...l, names: s.cast.slice(0, 2).map((p) => p.name) }));
  for (let k = 0; k < 14; k++) {
    const law = s.laws[roll(20 + k, s.laws.length)]!;
    const kind = (['act', 'thing', 'when'] as const)[roll(40 + k, 3)]!;
    const words = s.words.filter((a) => kindOf(a) === kind);
    const e = { do: 'count', atom: words[roll(60 + k, words.length)]!, word: law[kind], on: true } as const;
    if (law[kind] && valid(s, e)) s.amends = edited(s, e, 0, s.day).amends;
  }
  for (const p of s.cast) delete p.for;
  // Whoever has thought about it for long enough thinks of everything.
  Object.assign(s.cast.find((p) => !WANTS[p.want]!.nice && !WANTS[p.want]!.self)!, { for: x, want: QUARRELS[key]![x].theme, wit: 96 });
  s.last = { n: s.day, cast: s.cast.map((p) => ({ ...p })), dark: false, shy: false, keen: false, still: false };
  minds(s);
  return { s, x };
}
/** What leads there of what the page offers, and where there is nothing any more the line that it would begin again without. */
function offers(s: Statute, x: Which): Pick<Step, 'moves'>[] {
  const { fresh, out } = advice(s, x);
  return fresh.length > 0 ? fresh : out ? [{ moves: [{ do: 'strike', law: out.id }] }] : [];
}

test('after each step that is offered less is missing than before', () => {
  for (let n = 0; n < 60; n++) {
    const { s, x } = board(n);
    const now = missing(s, x);
    for (const { moves, left } of steps(s, x)) {
      const then = taken(s, moves, left.p.name)!;
      expect(far(missing(then, x)!, then), `${n}`).toBeLessThan(far(now!, s));
    }
  }
});

test('two lines with a word in common are widened by the same word, which is offered once', () => {
  let shut = 0;
  for (let n = 0; n < 20; n++) {
    const { s, x } = board(n);
    s.laws = s.laws.slice(0, 2).flatMap((l, i) => [l, { ...l, id: 9000 + i }]);
    const { fresh, wrong } = advice(s, x);
    const all = [...fresh, ...wrong].map((y) => JSON.stringify(y.moves));
    expect(new Set(all).size, all.join('; ')).toBe(all.length);
    shut += wrong.length;
  }
  expect(shut).toBeGreaterThan(0);
});

test('whoever goes by any of what leads there gets there, and never comes back to a board', () => {
  const N = 60;
  for (let n = 0; n < N; n++) {
    let { s, x } = board(n);
    const seen = new Set([markOf(s)]);
    let there = false;
    for (let k = 0; k < 40; k++) {
      // What comes to nobody's mind yet will in time.
      if (far(missing(s, x)!, s) === 0) { there = true; break; }
      const all = offers(s, x);
      const pick = all[mix(7, n, k) % Math.max(1, all.length)];
      if (!pick) break;
      const was = markOf(s);
      s = structuredClone(taken(s, pick.moves, missing(s, x)!.p.name)!);
      s.sides.open!.tried.push({ at: k, was });
      expect(seen.has(markOf(s)), `${n}: ${k}`).toBe(false);
      seen.add(markOf(s));
    }
    expect(there, `${n}`).toBe(true);
  }
});

test('a board that a hand has just left is not offered again as a way forward', () => {
  const { s, x } = [...Array(20).keys()].map(board).find(({ s, x }) => steps(s, x).length > 1)!;
  const [first] = steps(s, x);
  const then = structuredClone(taken(s, first!.moves, first!.left.p.name)!);
  const back = structuredClone(s);
  back.sides.open!.tried = [{ at: 1, was: markOf(then) }];
  expect(steps(back, x).find((y) => sayStep(back, y) === sayStep(s, first!))).toMatchObject({ again: true });
  // What is changed at one moment is one change, and only where a side has been taken.
  leaves(back, { now: 5, habit: 0 } as never);
  leaves(back, { now: 5, habit: 0 } as never);
  // What a habit has changed can be put back.
  leaves(back, { now: 6, habit: 3 } as never);
  expect(back.sides.open!.tried).toHaveLength(2);
  back.sides.open!.mine = '';
  leaves(back, { now: 6, habit: 0 } as never);
  expect(back.sides.open!.tried).toHaveLength(2);
});

test('a board from the beginning of a long day is not offered again as a way forward', () => {
  const { s, x } = [...Array(20).keys()].map(board).find(({ s, x }) => steps(s, x).length > 1)!;
  const [first] = steps(s, x);
  const then = taken(s, first!.moves, first!.left.p.name)!;
  const day = structuredClone(s);
  // A hundred other boards since then, and each of them left twice.
  for (let k = 0; k < 200; k++) {
    Object.assign(day, structuredClone({ laws: k === 0 ? then.laws : s.laws, amends: k === 0 ? then.amends : [], customs: k === 0 ? then.customs : [{ act: `act:${k % 100}` }] }));
    leaves(day, { now: k + 1, habit: 0 } as never);
  }
  Object.assign(day, structuredClone({ laws: s.laws, amends: s.amends, customs: s.customs }));
  expect(day.sides.open!.tried).toHaveLength(101);
  expect(steps(day, x).find((y) => sayStep(day, y) === sayStep(s, first!))).toMatchObject({ again: true });
});

test('a hand can do every step that is offered, and it comes to what was said', () => {
  const life = structuredClone(quarrel);
  Object.assign(of(life), { petition: null, reader: '', unread: false });
  const x = of(life).sides.open!.mine as Which;
  const all = steps(of(life), x);
  expect(all.length).toBeGreaterThan(1);
  for (const step of all) {
    const i = missing(of(life), x)!.i;
    const after = step.moves.reduce((l: Life, m: Move) => { const d = deedOf(m, i); const next = deed(l, d.key, d.args); expect(next, d.key).not.toBe(l); return next; }, life);
    expect(sayWay(missing(of(after), x)!.p, missing(of(after), x)!.way)).toBe(sayWay(step.left.p, step.left.way));
    expect(missing(of(after), x)!.sooner).toHaveLength(step.left.sooner.length);
    expect(of(after).sides.open!.tried.at(-1)).toMatchObject({ was: markOf(of(life)) });
  }
});

test('only a few mornings one after the other have any ennui in them while nothing on the board is changed, and all of them where something is', () => {
  const habit: Input = { do: 'write', habit: { name: 'x', when: { p: 'statute', key: 'dull' }, ifs: [], dos: [{ p: 'statute', key: 'morning', args: {} }] } };
  const mornings = (from: Life, n: number, change: boolean) => {
    let life = from;
    const got: number[] = [];
    for (let i = 0; i < n; i++) {
      const s = structuredClone(of(life));
      Object.assign(s, { petition: null, reader: '', unread: false, due: 9999, told: 0, news: s.time });
      life = { ...life, pastimes: { statute: { ...life.pastimes.statute!, s } } };
      if (change) {
        const word = s.laws[0]!.act;
        for (const key of ['count', 'uncount']) life = deed(life, key, { what: s.words.filter((a) => kindOf(a) === 'act' && a !== word)[i % 4]!, as: word });
      }
      const next = deed(life, 'morning');
      got.push(next.ennui - life.ennui);
      life = pass(next, 9);
    }
    return got;
  };
  const start = game.step({ ...structuredClone(quarrel), ennui: 900, wonder: 2000, tired: { 'statute.morning': 4 }, rested: {} }, habit);
  const [idle, busy] = [mornings(start, 9, false), mornings(start, 9, true)];
  expect(idle.slice(4).every((n) => n === 0), idle.join()).toBe(true);
  expect(busy.every((n) => n > 0), busy.join()).toBe(true);
  expect(busy.slice(0, 2)).toEqual(idle.slice(0, 2));
});

test('a line that somebody else has written on the new board is changed like any other', () => {
  const life = structuredClone(quarrel);
  const s = of(life);
  const x = s.sides.open!.mine as Which;
  const { way } = missing(s, x)!;
  Object.assign(s, { end: 9, amends: [], laws: [{ ...s.laws[0]!, must: false, who: way.who, act: way.act, thing: way.thing, when: way.when, why: '', by: 'them' }] });
  expect(missing(s, x)!.laws).toHaveLength(1);
  expect(steps(s, x).map((y) => sayStep(s, y)).join()).toContain('Strike out');
});

test('what is said with one press tires a hand once', () => {
  const life = { ...pass(quarrel, 2), tired: { 'statute.count': 4 }, rested: {}, ennui: 0 };
  const word = of(life).laws[0]!.act;
  const [a, b] = of(life).words.filter((x) => valid(of(life), { do: 'count', atom: x, word, on: true })) as [string, string];
  const one = deed(life, 'count', { what: a, as: word });
  expect(one.ennui).toBeGreaterThan(0);
  const both = deed(one, 'count', { what: b, as: word });
  expect(of(both).amends).toHaveLength(of(one).amends.length + 1);
  expect(both.ennui).toBe(one.ennui);
  expect(deed(pass(one, 2), 'count', { what: b, as: word }).ennui).toBeGreaterThan(one.ennui);
});

test('a board from before anybody remembered which ones had been tried goes on, with the same lines, words and wishes', () => {
  const was = of((JSON.parse(text('v13-pastime-6')) as { life: Life }).life);
  const s = of(quarrel);
  expect(s).toMatchObject({ laws: was.laws, amends: was.amends, day: was.day, same: 0, sides: { ...was.sides, open: { ...was.sides.open, rush: 0, said: 0, at: 0, tried: [] } } });
  expect(of(pass(deed(quarrel, 'morning'), 9)).day).toBeGreaterThanOrEqual(was.day);
  expect(happens({ end: 'fine', way: missing(s, 'a')!.way, misses: [] }, wishOf(s.sides.open!, 'a'))).toBe(true);
});

test('no is said in more ways than anybody hears it in an evening', () => {
  let life = structuredClone(quarrel);
  const said = new Set<number>();
  for (let i = 0; i < 12; i++) {
    const s = structuredClone(of(life));
    Object.assign(s, { due: 9999, reader: '', unread: false, petition: { by: 'Wen', edit: { do: 'count', atom: `thing:${['duck', 'hen', 'egg'][i % 3]}`, word: 'thing:letter', on: true }, day: s.day, seen: true } });
    const was = s.voice.told.refused ?? [];
    life = deed({ ...life, pastimes: { statute: { ...life.pastimes.statute!, s } } }, 'refuse');
    said.add(of(life).voice.told.refused!.findIndex((at, way) => way > 1 && at !== (was[way] ?? -1)));
    life = pass(life, 200);
  }
  expect(said.size).toBe(12);
  expect(said).not.toContain(-1);
});
