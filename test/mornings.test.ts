import { readFileSync } from 'node:fs';
import { expect, test } from 'vitest';
import { createGame } from '../src/core/game.ts';
import { mix } from '../src/core/rand.ts';
import { read } from '../src/core/save.ts';
import type { Args, Life, Pastime } from '../src/core/types.ts';
import { pastimes } from '../src/pastimes/index.ts';
import { known, offers, rested, retold, statute, type Statute } from '../src/pastimes/statute/rules.ts';
import { coins, meansOf, wordPrice } from '../src/pastimes/statute/coined.ts';
import { loses } from '../src/pastimes/statute/head.ts';
import { countsAs } from '../src/pastimes/statute/law.ts';
import { advice, deedOf, hurt, sayStep, wouldStep, type Step } from '../src/pastimes/statute/near.ts';
import { between, brink, happens, occurs, spoils, STEPS, wishOf, withAll, type Which } from '../src/pastimes/statute/sides.ts';
import { rooms } from '../src/rooms.ts';
import { twists } from '../src/twists/index.ts';

/** On the side of one of two people every few mornings something that can be said is wrong, and that can be seen before it is said. Nobody waits where there is nothing to say. */

const game = createGame([{ ...statute, later: false } as unknown as Pastime]);
const of = (life: Life) => life.pastimes.statute!.s as Statute;
const text = (name: string): string => readFileSync(new URL(`./saves/${name}.json`, import.meta.url), 'utf8');
const { life: full } = read(text('v20-pastimes-2-6-and-8'), createGame(pastimes, twists, rooms).pastimes);
/** Two lives, of which only the street is left. */
const saves: Life[] = [read(text('v13-pastime-6'), game.pastimes).life, { ...full, deal: ['statute'], pastimes: { statute: { ...full.pastimes.statute!, folded: false } }, habits: [], twists: [] }];
const tries = (life: Life, key: string, args: Args = {}): Life => game.step(life, { do: 'deed', p: 'statute', key, args });
const pass = (life: Life, seconds: number) => game.step(life, { do: 'pass', to: life.now + seconds, here: true });
/** Everything that is asked about something else gets an answer, and somebody's side is taken. */
function clear(life: Life, x: Which): Life {
  for (const [key, args] of [['hear', {}], ['refuse', {}], ['hire', {}], ['heed', {}], ['custom', { what: 'none' }], ['dare', { what: 'no' }]] as const) life = tries(life, key, args);
  return of(life).sides.open?.mine === '' ? tries(life, 'side', { who: x }) : life;
}
function morning(life: Life, x: Which): Life {
  const { day } = of(life);
  for (let k = 0; k < 20 && of(life).day === day; k++) life = pass(tries(clear(life, x), 'morning'), 3);
  for (let k = 0; k < 9 && of(life).told > 0; k++) life = pass(life, 3);
  return clear(life, x);
}
const says = (life: Life, { moves }: Pick<Step, 'moves'>): Life => {
  const { i } = between(of(life), of(life).sides.open!.mine as Which)!;
  return moves.reduce((l, m) => { const { key, args } = deedOf(m, i); return tries(l, key, args); }, life);
};
const mineOf = (s: Statute): Which | undefined => s.sides.open?.mine || undefined;
/** A morning with a quarrel in it, on which there is something to be said about it. */
function asked(n = 0): { life: Life; x: Which } {
  let life = clear(saves[n % saves.length]!, 'a');
  for (let k = 0; k < 40; k++) {
    const x = mineOf(of(life));
    if (x && advice(of(life), x).fresh.length > 0 && !between(of(life), x)!.laws.length) return { life, x };
    life = morning(life, 'a');
  }
  throw new Error('nobody wants anything');
}

