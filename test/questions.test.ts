import { readFileSync } from 'node:fs';
import { expect, test } from 'vitest';
import { createGame } from '../src/core/game.ts';
import { read } from '../src/core/save.ts';
import type { Life } from '../src/core/types.ts';
import { questions } from '../src/pastimes/hamlet/questions.ts';
import { risks } from '../src/pastimes/hamlet/short.ts';
import { FINGER, lay } from '../src/pastimes/hamlet/rows.ts';
import { age, grown, hamlet, HUNGERED, lived, mayStand, PLACES, price, tooSmall, type Hamlet, type Person } from '../src/pastimes/hamlet/rules.ts';
import { pastimes } from '../src/pastimes/index.ts';
import { rooms } from '../src/rooms.ts';
import { twists } from '../src/twists/index.ts';

/** What the village asks of whoever is there: what an answer would do, what it takes, who can do it, and that all of it can be pressed. */

const game = createGame(pastimes, twists, rooms);
const text = (name: string) => readFileSync(new URL(`./saves/${name}.json`, import.meta.url), 'utf8');
const village = (life: Life) => life.pastimes.hamlet!.s as Hamlet;
const watch = (life: Life, days: number) => { for (let i = 0; i < days; i++) life = game.step(life, { do: 'pass', to: life.now + 20, here: true, at: 'hamlet' }); return life; };
const does = (life: Life, key: string, args = {}) => game.step(life, { do: 'deed', p: 'hamlet', key, args });
const one = (life: Life, id: number) => village(life).people.find((p) => p.id === id);
const asks = (life: Life, at?: string) => questions(village(life), at, 700, 0);

/** A village without habits, on the first day of a winter, with nobody in it who is like anybody in particular. */
function snowed(): { life: Life; s: Hamlet; old: Person; young: Person } {
  const life: Life = { ...structuredClone(read(text('v10-pastime-2'), game.pastimes).life), habits: [], ennui: 100 };
  const s = village(life);
  s.day += 18 - (s.day % 24);
  s.people.forEach((p, i) => Object.assign(p, { born: s.day - 20 + i, till: s.day + 30, trait: 'counts', wish: 'field', at: 'field', love: 0, hate: 0, hurt: 0, ill: 0, sulks: false, knows: 0, parents: [], held: 0, kept: false, ...(p.name === 'The goat' && { name: 'Osk' }) }));
  Object.assign(s, { soul: 'nobody', grain: 0, fuel: 900, cough: 9999, waits: '', choice: '', holder: 0, holy: '', years: 0, word: { who: 0, given: false, till: s.day + 99 } });
  return { life, s, old: s.people[0]!, young: s.people.at(-1)! };
}

test('whoever has waited for somebody to be back has lived as long as anybody else, and it takes no more to tell about them', () => {
  const { life } = snowed();
  const s = village(life);
  Object.assign(s, { grain: 900, people: s.people.slice(0, 6), found: { candles: 1 } });
  const [a] = s.people as [Person];
  Object.assign(a, { knows: 1, trait: 'gentle', till: s.day + 10 });
  const span = a.till - a.born;
  for (const p of s.people.slice(1)) p.trait = 'stubborn';
  let now = game.step(life, { do: 'pass', to: life.now + 9 * 3600 });
  const waited = one(now, a.id)!;
  expect(age(village(now), waited)).toBeGreaterThan(span + 100);
  expect(lived(village(now), waited)).toBe(span);
  Object.assign(village(now), { word: { who: a.id, given: false, till: village(now).day + 9 } });
  expect(hamlet.deeds.promise!.costs!(village(now), {}, game.look(now, 'hamlet'))).toBe(`about ${span} ennui, later`);
  Object.assign(village(now), { word: { who: a.id, given: true, till: 0 }, waits: '', holder: 0 });
  one(now, a.id)!.till = village(now).day + 1;
  // The day on which they were come back to is a long one.
  now = watch(now, 7);
  const dead = village(now).dead.find((d) => d.id === a.id)!;
  expect(dead.days).toBe(span);
  expect(dead.waited).toBeGreaterThan(100);
  expect(price(village(now), dead)).toBe(span);
});

