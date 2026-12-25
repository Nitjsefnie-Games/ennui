import { readFileSync } from 'node:fs';
import { expect, test } from 'vitest';
import { createGame } from '../src/core/game.ts';
import { mix } from '../src/core/rand.ts';
import { read } from '../src/core/save.ts';
import type { Args, Life, Pastime } from '../src/core/types.ts';
import { pastimes } from '../src/pastimes/index.ts';
import { waysOf } from '../src/pastimes/statute/law.ts';
import { advice, deedOf, sayStep, vain, type Step } from '../src/pastimes/statute/near.ts';
import { bent, noChalk, turnings } from '../src/pastimes/statute/rival.ts';
import { statute, valid, type Statute } from '../src/pastimes/statute/rules.ts';
import { between, due, extra, isTold, minds, missing, other, RUSH, STEPS, wishOf, type Which } from '../src/pastimes/statute/sides.ts';
import { QUARRELS } from '../src/pastimes/statute/stories.ts';
import { fits, STAYS, streetOf, thinkable } from '../src/pastimes/statute/street.ts';
import { WANTS } from '../src/pastimes/statute/wants.ts';
import { kindOf } from '../src/pastimes/statute/words.ts';
import { rooms } from '../src/rooms.ts';
import { twists } from '../src/twists/index.ts';

/** A later quarrel asks for a thought that the first did not: both wait for the same person, nobody says what would come of a word, and whoever only presses is worse off than whoever thinks. */

const game = createGame([{ ...statute, later: false } as unknown as Pastime]);
const of = (life: Life) => life.pastimes.statute!.s as Statute;
const from = read(readFileSync(new URL('./saves/v13-pastime-6.json', import.meta.url), 'utf8'), game.pastimes).life;
const tries = (life: Life, key: string, args: Args = {}): Life => game.step(life, { do: 'deed', p: 'statute', key, args });
const pass = (life: Life, seconds: number, here = true) => game.step(life, { do: 'pass', to: life.now + seconds, ...(here && { here, at: 'statute' }) });
const morning = (life: Life) => pass(tries(['hear', 'refuse', 'hire', 'heed'].reduce((l, key) => tries(l, key), life), 'morning'), 9);
const SIDES = ['a', 'b'] as const;
const keys = Object.keys(QUARRELS);

/** Two who want something of each other, of one kind of quarrel or another, on a board with the plainest line there is against whoever would do it, or `as` it has been written on. */
function board(key: string, x: Which, kind: 'one' | 'may' | 'must', step = 0, more: (s: Statute) => void = () => {}, as = false): Life {
  const life = structuredClone(pass(from, 1));
  const s = of(life);
  const { of: one } = QUARRELS[key]!.one;
  Object.assign(s, { until: life.now + 40, how: '', petition: null, reader: '', unread: false, told: 0, hand: -99, due: 9999, customs: [], street: [], room: 4, ...(!as && { amends: [] }) });
  const q = { key, a: { who: 'Ann', step }, b: { who: 'Ben', step }, mine: '' as const, put: false, round: 0, since: s.day, rush: 0, said: 0, at: 0, tried: [], asks: { n: 0 }, ...(kind === 'one' ? { one } : { chalk: noChalk(kind === 'must') }) };
  Object.assign(s.sides, { open: q, ends: {}, done: null });
  for (const p of s.cast) { delete p.for; delete p.dares; }
  const people = s.cast.filter((p) => p.want !== 'kid' && p.want !== 'goat');
  (kind === 'one' ? [one] : SIDES).forEach((y, i) => Object.assign(people[i]!, { for: y, want: QUARRELS[key]![y].theme, wit: 96 }));
  // Nobody else does by chance what one of the two waits for.
  if (!as) for (const p of people.filter((c) => !c.for)) p.want = 'cook';
  if (!as) s.laws = [...new Set((kind === 'one' ? [one] : SIDES).map((y) => QUARRELS[key]![y].theme))].map((theme, i) => { const [way] = waysOf(theme, ''); return { id: 70 + i, must: false, who: 'who:grown', act: way!.act, thing: way!.thing, when: '', why: '', by: 'you' as const, made: 0, used: 9999 }; });
  s.nextLaw = 80;
  for (const theme of Object.values(QUARRELS[key]!).flatMap((y) => (typeof y === 'object' && 'theme' in y ? [y.theme] : []))) for (const k of ['who', 'act', 'thing', 'when'] as const) for (const w of Object.keys(WANTS[theme]![k])) if (!s.words.includes(`${k}:${w}`)) s.words = [...s.words, `${k}:${w}`];
  s.last = { n: s.day, cast: s.cast.map((p) => ({ ...p })), dark: false, shy: false, keen: false, still: false };
  more(s);
  minds(s);
  return tries(life, 'side', { who: x });
}