test('in every three mornings on somebody’s side there is an answer that is wrong for something, whoever answers and however', { timeout: 60_000 }, () => {
  let sided = 0;
  const lazy = { asked: 0, wrong: 0 };
  for (const [n, from] of [...saves, ...saves].entries()) {
    const x: Which = n % 2 === 0 ? 'a' : 'b';
    let life = clear({ ...structuredClone(from), seed: 400 + n }, x);
    let without = 0;
    for (let k = 0; k < 28; k++) {
      const s = of(life);
      const mine = mineOf(s);
      if (!mine) without = 0;
      else {
        sided += 1;
        const { fresh, wrong, out } = advice(s, mine);
        const all = [...fresh, ...wrong];
        // Where no word does it a line has to go for it.
        if (out && fresh.length === 0) life = tries(life, 'strike', { law: `L${out.id}` });
        // Whose turn it is to have a day off is such an answer as well, and so is sitting between the two.
        const other = brink(s) || (occurs(s) !== undefined && !!spoils(s, mine));
        without = other || (fresh.length > 0 && wrong.length > 0) ? 0 : without + 1;
        expect(without, `${n}: morning ${k}, ${all.map((y) => sayStep(s, y)).join('; ')}`).toBeLessThan(3);
        if (all.length > 0) {
          const short = all.reduce((a, b) => (sayStep(s, b).length < sayStep(s, a).length ? b : a));
          lazy.asked += 1;
          lazy.wrong += Number(wrong.some((y) => y === short));
          life = says(life, all[mix(n, k, 9) % all.length]!);
        }
      }
      life = morning(life, x);
    }
  }
  expect(sided).toBeGreaterThan(70);
  // Nor is it enough to press whatever is shortest.
  expect(lazy.wrong / lazy.asked).toBeGreaterThan(0.12);
});

test('what stands beside a sentence is what comes of it, and each of the wrong ones is wrong in the way that it says', () => {
  for (const n of [0, 1]) {
    const { life, x } = asked(n);
    const s = of(life);
    const { fresh, wrong } = advice(s, x);
    for (const step of [...fresh, ...wrong]) {
      const { then } = wouldStep(s, step);
      const after = of(says(life, step));
      const went = (all: typeof then) => all.map((o) => [o.end, o.way.act, o.way.thing, o.way.when]);
      expect(went(retold(withAll(after))), sayStep(s, step)).toEqual(went(then));
    }
    for (const step of wrong) {
      const after = of(says(life, step));
      if (step.is === 'shuts') expect(between(after, x)!.laws.length).toBeGreaterThan(0);
      if (step.is === 'hurts') expect(after.sides.open!.rush - s.sides.open!.rush).toBeGreaterThan(0);
    }
  }
});

test('whoever is the worse for a word opens the door to the other one, each of them once', () => {
  const { life, x } = asked();
  const s = of(life);
  const steps = [...advice(s, x).fresh, ...advice(s, x).wrong];
  for (const step of steps) expect(of(says(life, step)).sides.open!.rush, sayStep(s, step)).toBe(s.sides.open!.rush + hurt(s, step).length);
});

test('once nothing else would come first it has come to their mind by the morning', () => {
  let { life, x } = asked();
  for (let k = 0; k < 30; k++) {
    const s = of(life);
    const q = s.sides.open;
    if (!q || q.mine !== x) return;
    if (occurs(s) && q[x].step < STEPS - 1 && s.how !== 'turns') {
      const next = of(morning(life, x));
      expect(next.sides.open?.[x].step ?? STEPS).toBe(q[x].step + 1);
      return;
    }
    const [first] = advice(s, x).fresh;
    life = morning(first ? says(life, first) : life, x);
  }
  throw new Error('nothing has ever come to anybody’s mind');
});

test('where every line that could have the next day off is needed for it, none has', () => {
  const { life, x } = asked();
  const s = structuredClone(of(life));
  const way = between(s, x)!.way;
  // One line for everything that would come first, and nothing else on the board.
  const nearer = between(s, x)!.sooner;
  const base = s.laws[0]!;
  Object.assign(s, { how: 'turns', rota: [], off: 0, customs: [], street: [], amends: [], laws: nearer.slice(0, 8).map((w, i) => ({ ...base, id: 900 + i, must: false, by: 'you', who: w.who, act: w.act, thing: w.thing, when: w.when, why: '' })) });
  delete s.last.off;
  const left = between(s, x)!;
  expect(left.way.act).toBe(way.act);
  if (left.sooner.length > 0) return;
  expect(rested(s).every((l) => !retold({ ...s, last: { ...s.last, off: l.id } }).some((o) => happens(o, wishOf(s.sides.open!, x))))).toBe(true);
  expect(offers(s)).toBe(false);
});

