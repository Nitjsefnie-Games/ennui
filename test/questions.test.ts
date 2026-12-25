import { readFileSync } from 'node:fs';
import { expect, test } from 'vitest';
import { createGame } from '../src/core/game.ts';
import { read } from '../src/core/save.ts';
import type { Life } from '../src/core/types.ts';
import { questions } from '../src/pastimes/hamlet/questions.ts';
import { risks } from '../src/pastimes/hamlet/short.ts';
import { FINGER, lay, LEAST, LOWEST, PAD } from '../src/pastimes/hamlet/rows.ts';
import { signOf } from '../src/pastimes/hamlet/signs.ts';
import { age, grown, hamlet, HUNGERED, keeping, lived, mayStand, PLACES, price, putBy, tooSmall, type Hamlet, type Person } from '../src/pastimes/hamlet/rules.ts';
import { pastimes } from '../src/pastimes/index.ts';
import { wantsOf } from '../src/pastimes/wants.ts';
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

test('what it takes to keep a word is the same number wherever it is said, and it is what is taken', () => {
  const { life } = snowed();
  const s = village(life);
  Object.assign(s, { grain: 900, people: s.people.slice(0, 6), found: { candles: 1 } });
  s.people.forEach((p, i) => Object.assign(p, { trait: i === 0 ? 'gentle' : 'stubborn', till: s.day + (i === 0 ? 3 : 30) }));
  const [a] = s.people as [Person];
  s.word = { who: a.id, given: false, till: s.day + 9 };
  const [said] = /\d+(?= ennui)/.exec(asks(life).find((x) => x.key === 'promise')!.guess!)!;
  let now = does(life, 'promise');
  const word = (x: Life) => wantsOf('hamlet', village(x)).all.find((w) => w.key === 'word')!.n;
  expect([word(now), keeping(village(now))]).toEqual([Number(said), Number(said)]);
  // No habit is kept from more than they have lived so far.
  expect(putBy(village(now))).toBeLessThan(Number(said));
  now = watch(now, 6);
  const dead = village(now).dead.find((d) => d.id === a.id)!;
  expect([price(village(now), dead), word(now), keeping(village(now))]).toEqual([Number(said), Number(said), Number(said)]);
});

test('those who had waited in an old save, alive or dead, have lived no longer than anybody does', () => {
  const old = JSON.parse(text('v11-pastime-2')).life.pastimes.hamlet;
  expect(old.v).toBe(11);
  expect(Math.max(...old.s.people.map((p: Person) => old.s.day - p.born))).toBeGreaterThan(400);
  expect(Math.max(...old.s.dead.map((d: { days: number }) => d.days))).toBeGreaterThan(400);
  const { life } = read(text('v11-pastime-2'), game.pastimes);
  const s = village(life);
  expect(s.without).toMatchObject({ who: '', days: 0, hand: false, till: 0 });
  for (const p of s.people) if (p.trait !== 'goat') expect(lived(s, p)).toBeLessThanOrEqual(42);
  s.dead.forEach((d, i) => {
    expect(d.days).toBeLessThanOrEqual(42);
    expect(d.days! + (d.waited ?? 0)).toBe(old.s.dead[i].days);
  });
  // Whoever had lived as long as others is as old as before.
  expect(s.people.filter((p) => p.due === undefined).length).toBeGreaterThan(0);
  expect(village(watch(life, 30)).day).toBe(s.day + 30);
});