test('what the other one waits for of the same person is out of the ordinary, and can be done whatever has stayed in the street', () => {
  const street = streetOf(Object.keys(STAYS));
  for (const [key, { one, ...q }] of Object.entries(QUARRELS)) {
    const { theme } = q[one.of];
    expect(one.waits).toHaveLength(2 * STEPS);
    for (const [i, [wish]] of one.waits.entries()) {
      expect(wish, `${key} ${i}`).toHaveLength(i % STEPS === 0 ? 1 : 2);
      for (const atom of wish) expect(WANTS[theme]![kindOf(atom)][atom.split(':')[1]!], `${key} ${i}: ${atom}`).toBeGreaterThan(0);
      expect(waysOf(theme, '').some((w) => fits(wish, w) && thinkable(street, w)), `${key} ${i}`).toBe(true);
      // It is never the same thing that both of them wait for.
      for (const [own] of q[one.of].waits.slice(i < STEPS ? 0 : STEPS, i < STEPS ? STEPS : 2 * STEPS)) expect([...own].sort(), `${key} ${i}`).not.toEqual([...wish].sort());
    }
  }
});

/** A quarrel in which the one person would do it for the other one before they do it for yours. */
const behind = () => keys.flatMap((key) => SIDES.flatMap((x) => [0, 1].map((step) => ({ key, x, step, life: board(key, x, 'one', step) })))).filter(({ x, life }) => missing(of(life), x)?.theirs !== undefined);

test('what one person does counts for whoever of the two waits for it', () => {
  const all = behind();
  expect(all.length).toBeGreaterThan(5);
  for (const { key, x, step, life } of all) {
    const s = of(life);
    const { sooner, theirs, p } = missing(s, x)!;
    // Everything that comes before it is closed, and it is what they do.
    const next = structuredClone(life);
    of(next).laws = [...s.laws, ...sooner.slice(0, theirs).map((w, i) => ({ ...s.laws[0]!, id: 900 + i, who: w.who, act: w.act, thing: w.thing, when: w.when }))];
    const after = of(morning(next));
    expect(after.last.cast.filter((c) => c.for)).toHaveLength(1);
    expect(after.sides.open![other(x)].step, `${key} ${x} ${p.name}`).toBe(step + 1);
  }
});

test('a word that keeps them from doing it for the other one holds for a day, and what comes sooner than that is left as it was', () => {
  let taken = 0;
  for (const { key, x, step, life } of behind()) {
    const s = of(life);
    const now = missing(s, x)!;
    const way = now.sooner[now.theirs!]!;
    const [law] = s.laws;
    const says = (['act', 'thing', 'when'] as const).filter((k) => law![k] !== '' && law![k] !== way[k]).map((k) => ({ what: way[k], as: law![k] }));
    if (says.length !== 1 || !valid(s, { do: 'count', atom: says[0]!.what, word: says[0]!.as, on: true })) continue;
    const said = tries(life, 'count', says[0]!);
    // There can be another way of doing it that is further off.
    if (missing(of(said), x)!.theirs !== undefined) continue;
    const next = of(morning(said));
    if (next.sides.open![x].step > step) continue;
    taken += 1;
    expect(next.sides.open![other(x)].step, key).toBe(step);
    expect(missing(next, x)!.theirs, key).toBeDefined();
    expect(next.amends.some((a) => a.atom === says[0]!.what && a.word === says[0]!.as)).toBe(false);
    // While nobody looks nobody takes anything back.
    const away = of(pass(said, 3 * 3600, false));
    expect(away.day).toBeGreaterThan(of(said).day);
    expect(away.amends.some((a) => a.atom === says[0]!.what && a.word === says[0]!.as)).toBe(true);
  }
  expect(taken).toBeGreaterThan(1);
});