test('whoever has got what they wanted has a word that nobody else has, and it means a number of things from the first day', () => {
  const life = structuredClone(asked().life);
  const s = of(life);
  Object.assign(s.sides, { open: null, ends: {} });
  Object.assign(s, { end: 0, can: { why: true, when: true, must: true } });
  expect(coins(s)).toEqual([]);
  expect(tries({ ...life, ennui: 500 }, 'coin', { whose: 'sending.a' }).ennui).toBe(500);
  s.sides.ends = { sending: { how: 'a', a: 'Oda', b: 'Bram', n: 1 }, asking: { how: 'both', a: 'Wen', b: 'Osk', n: 1 } };
  expect(coins(s).map((c) => c.who)).toEqual(['Oda', 'Wen', 'Osk']);
  const n = wordPrice(s);
  expect(tries({ ...life, ennui: n - 1 }, 'coin', { whose: 'sending.a' }).ennui).toBe(n - 1);
  const told = tries({ ...life, ennui: n + 7 }, 'coin', { whose: 'sending.a' });
  expect(told.ennui).toBe(7);
  expect(coins(of(told)).map((c) => c.who)).toEqual(['Wen', 'Osk']);
  expect(wordPrice(of(told))).toBeGreaterThan(n);
  expect(known(of(told), 'thing')).toContain('thing:food');
  // On a line it speaks of all of them at once, and it is nothing that anybody could do.
  const [line] = of(told).laws;
  const one = tries(told, 'change', { at: `L${line!.id}:thing`, to: 'thing:food' });
  expect(of(one).laws[0]!.thing).toBe('thing:food');
  expect(meansOf('thing:food')).toContain('a pie');
  expect(statute.deeds.count!.slots![0]!.options(of(told), true).some((o) => o.value === 'thing:food')).toBe(false);
  expect(statute.deeds.change!.slots![1]!.options(of(told), true).some((o) => o.value === 'thing:food')).toBe(true);
});

test('a word that somebody has told you keeps what it means, also when everybody has had to do it for a day', () => {
  const life = structuredClone(asked().life);
  const s = of(life);
  Object.assign(s.sides, { open: null, next: 9999 });
  const line = { ...s.laws[0]!, must: false, by: 'you' as const, who: 'who:grown', act: 'act:take', thing: 'thing:feather', when: '', why: '' };
  Object.assign(s, { end: 0, petition: null, unread: false, reader: 'here', due: 9999, dares: { ...s.dares, next: 9999 }, laws: [line], amends: [{ word: 'act:take', atom: 'act:borrow', on: true, at: 9999 }], customs: [], head: { ...s.head, open: true }, words: [...new Set([...s.words, 'thing:feather'])] });
  expect(loses(s, line)[1]).toMatchObject({ of: 4, lose: 0 });
  const next = of(pass(tries({ ...life, ennui: 900 }, 'upend', { line: `L${line.id}` }), 6));
  expect(next.last.fest).toBeDefined();
  // Nobody does what only stands for others.
  for (const o of retold(next)) expect(o.way.thing).not.toBe('thing:feather');
  expect(countsAs(next, 'thing:feather')).toHaveLength(4);
  expect(countsAs(next, 'act:take')).not.toContain('act:borrow');
});

test('to mind something again is a word like any other, and is held against whoever says it where somebody is the worse for it', () => {
  const { life, x } = asked(1);
  const s = structuredClone(of(life));
  const act = 'act:look';
  Object.assign(s, { customs: [{ act, at: 9999 }] });
  const before = { ...life, pastimes: { statute: { ...life.pastimes.statute!, s } } };
  const step = { moves: [{ do: 'object' as const, act }], left: between(s, x)! };
  const after = of(tries(before, 'object', { what: act }));
  expect(after.customs).toEqual([]);
  expect(after.sides.open!.rush - s.sides.open!.rush).toBe(hurt(s, step).length);
});

test('a board from before there was anything to be told of a dare goes on as it was, with the dare that was open on it', () => {
  const { life: was } = JSON.parse(text('v22-pastime-6')) as { life: Life };
  const { v, s: old } = was.pastimes.statute! as unknown as { v: number; s: Statute };
  expect(v).toBeLessThan(statute.v);
  const life = read(text('v22-pastime-6'), game.pastimes).life;
  const { who, line, day, on, marks, did } = old.dares.open!;
  expect(of(life)).toMatchObject({ laws: old.laws, amends: old.amends, day: old.day, dares: { ...old.dares, open: { who, line, day, on, marks, did }, done: null } });
  expect(of(pass(tries(life, 'morning'), 9)).dares.open?.marks).toHaveLength(old.dares.open!.marks.length + 1);
});
