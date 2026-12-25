import { readFileSync } from 'node:fs';
import { expect, test } from 'vitest';
import { createGame } from '../src/core/game.ts';
import { read } from '../src/core/save.ts';
import type { Args, Life, Pastime } from '../src/core/types.ts';
import { retold, statute, valid, type Statute } from '../src/pastimes/statute/rules.ts';
import { sayLaw } from '../src/pastimes/statute/law.ts';
import { bent, deals, noChalk, theirLine, turnings } from '../src/pastimes/statute/rival.ts';
import { between, goal, minds, other, wishOf, type Which } from '../src/pastimes/statute/sides.ts';
import { QUARRELS } from '../src/pastimes/statute/stories.ts';
import { fits } from '../src/pastimes/statute/street.ts';

/** In some quarrels after the first the other one has chalk as well, and what they write is got past by what its words mean. */

const game = createGame([{ ...statute, later: false } as unknown as Pastime]);
const of = (life: Life) => life.pastimes.statute!.s as Statute;
const from = read(readFileSync(new URL('./saves/v13-pastime-6.json', import.meta.url), 'utf8'), game.pastimes).life;
const tries = (life: Life, key: string, args: Args = {}): Life => game.step(life, { do: 'deed', p: 'statute', key, args });
const pass = (life: Life, seconds: number, here = true) => game.step(life, { do: 'pass', to: life.now + seconds, ...(here && { here, at: 'statute' }) });

/** One of the twelve who can wait for something, who has got something already, with somebody against them, and everything that would come first closed to whoever would do it. */
function board(key: string, x: Which, step: number, more: (s: Statute) => void = () => {}): Life {
  // Somebody looks at that page.
  const life = structuredClone(pass(from, 1));
  const s = of(life);
  const q = { key, a: { who: 'Ann', step: 0 }, b: { who: 'Ben', step: 0 }, mine: '' as const, put: false, round: 0, since: s.day, rush: 0, said: 0, at: 0, tried: [], chalk: noChalk(false) };
  q[x].step = step;
  Object.assign(s, { until: life.now + 40, how: '', petition: null, reader: '', unread: false, told: 0, hand: -99, due: 9999, customs: [], amends: [], street: [], laws: [] });
  Object.assign(s.sides, { open: q, ends: { [key === 'night' ? 'table' : 'night']: { how: 'a', a: 'Cid', b: 'Dan', n: 1 } } });
  for (const p of s.cast) { delete p.for; delete p.dares; }
  const [one, two] = s.cast.filter((p) => p.want !== 'kid' && p.want !== 'goat');
  Object.assign(one!, { for: x, want: QUARRELS[key]![x].theme, wit: 96 });
  Object.assign(two!, { for: other(x), want: QUARRELS[key]![other(x)].theme, wit: 9 });
  s.last = { n: s.day, cast: s.cast.map((p) => ({ ...p })), dark: false, shy: false, keen: false, still: false };
  more(s);
  minds(s);
  return tries(life, 'side', { who: x });
}
/** Forbids whatever would come before it, each by a line of its own. */
function closed(life: Life): Life {
  const next = structuredClone(life);
  const s = of(next);
  for (let n = 0; n < 60; n++) {
    const [way] = between(s, s.sides.open!.mine as Which)!.sooner;
    if (!way) break;
    s.laws = [...s.laws, { id: 900 + n, must: false, who: way.who, act: way.act, thing: way.thing, when: way.when, why: '', by: 'you', made: 0, used: 9999 }];
  }
  s.room = 99;
  return next;
}
const all = Object.keys(QUARRELS).flatMap((key) => (['a', 'b'] as const).flatMap((x) => [1, 2].map((step) => ({ key, x, step }))));

test('nobody but you writes anything where the other one has no chalk, and where they have some they do once yours has got something', () => {
  expect(theirLine(of(board('night', 'a', 0)))).toBeUndefined();
  const s = of(board('night', 'a', 1));
  const law = theirLine(s)!;
  expect(law).toMatchObject({ by: 'them' });
  expect(between(s, 'a')!.wall?.law).toEqual(law);
  const first = board('night', 'a', 1, (s) => { delete s.sides.open!.chalk; });
  expect(theirLine(of(first))).toBeUndefined();
  expect(of(pass(tries(first, 'morning'), 9)).sides.open?.chalk).toBeUndefined();
});