test('nobody says what would come of a word but to whoever asks, until they say something, and after the first time only in the morning', () => {
  const life = board('asking', 'a', 'may');
  expect(isTold(of(life))).toBe(false);
  const once = tries(life, 'ask');
  expect(isTold(of(once))).toBe(true);
  // There is nothing to ask twice.
  expect(tries(once, 'ask')).toBe(once);
  const { atom, word } = (advice(of(once), 'a').fresh[0]!.moves[0] as { atom: string; word: string });
  const after = pass(tries(once, 'count', { what: atom, as: word }), 1);
  expect(isTold(of(after))).toBe(false);
  const asked = tries(after, 'ask');
  expect(isTold(of(asked))).toBe(false);
  expect(tries(asked, 'ask')).toBe(asked);
  expect(due(of(asked).sides.open!)).toBe(due(of(after).sides.open!));
  expect(isTold(of(morning(asked)))).toBe(true);
  // In a quarrel from before that everybody is told, as in the first.
  const old = structuredClone(life);
  delete of(old).sides.open!.asks;
  expect(isTold(of(old))).toBe(true);
  expect(tries(old, 'ask')).toBe(old);
});

test('after the first quarrel each further word of a morning is paid for, however many there are', () => {
  const rush = (n: number) => {
    let life = board('asking', 'a', 'may', 0, (s) => { s.laws = [{ ...s.laws[0]!, act: 'act:take', thing: 'thing:goose' }]; });
    for (const what of of(life).words.filter((a) => a.startsWith('thing:') && a !== 'thing:goose' && a !== 'thing:word').slice(0, n)) life = pass(tries(life, 'count', { what, as: 'thing:goose' }), 1);
    const q = of(morning(life)).sides.open!;
    // What there is of it, and what somebody has had for it already.
    return q.rush + (RUSH - 1) * (q.b.step + Number(!!q.help));
  };
  const [one, two, six, nine] = [1, 2, 6, 9].map(rush) as [number, number, number, number];
  expect(two - one).toBe(2);
  expect(six - one).toBe(10);
  expect(nine - one).toBe(16);
  expect(extra({})).toBe(1);
});

test('a favour that comes of too many words is found on the same evening, and is done before anything of yours', () => {
  const far = board('asking', 'a', 'may', 2, (s) => { s.sides.open!.rush = RUSH - 2; });
  const words = of(far).words.filter((a) => a.startsWith('thing:') && a !== 'thing:goose' && a !== 'thing:word').slice(0, 2);
  const [one, two] = [1, 2].map((n) => words.slice(0, n).reduce((l, what) => pass(tries(l, 'count', { what, as: of(l).laws[0]!.thing }), 1), far)) as [Life, Life];
  expect(of(one).sides.open!.help).toBeUndefined();
  expect(of(two).sides.open!.help).toMatchObject({ x: 'b' });
  expect(due(of(two).sides.open!)).toBe(1);
  // Yours would have the last of it on the same day.
  const both = structuredClone(two);
  of(both).sides.open!.a.step = STEPS - 1;
  of(both).laws = [];
  of(both).laws = missing(of(both), 'a')!.sooner.map((w, i) => ({ id: 900 + i, must: false, who: w.who, act: w.act, thing: w.thing, when: w.when, why: '', by: 'you' as const, made: 0, used: 9999 }));
  expect(between(of(both), 'a')!.why).toMatch(/done|nights/);
  expect(of(morning(both)).sides.ends).toMatchObject({ asking: { how: 'b' } });
});