test('those who had waited in an old save, alive or dead, have lived no longer than anybody does', () => {
  const old = JSON.parse(text('v11-pastime-2')).life.pastimes.hamlet;
  expect(old.v).toBe(11);
  expect(Math.max(...old.s.people.map((p: Person) => old.s.day - p.born))).toBeGreaterThan(400);
  expect(Math.max(...old.s.dead.map((d: { days: number }) => d.days))).toBeGreaterThan(400);
  const { life } = read(text('v11-pastime-2'), game.pastimes);
  const s = village(life);
  expect(s.without).toEqual({ who: '', days: 0, hand: false });
  for (const p of s.people) if (p.trait !== 'goat') expect(lived(s, p)).toBeLessThanOrEqual(42);
  s.dead.forEach((d, i) => {
    expect(d.days).toBeLessThanOrEqual(42);
    expect(d.days! + (d.waited ?? 0)).toBe(old.s.dead[i].days);
  });
  // Whoever had lived as long as others is as old as before.
  expect(s.people.filter((p) => p.due === undefined).length).toBeGreaterThan(0);
  expect(village(watch(life, 30)).day).toBe(s.day + 30);
});

test('under every answer stands what could be guessed about it, both answers to a question together and before everything else', () => {
  const { life } = snowed();
  const s = village(life);
  const pairs = Object.keys(hamlet.deeds).filter((key) => { s.choice = key.split('-')[0]!; return key.includes('-') && !key.startsWith('leave-') && hamlet.deeds[key]!.can(s, {}, game.look(life, 'hamlet')); });
  expect(pairs).toHaveLength(16);
  s.waits = 'candles';
  for (const odd of new Set(pairs.map((key) => key.split('-')[0]!))) {
    Object.assign(s, { choice: odd, until: s.day + 5 });
    const all = asks(life);
    expect(all.slice(0, 2).map((x) => x.key).sort()).toEqual(pairs.filter((key) => key.startsWith(`${odd}-`)).sort());
    expect(all[0]!.guess).not.toBe(all[1]!.guess);
    for (const { key, args, guess } of all) {
      expect(guess, key).toMatch(/^[A-Z].{20,}\.$/);
      expect(game.step(life, { do: 'deed', p: 'hamlet', key, args }), key).not.toBe(life);
    }
  }
  // What the river takes along is guessed at only where there is any.
  Object.assign(s, { choice: 'flood', grain: 0 });
  expect(asks(life)[0]!.guess).toMatch(/no grain/);
  Object.assign(s, { choice: '', waits: '', thing: true, open: [...new Set([...s.open, 'edge' as const])], grain: 500, fuel: 500, gave: 'wood' });
  expect(asks(life)).toEqual([]);
  const left = asks(life, 'edge');
  expect(left.map((x) => x.key)).toEqual(['leave-grain', 'leave-wood']);
  expect(left[1]!.guess).toMatch(/nobody wants the same twice/);
});

test('without grain there is always something that can be done about it, whoever is where, and each of it does something', () => {
  for (const day of [2, 9, 14, 19, 22]) for (const at of ['field', 'wood', 'hill', ''] as const) for (const goat of [false, true]) {
    const { life, s } = snowed();
    s.day += day - 18;
    for (const p of s.people) Object.assign(p, { at, born: p.born + day - 18 });
    if (goat) Object.assign(s.people[0]!, { trait: 'goat' });
    const open = asks(life, 'field').filter((x) => !x.on && x.key !== '');
    expect(open.length, `day ${day}, all at “${at}”`).toBeGreaterThan(0);
    for (const { key, args, say } of open) {
      const then = village(does(life, key, args));
      expect(then, say).not.toEqual(s);
    }
  }
  // With grain for some days nobody is asked.
  const { life, s } = snowed();
  s.grain = 900;
  expect(asks(life, 'field')).toEqual([]);
  expect(does(life, 'without', { who: '@all' })).toBe(life);
});