/** What it takes, what is lost by it or how long that lasts. */
const LOSES = /ennui|good part of|give half|None of them would sleep|in bed with it|Nothing to eat|It takes grain|would be cross|look up for a while|Nobody would|as can be spared|each time the grain/;
test('under every answer stands what could be guessed about it, all answers to a question together and before everything else', () => {
  const { life } = snowed();
  const s = village(life);
  const pairs = Object.keys(hamlet.deeds).filter((key) => { s.choice = key.split('-')[0]!; return key.includes('-') && !key.startsWith('leave-') && hamlet.deeds[key]!.can(s, {}, game.look(life, 'hamlet')); });
  // Of all but one question there are two, and why there is never enough has one for each thing that it could be.
  expect(pairs).toHaveLength(21);
  s.waits = 'candles';
  for (const odd of new Set(pairs.map((key) => key.split('-')[0]!))) {
    Object.assign(s, { choice: odd, until: s.day + 5 });
    const all = asks(life);
    const these = pairs.filter((key) => key.startsWith(`${odd}-`));
    expect(all.slice(0, these.length).map((x) => x.key).sort()).toEqual(these.sort());
    expect(new Set(all.map((x) => x.guess)).size).toBe(all.length);
    for (const { key, args, guess, cost } of all) {
      expect(guess, key).toMatch(/^[A-Z].{20,}\.$/);
      // A phone has room for that alone.
      if (LOSES.test(guess)) expect(cost, key).toMatch(LOSES);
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

test('who goes without is asked on the page itself, until somebody has said it, and again once the snow has gone', () => {
  const { life, old, young } = snowed();
  // It has not come to that before: the second time they ask about something else first.
  village(life).hunger.times = 0;
  const keys = (l: Life) => asks(l).map((x) => x.args.who ?? x.key);
  expect(keys(life)).toEqual(['@oldest', '@all', '']);
  for (const who of ['@oldest', '@all', `p${young.id}`]) {
    const said = does(life, 'without', { who });
    expect(keys(said)).toEqual([]);
    // No habit says otherwise after that.
    const ctx = Object.create(game.look(said, 'hamlet'), { habit: { value: 7 } });
    for (const other of ['@oldest', '@all', '@youngest']) expect(hamlet.deeds.without!.can(village(said), { who: other }, ctx)).toBe(false);
    expect(hamlet.deeds.without!.because!(village(said), { who: '@all' }, ctx)).toBe('you had said yourself who was to go without');
  }
  // Whoever is putting somebody somewhere needs the room, and whatever else is asked comes first.
  expect(questions(village(life), undefined, 700, 0, true)).toEqual([]);
  const odd = structuredClone(life);
  Object.assign(village(odd), { choice: 'bees', until: village(odd).day + 5 });
  expect(asks(odd).some((x) => x.key === 'without')).toBe(false);
  // It costs the goat nothing.
  const goat = structuredClone(life);
  one(goat, old.id)!.trait = 'goat';
  expect(keys(goat)).toEqual([]);
  // What was said in the snow ends with it.
  const all = does(life, 'without', { who: '@all' });
  village(all).people.forEach((p) => Object.assign(p, { at: 'hill' }));
  const last = watch(all, 5);
  expect(village(last).without.who).toBe('all');
  const spring = watch(last, 1);
  expect(village(spring).day % 24).toBe(0);
  expect(village(spring).without).toMatchObject({ who: '', days: 0, hand: false });
  expect(spring.lately.some((t) => t.kind === 'without-thaw')).toBe(true);
  // Whatever else is new by then comes first.
  Object.assign(village(spring), { waits: '', holder: 0 });
  expect(keys(spring)).toEqual(['@oldest', '@all', '']);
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
  expect(village(watch(fed, 1)).without).toMatchObject({ who: '', days: 0, hand: false, till: 0 });
  // Of a village in which nobody has said anything it is the oldest, as ever, once they have waited for it.
  expect(one(watch(life, 1), old.id)!.till).toBe(old.till);
  const unsaid = structuredClone(life);
  village(unsaid).without.till = village(unsaid).day;
  expect(one(watch(unsaid, 1), old.id)!.till).toBe(old.till - 4);
  // Whoever dies of something else is not asked for any more, and it is the oldest again.
  const gone = does(life, 'without', { who: `p${young.id}` });
  one(gone, young.id)!.till = village(gone).day + 1;
  expect(village(watch(gone, 1)).without.who).toBe('');
  // Shared among all of them it is more, and less for each.
  const shared = watch(does(life, 'without', { who: '@all' }), 1);
  for (const p of village(life).people) expect(one(shared, p.id)!.till).toBe(p.till - 1);
});

/** Whether somebody who is told to go without dies of that, before there is grain again or somebody else has to be asked. */
function diesOfIt(life: Life, p: Person): boolean {
  let now = does(life, 'without', { who: `p${p.id}` });
  for (let i = 0; i < 24 && village(now).without.who !== '' && one(now, p.id); i++) now = watch(now, 1);
  return now.lately.some((t) => t.kind === 'fasted' && t.d.who === p.name);
}

test('before anybody is chosen to go without it is said whom that would cost most: whoever is the last to know something, and whoever would not get through it', () => {
  /** A village on this day of the year, with so many in the Field and nobody anywhere else, and with somebody who has only so many days left. */
  const villageOf = (day: number, field: number, weak: number) => {
    const now = snowed();
    now.s.day += day - 18;
    now.s.people.forEach((p, i) => Object.assign(p, { at: i < field ? 'field' : 'hill', born: now.s.day - 10, till: now.s.day + 30 - i }));
    now.old.till = now.s.day + weak;
    return now;
  };
  const n = snowed().s.people.length;
  // The last days of the winter, all of it, and a summer with too few in the Field, which has no end.
  for (const [day, field, says] of [[22, n, 'would hardly get through it'], [18, n, 'would get through all of it, and'], [2, 1, 'Nobody would get through all of it']] as const) {
    const { life, s } = villageOf(day, field, 6);
    const said = risks(s, 700, 0);
    expect(said, `day ${day}`).toContain(says);
    // It is so, for each of them.
    const dead = s.people.filter((p) => diesOfIt(life, p));
    const named = s.people.filter((p) => said.includes(p.name));
    expect(named.length, said).toBeGreaterThan(0);
    for (const p of named) expect(dead, `day ${day}: ${said}`).toContain(p);
    expect(dead.length * 2 > s.people.length, said).toBe(!said.includes('hardly'));
    expect(dead.length === s.people.length, said).toBe(said.includes('Nobody'));
  }
  // Where the Field feeds them on the same day nobody has anything to get through.
  const fed = villageOf(8, n, 6);
  expect(risks(fed.s, 700, 0)).toBe('');
  expect(diesOfIt(fed.life, fed.old)).toBe(false);
  // What two of them know is lost with neither.
  const [a, b] = fed.s.people as [Person, Person];
  a.knows = 1;
  expect(risks(fed.s, 700, 0)).toBe(`Nobody else knows what ${a.name} knows.`);
  b.knows = 1;
  expect(risks(fed.s, 700, 0)).toBe('');
});

test.each([['v11-pastime-2', 0], ['v2-pastime-2', 0], ['v4-finished', 1], ['v5-pastime-2', 0], ['v8-pastime-2', 2]] as const)('whoever is said to be the first who would not get through it does not, in an old village without grain (%s, %i days on)', (name, days) => {
  const life = watch({ ...read(text(name), game.pastimes).life, ennui: 0 }, days);
  const s = village(life);
  expect(s.grain).toBeLessThan(s.people.length * 10);
  const said = risks(s, game.look(life, 'hamlet').world('light', 700), 0);
  const [, first = ''] = /and ([^.]*) least of all/.exec(said) ?? [];
  for (const p of s.people) if (first.includes(p.name)) expect(diesOfIt(life, p), said).toBe(true);
  // Where nobody is about to go hungry nobody is warned of it.
  if (name === 'v5-pastime-2') expect(said).not.toMatch(/through/);
  else expect(first).not.toBe('');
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
  // What the page of a phone with the bars of its browser leaves for the picture.
  const HEIGHT = 343;
  const SITES = [60, 58, 56, 78, 62, 56, 62, 64, 56];
  const NOTES = [[], [165, 110], [120, 78], [], [], [80, 74], [], [70], [125]];
  const village = (n: readonly number[]) => SITES.map((site, at) => ({ site, n: n[at]!, notes: NOTES[at]!, ...(at === 8 && { alone: true as const }) }));
  let seed = 7;
  const roll = (n: number) => { seed = (seed * 1103515245 + 12345) % 2147483648; return Math.floor(seed / 7) % n; };
  let rolled = 0;
  for (let i = 0; i < 1000; i++) {
    const n = SITES.map(() => 0);
    const open = 1 + (i % 9);
    for (let p = 0; p < 21; p++) { const at = roll(open); n[at] = n[at]! + 1; }
    const { cells, tall, height } = lay(village(n), WIDTH, HEIGHT, 118);
    // Nobody is lower than they should be but for the sake of a place that would be out of sight.
    if (tall < LEAST) expect(height + cells.filter((c, at) => at === 0 || c.top !== cells[at - 1]!.top).reduce((a, c) => a + c.ranks, 0) * (LEAST - tall)).toBeGreaterThan(HEIGHT);
    expect(tall).toBeGreaterThanOrEqual(LOWEST);
    rolled = Math.max(rolled, height - HEIGHT);
    cells.forEach((c, at) => {
      expect(c.each, `${n}`).toBeGreaterThanOrEqual(FINGER);
      expect(c.per * c.ranks).toBeGreaterThanOrEqual(n[at]!);
      const folk = SITES[at]! + (n[at] ? PAD + c.per * c.each : 0);
      const note = c.note < 0 ? 0 : NOTES[at]![c.note]!;
      expect(c.above ? Math.max(folk, note) : folk + note, `${n}`).toBeLessThanOrEqual(c.width + 0.01);
      expect(c.left + c.width).toBeLessThanOrEqual(WIDTH + 0.01);
      for (const x of cells.slice(at + 1)) expect(x.top >= c.top + c.height || (x.top === c.top && x.left >= c.left + c.width), `${n}`).toBe(true);
    });
  }
  // Nothing has to be rolled into sight.
  expect(rolled).toBeLessThanOrEqual(0);
  // Where all that is said of two places has room in halves they have halves, so that nothing moves when somebody comes or goes.
  const lefts = (n: readonly number[]) => lay(village(n), WIDTH, HEIGHT, 118).cells.map((x) => [x.left, x.top]);
  expect(lefts([1, 1, 0, 1, 1, 0, 1, 0, 0])).toEqual(lefts([1, 1, 0, 2, 2, 0, 2, 0, 1]));
});

test('with a sign on them somebody says what it is when they are pressed', () => {
  const { s } = snowed();
  const [a, b] = [s.people[0]!, s.people[1]!];
  Object.assign(a, { at: 'field', trait: 'why', ill: 0, sulks: false, hate: b.id });
  s.word.who = 0;
  s.holder = 0;
  expect(signOf(s, a)).toBeUndefined();
  expect(signOf(s, a, 'grown')).toBeUndefined();
  expect(signOf(s, a, 'quarrel')!.says).toBe(`Cannot stand ${b.name}.`);
  for (const [change, says] of [[{ ill: s.day + 3 }, /cough/], [{ sulks: true }, /not work/], [{ at: '', born: s.day - 90 }, /Waits/]] as const) {
    const sign = signOf(s, { ...a, ...change });
    expect(sign!.mark).not.toBe('');
    expect(sign!.says).toMatch(says);
  }
  // Whoever has got what they wanted, or is no longer the last to know something, has no sign for it any more.
  for (const p of s.people) p.knows = 0;
  const heard = (news: string, more: Partial<Person>) => signOf(s, Object.assign(a, more), news);
  expect(heard('wish', { wish: 'wood' })).toEqual({ mark: '?', says: 'Would like the Wood.' });
  expect(heard('wish', { wish: 'field' })).toBeUndefined();
  expect(heard('ending', { till: s.day + 6 })).toEqual({ mark: '…', says: 'Has 6 days left.' });
  expect(heard('last', { knows: 1 })!.says).toMatch(/nobody else knows/);
  b.knows = 1;
  expect(heard('last', {})).toBeUndefined();
  s.dead = [{ id: 9999, name: 'Oda', at: 'field', trait: 'looks', days: 20, love: 0, hate: 0 }] as Hamlet['dead'];
  Object.assign(s.asks, { who: a.id, of: 9999 });
  expect(heard('asked', {})!.says).toBe('Has asked what Oda was like.');
});
