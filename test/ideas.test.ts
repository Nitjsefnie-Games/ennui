import { readFileSync } from 'node:fs';
import { expect, test } from 'vitest';
import { createGame } from '../src/core/game.ts';
import { mix } from '../src/core/rand.ts';
import { read } from '../src/core/save.ts';
import { pastimes } from '../src/pastimes/index.ts';
import { names, sayComes, sayDoing, sheet } from '../src/pastimes/statute/ideas.ts';
import { boardOf, opener } from '../src/pastimes/statute/law.ts';
import { advice, comesOfStep, far, steps, taken } from '../src/pastimes/statute/near.ts';
import type { Statute } from '../src/pastimes/statute/rules.ts';
import { markOf, minds, missing, noSides, STEPS, wishOf, type Which } from '../src/pastimes/statute/sides.ts';
import { QUARRELS } from '../src/pastimes/statute/stories.ts';
import { WANTS } from '../src/pastimes/statute/wants.ts';
import { rooms } from '../src/rooms.ts';
import { twists } from '../src/twists/index.ts';

/** What comes to somebody before what is waited for, and what can be said about it, on the boards of old saves. */

const game = createGame(pastimes, twists, rooms);
const saves = ['v13-pastime-6', 'v11-pastimes-3-and-6', 'v20-pastimes-2-6-and-8'].map((name) => read(readFileSync(new URL(`./saves/${name}.json`, import.meta.url), 'utf8'), game.pastimes).life.pastimes.statute!.s as Statute);
const boards = saves.flatMap((base) => Object.keys(QUARRELS).flatMap((key) => (['a', 'b'] as const).map((x, n): { s: Statute; x: Which } => {
  const s = structuredClone(base);
  const step = mix(429, key.length, n) % STEPS;
  s.sides = { ...noSides(), open: { key, a: { who: 'Ann', step: x === 'a' ? step : 0 }, b: { who: 'Ben', step: x === 'b' ? step : 0 }, mine: x, put: false, round: n, since: s.day, rush: 0, said: 0, at: 0, tried: [] } };
  for (const p of s.cast) delete p.for;
  Object.assign(s.cast.find((p) => !WANTS[p.want]!.nice && !WANTS[p.want]!.self)!, { for: x, want: QUARRELS[key]![x].theme, wit: 29 });
  s.last = { n: s.day, cast: s.cast.map((p) => ({ ...p })), dark: false, shy: false, keen: false, still: false };
  minds(s);
  return { s, x };
})));

test('there are never more than three things to say, no two of them with the same words, and each says what it comes to', () => {
  let asked = 0;
  for (const { s, x } of boards) {
    const { fresh, wrong } = advice(s, x);
    const all = [...fresh, ...wrong].map((step) => sayComes(comesOfStep(s, x, step)));
    asked += Number(all.length > 1);
    expect(all.length).toBeLessThan(4);
    expect(new Set(all).size, all.join('; ')).toBe(all.length);
    expect(all).not.toContain('');
  }
  expect(asked).toBeGreaterThan(20);
});

test('what is named is gone after that, and nothing that is not named', () => {
  for (const { s, x } of boards) for (const step of [...advice(s, x).fresh, ...advice(s, x).wrong]) {
    const come = comesOfStep(s, x, step);
    const open = opener(boardOf(taken(s, step.moves, step.left.p.name)!), step.left.p.name);
    const { whole, part } = names(come.out, come.all);
    const named = new Set([...whole, ...part].flatMap((y) => y.of));
    for (const w of come.all) expect(open(w), sayComes(come)).toBe(!named.has(w));
    // Whoever reads that it shuts out what is waited for can tell.
    const goal = whole.find((y) => y.of.includes(come.goal));
    if (goal) expect(sayComes(come)).toContain(sayDoing({ act: goal.act, thing: goal.thing }).split(' ')[0]!);
  }
});

test('the sheet has a mark for everything that comes sooner, and fewer with each step that leads there', () => {
  for (const { s: from, x } of boards) {
    let s = from;
    for (let k = 0; k < 12; k++) {
      const now = missing(s, x)!;
      const { rows, cols } = sheet(s, now, wishOf(s.sides.open!, x));
      expect(rows.flatMap((r) => r.cells).reduce((n, c) => n + c.n, 0)).toBe(now.sooner.length);
      expect(rows.some((r) => r.cells.some((c) => c.goal))).toBe(true);
      for (const r of rows) expect(r.cells).toHaveLength(cols.length);
      const [first] = advice(s, x).fresh;
      if (far(now, s) === 0 || !first) break;
      const was = markOf(s);
      const then = structuredClone(taken(s, first.moves, now.p.name)!);
      then.sides.open!.tried.push({ at: k, was });
      expect(far(missing(then, x)!, then)).toBeLessThan(far(now, s));
      s = then;
    }
  }
});

test('a deed is named with whatever it is done to', () => {
  expect(sayDoing({ act: 'act:hat', thing: 'thing:candle', when: 'when:dawn' })).toBe('putting a hat on a candle before breakfast');
  expect(sayDoing({ act: 'act:blow', thing: 'thing:candle' })).toBe('blowing out a candle');
  expect(sayDoing({ act: 'act:lead', thing: 'thing:hen' })).toBe('leading a hen home');
  expect(sayDoing({ act: 'act:fall', thing: 'thing:well', when: 'when:dusk' })).toBe('falling in a well at dusk');
});

test('where the nearest way of doing it is forbidden and another one is not, the ring says so, and letting it in is an answer', () => {
  const shut = boards.flatMap(({ s, x }) => { const now = missing(s, x)!; return now.laws.length === 0 && now.sooner.length > 0 && now.shut ? [{ s, x, now }] : []; });
  expect(shut.length).toBeGreaterThan(0);
  for (const { s, x, now } of shut) expect(sheet(s, now, wishOf(s.sides.open!, x)).rows.some((r) => r.cells.some((c) => c.goal === 'shut'))).toBe(true);
  expect(shut.some(({ s, x }) => advice(s, x).fresh.some((step) => sayComes(comesOfStep(s, x, step)).includes('Lets in')))).toBe(true);
});

test('once nothing comes sooner the ring is whole, whatever line stands against the nearest way of doing it', () => {
  let whole = 0;
  for (const { s: from, x } of boards) {
    let s = from;
    for (let k = 0; k < 12; k++) {
      const now = missing(s, x)!;
      if (now.laws.length === 0 && now.sooner.length === 0) {
        whole += Number(!!now.shut);
        const goals = sheet(s, now, wishOf(s.sides.open!, x)).rows.flatMap((r) => r.cells.flatMap((c) => c.goal ?? []));
        expect(goals).toContain('open');
        expect(goals).not.toContain('shut');
        break;
      }
      // By closing what comes sooner, and never by letting the nearest in.
      const step = steps(s, x).find((y) => !y.again && (!now.shut || y.left.shut)) ?? advice(s, x).fresh[0];
      if (!step) break;
      const was = markOf(s);
      s = structuredClone(taken(s, step.moves, now.p.name)!);
      s.sides.open!.tried.push({ at: k, was });
    }
  }
  expect(whole).toBeGreaterThan(0);
});