test('whoever is told to go without does so in the place of the oldest, is hungry ever after, and is let off when there is grain again', () => {
  const { life, old, young } = snowed();
  const told = watch(does(life, 'without', { who: `p${young.id}` }), 1);
  expect(one(told, old.id)!.till).toBe(old.till);
  expect(one(told, young.id)!.till).toBe(young.till - 4);
  const later = watch(told, HUNGERED - 1);
  expect(one(later, young.id)).toMatchObject({ trait: 'hungry', wish: 'field' });
  expect(later.lately.some((t) => t.kind === 'fasting')).toBe(true);
  const fed = structuredClone(later);
  village(fed).grain = 900;
  expect(village(watch(fed, 1)).without).toEqual({ who: '', days: 0, hand: false });
  // Of a village in which nobody has said anything it is the oldest, as ever.
  expect(one(watch(life, 1), old.id)!.till).toBe(old.till - 4);
  // Whoever dies of something else is not asked for any more, and it is the oldest again.
  const gone = does(life, 'without', { who: `p${young.id}` });
  one(gone, young.id)!.till = village(gone).day + 1;
  expect(village(watch(gone, 1)).without.who).toBe('');
  // Shared among all of them it is more, and less for each.
  const shared = watch(does(life, 'without', { who: '@all' }), 1);
  for (const p of village(life).people) expect(one(shared, p.id)!.till).toBe(p.till - 1);
});

test('before anybody is chosen to go without it is said whom that would cost most: whoever is the last to know something, and whoever would not get through it', () => {
  const { life, s, old, young } = snowed();
  const [, other] = s.people as [Person, Person];
  expect(risks(s, 700, 0)).toBe('');
  young.knows = 1;
  old.till = s.day + 4;
  expect(risks(s, 700, 0)).toBe(`Nobody else knows what ${young.name} knows. ${old.name} would hardly get through it.`);
  // What two of them know is lost with neither.
  other.knows = 1;
  expect(risks(s, 700, 0)).toBe(`${old.name} would hardly get through it.`);
  // The shorter of the two lists is the one that is read out.
  const weak = structuredClone(s);
  for (const p of weak.people) if (p.id !== young.id) p.till = s.day + 4;
  expect(risks(weak, 700, 0)).toBe(`Only ${young.name} would be likely to get through it.`);
  weak.people.at(-1)!.till = s.day + 4;
  expect(risks(weak, 700, 0)).toBe('Nobody is likely to get through it.');
  // It is so: whoever is named dies of it, and whoever is not lives.
  for (const [p, lives] of [[old, false], [young, true]] as const) {
    const then = watch(does(life, 'without', { who: `p${p.id}` }), HUNGERED);
    expect(!!one(then, p.id), p.name).toBe(lives);
  }
});

test('whoever dies of what was said about going without is told of before what was lost with them, also when it takes a day longer', () => {
  for (const habit of [false, true]) for (const days of [1, 4, 5, 6]) {
    const { life, s, young } = snowed();
    Object.assign(young, { knows: 1, till: s.day + days });
    const said = does(life, 'without', { who: `p${young.id}` });
    village(said).without.hand = !habit;
    const then = watch(said, 3);
    expect(one(then, young.id), `${days} days`).toBeUndefined();
    const told = then.lately.filter((t) => t.p === 'hamlet' && t.d.who === young.name && /^(fasted|died|yours|starved|lost)/.test(t.kind));
    // With a day left they had come to the end of it before anybody went hungry.
    expect(told.map((t) => t.kind.replace(/^lost.*/, 'lost')), `${days} days`).toEqual([days === 1 ? 'died' : habit ? 'fasted-habit' : 'fasted', 'lost']);
    if (days > 1) expect(told[0]!.w).toBeGreaterThan(told[1]!.w);
  }
});

test('a habit can say who goes without, and says why it could not', () => {
  const { life, s, young } = snowed();
  const ctx = (subject = '') => Object.create(game.look(life, 'hamlet'), { habit: { value: 1 }, subject: { value: subject } });
  const { can, because } = hamlet.deeds.without!;
  young.trait = 'thrifty';
  expect(can(s, { who: '@is-thrifty' }, ctx())).toBe(true);
  expect(can(s, { who: '@is-sings' }, ctx())).toBe(false);
  expect(because!(s, { who: '@is-sings' }, ctx())).toBe('there was nobody who sang');
  s.without.who = `p${young.id}`;
  expect(because!(s, { who: '@is-thrifty' }, ctx())).toBe(`${young.name} went without already`);
  s.grain = 900;
  expect(because!(s, { who: '@all' }, ctx())).toBe('there was grain for everybody');
});