test('nobody else changes that line or strikes it out, and it takes none of your room', () => {
  const life = board('asking', 'a', 1);
  const s = of(life);
  const { id } = theirLine(s)!;
  for (const [key, args] of [['strike', { law: `L${id}` }], ['change', { at: `L${id}:act`, to: 'act:take' }], ['change', { at: `L${id}:when`, to: 'when:dusk' }]] as const) expect(tries(life, key, args), key).toBe(life);
  expect(valid(s, { do: 'strike', law: id })).toBe(false);
});

test('whoever has the last word on what a word means gets past it, whatever it is that somebody waits for', () => {
  for (const { key, x, step } of all) {
    const life = closed(board(key, x, step));
    const s = of(life);
    const say = `${key}.${x} ${step}`;
    if (!between(s, x)!.wall || between(s, x)!.why !== 'wall') { expect(between(s, x)!.why, say).toMatch(/done|nights/); continue; }
    const turns = turnings(s);
    expect(turns.length, say).toBeGreaterThan(1);
    for (const { word, to } of turns) {
      const next = of(tries(life, 'turn', { word, to }));
      expect(between(next, x)!.wall, say).toBeUndefined();
      expect(sayLaw(theirLine(next)!)).toBe(sayLaw(theirLine(s)!));
    }
  }
});

test('what has been made of it holds for a day, and is set right in the evening of it, with a finger on it', () => {
  // There is more to say than one word before it could be done.
  let life = board('memory', 'a', 1);
  expect(between(of(life), 'a')!.sooner.length).toBeGreaterThan(1);
  const [turn] = turnings(of(life));
  life = tries(life, 'turn', { word: turn!.word, to: turn!.to });
  expect(bent(of(life))).toBeDefined();
  life = pass(tries(life, 'morning'), 4);
  expect(of(life).sides.open!.a.step).toBe(1);
  const s = of(life);
  expect(bent(s)).toBeUndefined();
  expect(s.sides.open!.chalk!.held).toBe(turn!.word);
  const it = theirLine(s)![turn!.word];
  expect(tries(life, 'uncount', { what: it, as: it })).toBe(life);
  // The other word is free, and once they have had to see to that one, this one is again.
  expect(turnings(s).every((t) => t.word !== turn!.word)).toBe(true);
  expect(turnings(s).length).toBeGreaterThan(0);
});

test('in some quarrels everybody has to do something instead, and nobody does anything of their own until it is something that nobody minds', () => {
  let written = 0;
  for (const { key, x, step } of all) {
    const life = closed(board(key, x, step, (s) => { s.sides.open!.chalk = noChalk(true); s.can.must = true; }));
    const s = of(life);
    const law = theirLine(s)!;
    const say = `${key}.${x} ${step}: ${sayLaw(law)}`;
    // Where they think of nothing that would do it, it is a line like any other.
    if (!law.must) continue;
    written += 1;
    expect(between(s, x)!.wall?.law, say).toEqual(law);
    expect(retold(s).every((o) => o.made || o.end === 'stuck'), say).toBe(true);
    const [best] = turnings(s);
    const next = of(tries(life, 'turn', { word: best!.word, to: best!.to }));
    expect(between(next, x)!.wall, say).toBeUndefined();
    expect(retold(next).some((o) => o.made), say).toBe(false);
  }
  expect(written).toBeGreaterThan(all.length / 2);
});

test('a day is told by the lines that it was lived by, also where one of them has been rubbed out in the evening', () => {
  const life = board('asking', 'a', 1, (s) => { s.sides.open!.chalk = noChalk(true); });
  const s = of(life);
  const { id, act, thing } = theirLine(s)!;
  // They make up for the least that counts, and somebody was at something larger, which counts as well.
  const did = retold({ ...s, laws: s.laws.filter((l) => l.id !== id) } as Statute).find((o) => o.end === 'wrong')!.way;
  s.words = ['act:atone', 'thing:word', ...s.words];
  s.amends = [['act:atone', act], [act, act, false], ['thing:letter', thing], [did.thing, thing]].map(([atom, word, on = true]) => ({ atom: String(atom), word: String(word), on: !!on, at: s.day }));
  expect(retold(s).some((o) => o.less && o.by === id)).toBe(true);
  // Yours has the next of it on the same morning, as a favour, so their line has had its day.
  s.sides.open!.help = { x: 'a', who: 'Cid', yours: true };
  const next = pass(tries(life, 'morning'), 2);
  expect(of(next).laws.some((l) => l.id === id)).toBe(false);
  expect(of(next).sides.open!.a.step).toBe(2);
  const told = next.lately.filter((t) => t.kind === 'gave');
  expect(told.length).toBeGreaterThan(0);
  for (const { d } of told) expect(d.as).toBe(thing.slice('thing:'.length));
});