test('how it has ended stays until a hand has let it be morning, or somebody has had it before them for some days', () => {
  let life = board('night', 'a', 'one', 2, (s) => { s.sides.ends = { night: { how: 'a', a: 'Ann', b: 'Ben', n: 1 } }; });
  of(life).sides.open!.help = { x: 'a', who: 'Cid', yours: true };
  life = morning(life);
  expect(of(life).sides).toMatchObject({ open: null, done: { key: 'night', how: 'a', a: 'Ann', b: 'Ben', kept: true } });
  // Nobody has looked, so it is there still.
  expect(of(pass(life, 9 * 3600, false)).sides.done).not.toBeNull();
  expect(of(morning(life)).sides.done).toBeNull();
  let days = life;
  for (let i = 0; i < 40 && of(days).sides.done; i++) days = pass(['hear', 'refuse', 'hire', 'heed'].reduce((l, key) => tries(l, key), days), 30);
  expect(of(days).sides.done).toBeNull();
  expect(of(days).day).toBeGreaterThan(of(life).day + 2);
});

/** How a quarrel goes for somebody who presses whatever stands first until nothing is left to say, or who reads: one word a morning, unless what it would leave is the other one’s, and nothing that is taken back again. */
function plays(start: Life, x: Which, reads: boolean): boolean {
  let life = start;
  const lot = (text: string) => [...text].reduce((n, c) => mix(n, c.charCodeAt(0)), 0);
  for (let day = 0; day < 40 && of(life).sides.open; day++) {
    for (let said = 0; said < 8; said++) {
      const s = of(life);
      const it = between(s, x);
      if (!it || it.why === 'done' || (it.why === 'nights' && it.sooner.length === 0)) break;
      if (it.why === 'wall') {
        const all = turnings(s);
        const [turn] = reads ? all : [...all].sort((a, b) => lot(a.to) - lot(b.to));
        if (!turn) break;
        life = pass(tries(life, 'turn', { word: turn.word, to: turn.to }), 1);
        continue;
      }
      const theirs = wishOf(s.sides.open!, other(x));
      const { fresh, wrong, out } = advice(s, x);
      const all: Step[] = [...fresh, ...wrong];
      if (all.length === 0 && out) life = pass(tries(life, 'strike', { law: `L${out.id}` }), 1);
      if (all.length === 0) break;
      const cost = (y: Step) => 100 * y.left.laws.length + (vain(it, y) ? 12 : 0) + (fits(theirs, y.left.o.way) ? 8 : 0) + y.left.sooner.length;
      if (reads && said > 0 && !fits(theirs, it.o.way) && !bent(s) && due(s.sides.open!) < 5) break;
      const step = reads ? all.reduce((a, b) => (cost(b) < cost(a) ? b : a)) : [...all].sort((a, b) => lot(sayStep(s, a)) - lot(sayStep(s, b)))[0]!;
      life = pass(step.moves.reduce((l, m) => { const { key, args } = deedOf(m, it.i); return tries(l, key, args); }, life), 1);
    }
    life = morning(life);
  }
  return Object.values(of(life).sides.ends)[0]?.how === x;
}

test('whoever reads gets their side what it wants, and whoever presses what stands first mostly does not', () => {
  const all = keys.flatMap((key, i) => (['one', 'may', 'must'] as const).map((kind, k) => ({ key, kind, x: SIDES[(i + k) % 2]! })));
  const won = (reads: boolean) => all.filter(({ key, kind, x }) => plays(board(key, x, kind, 0, undefined, true), x, reads)).length;
  const [reader, presser] = [won(true), won(false)];
  expect(reader).toBeGreaterThan(0.85 * all.length);
  expect(presser).toBeLessThan(0.6 * all.length);
});

test('a save in which something had ended before goes on with nothing to be read about it', () => {
  const whole = createGame(pastimes, twists, rooms);
  const { life } = read(readFileSync(new URL('./saves/v20-pastimes-2-6-and-8.json', import.meta.url), 'utf8'), whole.pastimes);
  const { sides } = of(life);
  expect(sides.done).toBeNull();
  expect(sides.open).toBeTruthy();
  for (const x of ['one', 'asks'] as const) expect(sides.open![x]).toBeUndefined();
});