test('what is told of whoever goes without is so, whoever has said it, and what is guessed about more wood is so in every season', () => {
  const heard = new Set<string>();
  for (const habit of [false, true]) for (const goat of [false, true]) for (const temper of ['why', 'sings', 'gentle'] as const) for (let i = 0; i < 9; i++) {
    const { life, s, old, young } = snowed();
    young.trait = temper;
    if (goat) old.trait = 'goat';
    s.told.without = [i, -99];
    const ctx = Object.create(game.look(life, 'hamlet'), { habit: { value: habit ? 1 : 0 }, tell: { value: (kind: string, _: number, d: object, __: unknown, how?: { way: number }) => heard.add(`${habit ? 'habit' : 'hand'} ${goat ? 'goat' : 'old'} ${(hamlet.tales[kind]!.say[how?.way ?? 0]!)(d as never)}`) } });
    s.company = i * 5000;
    hamlet.deeds.without!.act(s, { who: `p${young.id}` }, ctx);
    hamlet.deeds.without!.act(s, { who: `p${young.id}` }, ctx);
  }
  expect(heard.size).toBeGreaterThan(8);
  for (const x of heard) {
    if (x.startsWith('habit')) expect(x).not.toMatch(/You have told|it is you who say/);
    if (/^\w+ goat /.test(x)) expect(x).not.toMatch(/is the oldest/);
  }
  const { life, s } = snowed();
  for (const p of s.people) p.at = '';
  Object.assign(s, { fuel: 0, grain: 900 });
  expect(asks(life, 'wood')[0]!.guess).toMatch(/burnt today/);
  s.day -= 5;
  expect(asks(life, 'wood')[0]!.guess).not.toMatch(/burnt today/);
});

test('who is too small to be put anywhere is known before anybody has tried', () => {
  const { s, young } = snowed();
  for (const open of [['field', 'wood'], [...PLACES]] as const) for (let days = 0; days < 8; days++) {
    Object.assign(s, { open: [...open] });
    Object.assign(young, { born: s.day - days, at: '' });
    expect(tooSmall(s, young), `${days} days old`).toBe(!PLACES.some((at) => mayStand(s, young, at)));
  }
  expect(grown(s, young)).toBe(true);
});

test('on a phone everybody has room for a finger, wherever they stand, and no place is over another', () => {
  const WIDTH = 374;
  let seed = 7;
  const roll = (n: number) => { seed = (seed * 1103515245 + 12345) % 2147483648; return seed % n; };
  for (let i = 0; i < 400; i++) {
    const n = Array.from({ length: 9 }, () => 0);
    for (let p = 0; p < 20; p++) { const at = i % 4 === 0 ? roll(2) * 3 : roll(9); n[at] = n[at]! + 1; }
    const { cells, rows } = lay(n.map((k, at) => ({ need: 66 + k * FINGER, whole: at === 8 })), WIDTH);
    expect(rows).toBeLessThanOrEqual(8);
    cells.forEach((c, at) => {
      const room = ((c.to - c.from) * WIDTH) / 100 - 62 - 4;
      expect(room / Math.max(1, c.tall ? Math.ceil(n[at]! / 2) : n[at]!), `${n[at]} of them`).toBeGreaterThanOrEqual(FINGER - 1);
      const next = cells[at + 1];
      if (next) expect(next.row > c.row ? next.row >= c.row + (c.tall ? 2 : 1) : next.from >= c.to, `${at} and the next`).toBe(true);
    });
  }
  // With few of them everywhere both have half, so that nothing moves when somebody comes or goes.
  expect(lay([{ need: 66 }, { need: 138 }], WIDTH)).toEqual(lay([{ need: 114 }, { need: 66 }], WIDTH));
});