test('nobody is told that all of them were busy with a line that has only been written that evening', () => {
  const life = board('asking', 'a', 1, (s) => { s.sides.open!.chalk = noChalk(true); });
  of(life).sides.open!.help = { x: 'a', who: 'Cid', yours: true };
  const was = theirLine(of(life))!;
  const next = pass(tries(life, 'morning'), 2);
  expect(theirLine(of(next))!.id).not.toBe(was.id);
  expect(next.lately.filter((t) => t.kind === 'obeyed' || t.kind === 'made')).toEqual([]);
});

test('of what everybody has to do it to they will not hear of the same thing twice', () => {
  let life = board('asking', 'a', 1, (s) => { s.sides.open!.chalk = noChalk(true); });
  const { to } = turnings(of(life))[0]!;
  life = tries(life, 'turn', { word: 'thing', to });
  life = pass(tries(life, 'morning'), 4);
  const s = of(life);
  expect(s.sides.open!.a.step).toBe(1);
  expect(theirLine(s)?.must).toBe(true);
  expect(bent(s)).toBeUndefined();
  expect(turnings(s).map((t) => t.to)).not.toContain(to);
  expect(tries(life, 'count', { what: to, as: theirLine(s)!.thing })).toBe(life);
  expect(between(of(tries(life, 'turn', { word: 'thing', to: turnings(s)[0]!.to })), 'a')!.wall).toBeUndefined();
});

test('while nobody looks nobody has written anything', () => {
  const life = board('night', 'a', 1);
  expect(theirLine(of(life))).toBeDefined();
  const away = of(pass(life, 9 * 3600, false));
  expect(away.day).toBeGreaterThan(of(life).day);
  expect(theirLine(away)).toBeUndefined();
});

test('where there is nothing left to say it is morning before long, and where there is it is not', () => {
  const life = closed(board('night', 'a', 1, (s) => { delete s.sides.open!.chalk; }));
  const s = of(life);
  const words = s.words.filter((a) => a.startsWith('act:'));
  const done = tries(life, 'count', { what: words[0]!, as: s.laws[0]!.act === words[0] ? words[1]! : s.laws[0]!.act });
  expect(between(of(done), 'a')!.sooner).toEqual([]);
  expect(of(pass(done, 14)).day).toBe(s.day + 1);
  const other = board('asking', 'a', 1);
  expect(of(pass(tries(other, 'turn', { word: turnings(of(other))[0]!.word, to: turnings(of(other))[0]!.to }), 14)).day).toBe(of(other).day);
});

test('they wipe it out for the next thing that they wait for, once, and never for the last', () => {
  const life = board('board', 'b', 1);
  const next = of(tries(life, 'deal'));
  expect(next.sides.open).toMatchObject({ a: { step: 1 }, b: { step: 1 } });
  expect(theirLine(next)).toBeUndefined();
  // Nor do they write another one before that has been got.
  expect(theirLine(of(pass(tries(tries(life, 'deal'), 'morning'), 9)))).toBeUndefined();
  expect(deals(of(board('board', 'b', 2, (s) => { s.sides.open!.a.step = 2; })))).toBe(false);
  expect(deals(of(board('board', 'b', 2, (s) => { s.sides.open!.chalk!.let = 1; })))).toBe(false);
});

test('when it is over the board is yours again, and every word on it means itself', () => {
  let life = closed(board('night', 'b', 2, (s) => { s.sides.open!.a.step = 2; }));
  const { id } = theirLine(of(life))!;
  const [turn] = turnings(of(life));
  if (turn) life = tries(life, 'turn', { word: turn.word, to: turn.to });
  const s = of(tries({ ...life, ennui: 900 }, 'settle'));
  expect(s.sides.open).toBeNull();
  expect(s.laws.some((l) => l.id === id)).toBe(false);
  expect(s.amends.some((a) => a.atom === a.word)).toBe(false);
});

test('whoever changes sides has the one that they leave against them', () => {
  const life = board('sending', 'a', 1, (s) => { s.sides.open!.b.step = 1; });
  const was = theirLine(of(life))!;
  const s = of(tries(life, 'side', { who: 'b' }));
  const law = theirLine(s)!;
  expect(s.laws.some((l) => l.id === was.id)).toBe(false);
  const way = goal(s, 'b')!;
  expect(fits(wishOf(s.sides.open!, 'b'), way)).toBe(true);
  expect([law.act, law.thing]).toEqual([way.act, way.thing]);
});

test('whoever makes of it what somebody minds has said it for nothing, and can say something else at once or have it set right by the evening', () => {
  const life = board('asking', 'a', 1, (s) => { s.sides.open!.chalk = noChalk(true); });
  const vain = turnings(of(life)).at(-1)!;
  const wrong = tries(life, 'turn', { word: vain.word, to: vain.to });
  expect(bent(of(wrong))).toMatchObject({ as: vain.to, vain: true });
  expect(between(of(wrong), 'a')!.wall?.law.must).toBe(true);
  // There is still something to say, and it does.
  const [best] = turnings(of(wrong));
  expect(between(of(tries(wrong, 'turn', { word: best!.word, to: best!.to })), 'a')!.wall).toBeUndefined();
  const next = of(pass(tries(wrong, 'morning'), 4));
  expect(theirLine(next)).toBeDefined();
  expect(bent(next)).toBeUndefined();
  expect(next.sides.open!.chalk!.no).toEqual([vain.to]);
  expect(turnings(next).length).toBeGreaterThan(0);
});

/** Lets one morning come after the other until two people want something of each other. */
function begins(name: string, n?: number): Statute {
  let life = read(readFileSync(new URL(`./saves/${name}.json`, import.meta.url), 'utf8'), game.pastimes).life;
  for (const e of Object.values(of(life).sides.ends)) e.n = n ?? e.n;
  for (let k = 0; k < 60 && !of(life).sides.open; k++) {
    for (const [key, args] of [['hear', {}], ['refuse', {}], ['hire', {}], ['heed', {}], ['custom', { what: 'none' }], ['dare', { what: 'no' }], ['morning', {}]] as const) life = tries(life, key, args);
    life = pass(life, 9);
  }
  return of(life);
}
test('the first two who want something of each other have nothing, the next two wait for the same person, and after them it is once the one kind of line and once the other', () => {
  const first = begins('v12-pastime-6');
  expect(first.sides.ends).toEqual({});
  expect(first.sides.open).toBeTruthy();
  for (const x of ['chalk', 'one', 'asks'] as const) expect(first.sides.open![x], x).toBeUndefined();
  expect(Object.keys(begins('v22-pastime-6').sides.ends)).toHaveLength(1);
  const second = begins('v22-pastime-6', 1);
  expect(second.sides.open).toMatchObject({ one: QUARRELS[second.sides.open!.key]!.one.of, asks: { n: 0 } });
  expect(second.sides.open!.chalk).toBeUndefined();
  expect(second.cast.filter((p) => p.for)).toHaveLength(1);
  for (const [n, must] of [[2, false], [3, true]] as const) {
    const { open } = begins('v22-pastime-6', n).sides;
    expect(open).toMatchObject({ chalk: noChalk(must), asks: { n: 0 } });
    expect(open!.one).toBeUndefined();
  }
});

test('a quarrel from before anybody else had chalk goes on without it, and nothing in it changes', () => {
  const life = structuredClone(from);
  expect(of(life).sides.open!.chalk).toBeUndefined();
  let next = tries(life, 'side', { who: 'a' });
  for (let k = 0; k < 6 && of(next).sides.open; k++) {
    for (const key of ['hear', 'refuse', 'hire', 'heed']) next = tries(next, key);
    next = pass(tries(next, 'morning'), 9);
    expect(of(next).sides.open?.chalk).toBeUndefined();
  }
});
