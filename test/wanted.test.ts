import { readFileSync } from 'node:fs';
import { expect, test } from 'vitest';
import { createGame } from '../src/core/game.ts';
import { isSpoiling } from '../src/core/habits.ts';
import { read } from '../src/core/save.ts';
import type { Life, Tale } from '../src/core/types.ts';
// Their parts need the rules that they belong to, which begin here.
import { pastimes } from '../src/pastimes/index.ts';
import type { Cipher } from '../src/pastimes/cipher/rules.ts';
import { flame } from '../src/pastimes/ember/kinds.ts';
import type { Ember } from '../src/pastimes/ember/rules.ts';
import { hung } from '../src/pastimes/hamlet/hung.ts';
import { candidates, dayOvernight, naming, onShow, strung } from '../src/pastimes/hamlet/named.ts';
import { tellable, YEAR, type Hamlet } from '../src/pastimes/hamlet/rules.ts';
import { wantsOf } from '../src/pastimes/wants.ts';
import { rooms } from '../src/rooms.ts';
import { catOf } from '../src/twists/cat.ts';
import { twists } from '../src/twists/index.ts';
import { sayLeft } from '../src/ui/ennui.ts';
import { sayChosen } from '../src/ui/forlife.ts';
import { LARGE } from '../src/ui/large.ts';

/** What there is to want for whoever has a great deal of ennui: seen for some time before it can be had, had once, and there from then on, also in the next life. */

const game = createGame(pastimes, twists, rooms);
/** A finished second life from before there was any of this. */
const old = (): Life => { const life = structuredClone(read(readFileSync(new URL('./saves/v20-pastimes-2-6-and-8.json', import.meta.url), 'utf8'), game.pastimes).life); life.shut = true; life.ennui = 0; return life; };
const ember = (l: Life) => l.pastimes.ember!.s as Ember;
const hamlet = (l: Life) => l.pastimes.hamlet!.s as Hamlet;
const cipher = (l: Life) => l.pastimes.cipher!.s as Cipher;
const does = (life: Life, p: string, key: string, args: Record<string, string> = {}): Life => game.step(life, { do: 'deed', p, key, args });
const told: Tale[] = [];
const watch = (life: Life, seconds: number, at: string): Life => {
  for (let i = 0; i < seconds; i += 5) life = game.step(life, { do: 'pass', to: life.now + 5, here: true, at }, { call() {}, tale: (t) => void told.push(t) });
  return life;
};
const want = (life: Life, p: string, key: string) => wantsOf(p, life.pastimes[p]!.s).all.find((x) => x.key === key);

test('a save from before any of this is read, and has none of it yet', () => {
  const life = old();
  expect(ember(life).post).toMatchObject({ open: -1, read: false });
  expect(hamlet(life)).toMatchObject({ bench: { made: 0, at: '' }, calendar: { open: -1, days: [] } });
  expect(cipher(life).latch).toMatchObject({ open: -1, out: false });
  expect(catOf(watch(life, 30, 'ember'))).toBeUndefined();
});

test('a letter cannot be opened while its ink is wet, and after that somebody writes and brings what they were asked for, also in the next life', () => {
  let life = old();
  Object.assign(ember(life), { kind: 'same' });
  ember(life).end = { ...ember(life).end, sat: 9000 };
  ember(life).box = { ...ember(life).box, open: 1 };
  ember(life).post.open = ember(life).said.company;
  life.ennui = 95;
  expect(want(life, 'ember', 'letter')).toMatchObject({ n: 90, due: expect.any(String) });
  expect(does(life, 'ember', 'open', { what: 'letter' })).toBe(life);
  // It can be put by for, and then no habit has it.
  life = does(life, 'ember', 'keep', { what: 'letter' });
  expect(game.look(life, 'hamlet').world('kept', 0)).toBeGreaterThanOrEqual(90);
  life = watch(life, 620, 'ember');
  life.ennui = 95;
  expect(want(life, 'ember', 'letter')).not.toHaveProperty('due');
  life = does(life, 'ember', 'open', { what: 'letter' });
  expect([life.ennui, ember(life).post.read]).toEqual([5, true]);
  expect(want(life, 'ember', 'letter')).toBeUndefined();
  life = does(life, 'ember', 'write', { what: 'mirror' });
  expect(does(life, 'ember', 'write', { what: 'salt' })).toBe(life);
  // With nobody there it waits, and is there for whoever comes back.
  const back = watch(game.step(game.step(life, { do: 'leave' }), { do: 'pass', to: life.now + 9000 }), 20, 'ember');
  expect(ember(back).post).toMatchObject({ has: 'mirror', asked: '', n: 1 });
  const [lit, plain] = [{ ...ember(back), lit: true }, { ...ember(back), lit: true, post: { ...ember(back).post, has: '' as const } }];
  expect(flame(lit)).toBeGreaterThan(flame(plain));
  const next = game.step(back, { do: 'end', keep: [] });
  expect(ember(next).post).toMatchObject({ open: -1, read: true, n: 1 });
  ember(next).met.people = true;
  ember(next).said.company = 600;
  expect(ember(watch(next, 20, 'ember')).post).toMatchObject({ n: 2, asked: '' });
});

test('a day of the year is given to one of the dead by what they were like, and is kept in the next life by people who do not know why', () => {
  let life = old();
  const s = hamlet(life);
  s.dead = [{ id: 9001, name: 'Isolde', at: 'field', trait: 'gentle', days: 30, day: 40 }, { id: 9002, name: 'Nell', at: 'wood', trait: 'tells', days: 10, day: 41 }];
  s.calendar.open = s.company;
  life.ennui = 200;
  expect(want(life, 'hamlet', 'day')).toMatchObject({ n: naming(s.dead[1]!), most: naming(s.dead[0]!), due: expect.any(String) });
  expect(does(life, 'hamlet', 'name', { who: 'p9001' })).toBe(life);
  s.company += 600;
  life = does(life, 'hamlet', 'name', { who: 'p9001' });
  expect(life.ennui).toBe(200 - naming(s.dead[0]!));
  expect(hamlet(life).calendar.days).toMatchObject([{ who: 'Isolde', trait: 'gentle', on: 40 % YEAR }]);
  // There is one, and not another.
  expect(does(life, 'hamlet', 'name', { who: 'p9002' })).toBe(life);
  expect(want(life, 'hamlet', 'day')).toBeUndefined();
  // On that day whoever has a grudge has none.
  hamlet(life).day += (39 - hamlet(life).day % YEAR + YEAR) % YEAR;
  const [a, b] = hamlet(life).people.filter((p) => p.trait !== 'goat');
  Object.assign(a!, { hate: b!.id, till: hamlet(life).day + 20 });
  Object.assign(b!, { hate: a!.id, till: hamlet(life).day + 20 });
  told.length = 0;
  const now = watch(life, 45, 'hamlet');
  expect(told.some((t) => t.kind === 'day-seen' && t.d.who === 'Isolde' && t.w >= LARGE)).toBe(true);
  expect(hamlet(now).people.some((p) => p.hate !== 0 && p.id === a!.id)).toBe(false);
  const next = game.step(now, { do: 'end', keep: [] });
  const along = next.kept.find((k) => k.p === 'hamlet')!;
  const village = { calendar: { days: [] } } as unknown as Hamlet;
  game.pastimes.get('hamlet')!.memories!.take(village, along as never, game.look(next, 'ember'));
  expect(village.calendar.days).toEqual([{ who: 'Isolde', trait: 'gentle', on: 40 % YEAR, old: true, n: 0 }]);
});

test('a day that has only ever been kept without the player is done once more when they come, in a save from before that as well', () => {
  let life = old();
  // All that such a save has of it.
  hamlet(life).calendar.days = [{ who: 'Isolde', trait: 'hungry', on: (hamlet(life).day + 12) % YEAR, n: 0 }];
  const left = structuredClone(life);
  life = game.step(game.step(life, { do: 'leave' }), { do: 'pass', to: life.now + 3 * 3600 });
  const [day] = hamlet(life).calendar.days;
  expect(day!.n).toBeGreaterThan(1);
  expect(day!.seen).toBeUndefined();
  expect(dayOvernight(hamlet(left), hamlet(life))).toMatch(/Isolde’s day .* times without you/);
  life = game.step(life, { do: 'return' });
  told.length = 0;
  // On another page they are only told that it waits, for as long as that is so.
  life = watch(life, 30, 'ember');
  const waits = (l: Life) => game.pastimes.get('hamlet')!.waits!(l.pastimes.hamlet!.s, game.look(l, 'hamlet')).filter((x) => x.key.startsWith('day '));
  expect([told.some((t) => t.kind === 'day-seen'), waits(life).length]).toEqual([false, 1]);
  life = watch(life, 130, 'hamlet');
  expect(told.filter((t) => t.kind === 'day-seen').map((t) => [t.d.who, t.w >= LARGE])).toEqual([['Isolde', true]]);
  expect([waits(life).length, dayOvernight(hamlet(left), hamlet(life))]).toEqual([0, undefined]);
  // It is told once, and every year after that it is somebody else who is them, and another number of things hangs there.
  told.length = 0;
  const [by, hangs]: [unknown[], number[]] = [[], []];
  for (let i = 0; i < 3 * YEAR; i++) {
    life = watch(life, 20, 'hamlet');
    const now = onShow(hamlet(life));
    if (now && now.by !== by.at(-1)) {
      by.push(now.by);
      hangs.push(strung(hamlet(life), now));
    }
  }
  expect(told.some((t) => t.kind === 'day-seen')).toBe(false);
  // None of them goes by in silence, whether or not there is anything to eat.
  expect(told.filter((t) => t.kind.startsWith('day-') && t.w >= 8 && !t.quiet).length).toBe(3);
  expect(hangs).toEqual([2, 3, 4]);
  // What hangs there is another thing for each temper, and there is more of it in the next year.
  const all = (['thrifty', 'counts', 'afraid', 'hungry', 'gentle', 'sings', 'why', 'tells', 'restless', 'stubborn'] as const).flatMap((x) => [1, 2, 3].map((n) => hung(x, n)));
  expect(new Set(all).size).toBe(all.length);
});

test('nobody leaves the list of whom a day can be named for before it has a name, and whoever dies joins it who is like nobody on it', () => {
  const life = old();
  const s = hamlet(life);
  const dead = (id: number, name: string, trait: 'hungry' | 'tells' | 'sings') => ({ id, name, at: 'field' as const, trait, days: 30, day: s.day - 20 + id - 9000 });
  s.dead = [dead(9001, 'Wick', 'hungry'), dead(9002, 'Nell', 'tells')];
  // It was open before there was a list.
  s.calendar.open = s.company;
  let now = watch(life, 25, 'hamlet');
  hamlet(now).dead = [dead(9003, 'Vesna', 'hungry'), dead(9004, 'Bram', 'sings')];
  now = watch(now, 25, 'hamlet');
  expect(tellable(hamlet(now)).map((d) => d.name)).not.toContain('Wick');
  expect(candidates(hamlet(now)).map((d) => d.name).slice(0, 3)).toEqual(['Wick', 'Nell', 'Bram']);
  Object.assign(hamlet(now), { company: hamlet(now).company + 600 });
  now.ennui = 200;
  now = does(now, 'hamlet', 'name', { who: 'p9001' });
  expect(hamlet(now).calendar.days).toMatchObject([{ who: 'Wick' }]);
  expect(hamlet(now).calendar).not.toHaveProperty('of');
});

test('whoever somebody has asked about has a stone for a year, however many die and are asked about meanwhile', () => {
  // No habit tells anybody about them.
  let life: Life = { ...old(), habits: [] };
  let was = new Map<number, number>();
  let asked = 0;
  for (let i = 0; i < 2 * YEAR; i++) {
    // Somebody dies every third day.
    const p = hamlet(life).people.find((x) => x.trait !== 'goat' && x.name !== hamlet(life).soul && x.at !== 'edge');
    if (p && i % 3 === 0) p.till = hamlet(life).day;
    life = watch(life, 20, 'hamlet');
    const { dead, day } = hamlet(life);
    for (const [id, at] of was) if (day - at < YEAR) expect(dead.map((d) => d.id), `${id}, asked about on ${at}, on ${day}`).toContain(id);
    was = new Map(dead.flatMap((d) => (d.asked === undefined ? [] : [[d.id, d.asked] as const])));
    asked = Math.max(asked, was.size);
    expect(dead.length).toBeLessThanOrEqual(9);
  }
  expect(asked).toBeGreaterThan(2);
});

test('what would be left is said of the choice that is made', () => {
  expect(sayChosen([93, 75, 105], 101)).toBe('It takes 75 to 105 ennui, and you have 101.');
  expect([0, 1, 2].map((i) => sayChosen([93, 75, 105], 101, [93, 75, 105][i]))).toEqual([sayLeft(93, 101), sayLeft(75, 101), 'It takes 105 ennui, and you have 101.']);
  expect(sayChosen([14, 14], 20)).toBe(sayLeft(14, 20));
});

test('each is spoken of by itself, once nothing else that takes a great deal is open, and only then', () => {
  let life = old();
  // Whatever else there could be to want is settled.
  const settle = (l: Life) => {
    hamlet(l).word = { who: 0, given: false, till: 99_999 };
    Object.assign(hamlet(l).bucket, { open: 1, whose: 'nobody', since: 0, sides: [{ name: 'Oda', trait: 'why' }, { name: 'Osk', trait: 'sings' }] });
    hamlet(l).dead = [1, 2, 3].map((i) => ({ id: 9000 + i, name: ['Nell', 'Isolde', 'Zeb'][i - 1]!, at: 'field', trait: 'why', days: 30, day: 40 + i }));
    Object.assign(ember(l), { kind: 'same' });
    Object.assign(ember(l).end, { sat: 9000 });
    Object.assign(ember(l).box, { open: 1, burnt: [], words: 0 });
    return l;
  };
  const far = (l: Life) => [ember(l).post.open >= 0, hamlet(l).calendar.open >= 0, cipher(l).latch.open >= 0].filter(Boolean).length;
  settle(life);
  life = watch(life, 100, 'cipher');
  expect(far(life)).toBe(0);
  const when: number[] = [];
  for (let i = 0; i < 40 && far(life) < 3; i++) {
    const was = far(life);
    life = watch(settle(life), 100, 'cipher');
    if (far(life) > was) when.push(i);
    expect(far(life) - was).toBeLessThanOrEqual(1);
  }
  expect(when).toHaveLength(3);
  // While one of them is new the others wait.
  expect(when[1]! - when[0]!).toBeGreaterThanOrEqual(6);
  // The bench is made in the first weeks of a village.
  const young = game.begin(3, ['hamlet']);
  Object.assign(hamlet(young), { story: 39 });
  hamlet(young).people[0]!.at = 'field';
  for (let i = 0, l = young; i < 40 && hamlet(l).bench.made === 0; i++) { l = watch(l, 20, 'hamlet'); for (const p of hamlet(l).people) if (p.at === '') p.at = 'field'; if (hamlet(l).bench.made > 0) life = l; }
  expect(hamlet(life).bench).toMatchObject({ made: expect.any(Number), at: '' });
  expect(hamlet(life).bench.made).toBeGreaterThan(0);
});

test('a letter that nobody has read is not opened over again, and what was brought does what was said of it', () => {
  // A candle by itself, that nobody sends anything.
  const lit = (has: 'felt' | 'salt' | ''): Life => { const l = game.begin(5, ['ember']); l.pastimes.ember!.folded = true; Object.assign(ember(l), { kind: 'same', two: null, lit: true, wax: 1000, wick: 200, cold: 0, warming: false }); ember(l).post = { ...ember(l).post, open: 1, read: true, has }; return l; };
  // The old one is not burnt any more, whatever is in the box beside it.
  const open = lit('');
  Object.assign(ember(open).box, { open: 1, at: 0, burnt: [] });
  Object.assign(ember(open).said, { company: 9000 });
  open.ennui = 99;
  expect(does(open, 'ember', 'burn', { what: 'letter' })).toBe(open);
  expect(does(open, 'ember', 'burn', { what: 'map' })).not.toBe(open);
  // Salt: half as much tallow for as long as it burns.
  const eaten = (l: Life): number => { let sum = 0; for (let i = 0; i < 60; i++) { Object.assign(ember(l), { lit: true, wick: 200, wax: 800, coming: 0, lull: 9, steady: i }); Object.assign(ember(l).guests, { who: '', next: 99 }); l = game.step(l, { do: 'pass', to: l.now + 2, here: true, at: 'ember' }); sum += 800 - ember(l).wax; } return sum; };
  expect(eaten(lit('salt')) * 2).toBe(eaten(lit('')));
  // Felt: no gale comes in, and without it some do.
  const forces = (l: Life): Set<number> => { const all = new Set<number>(); for (let i = 0; i < 900; i++) { l = game.step(l, { do: 'pass', to: l.now + 2, here: true, at: 'ember' }); all.add(ember(l).force); Object.assign(ember(l), { lit: true, wax: 800, wick: 200 }); ember(l).guests.ajar = false; } return all; };
  expect([Math.max(...forces(lit(''))), Math.max(...forces(lit('felt')))]).toEqual([3, 2]);
});

test('nobody falls out beside the bench, and it stands where somebody has said', () => {
  let life = old();
  const s = hamlet(life);
  s.bench = { made: s.day, at: '' };
  life.ennui = 14;
  expect(does(life, 'hamlet', 'bench', { to: 'edge' })).toBe(life);
  life = does(life, 'hamlet', 'bench', { to: 'field' });
  expect([life.ennui, hamlet(life).bench.at]).toEqual([0, 'field']);
  expect(does({ ...life, ennui: 14 }, 'hamlet', 'bench', { to: 'wood' }).ennui).toBe(14);
  told.length = 0;
  for (const h of life.habits) h.on = false;
  // They all stand there, and each of them cannot stand another.
  for (const l = hamlet(life); l.people.some((p) => p.at !== 'field');) for (const p of l.people) p.at = 'field';
  watch(life, 1200, 'hamlet');
  expect(told.filter((t) => t.kind === 'fight' && t.d.at === 'the Field')).toEqual([]);
});

test('a habit does nothing under the cat while somebody is there, all of its work in a night, and the cat is there in the next life', () => {
  let life = old();
  cipher(life).latch.open = life.now;
  life.ennui = 100;
  expect(want(life, 'cipher', 'cat')).toMatchObject({ n: 100, due: expect.any(String) });
  expect(does(life, 'cipher', 'hold', { what: 'door' })).toBe(life);
  life.shut = true;
  life = watch(life, 620, 'cipher');
  expect(want(life, 'cipher', 'cat')).not.toHaveProperty('due');
  life.ennui = 100;
  life = watch(does(life, 'cipher', 'hold', { what: 'door' }), 90, 'hamlet');
  expect(life.ennui).toBe(0);
  expect(catOf(life)).toMatchObject({ life: 1 });
  life = game.step({ ...life, ennui: 50, wonder: 9999, habits: [] }, { do: 'write', habit: { name: 'x', when: { p: 'ember', key: 'dark' }, ifs: [], dos: [{ p: 'ember', key: 'light', args: {} }] } });
  const it = life.habits.at(-1)!;
  const lain = does(life, 'cat', 'lay', { whom: `h${it.id}` });
  const done = (l: Life) => l.habits.find((h) => h.id === it.id)!.done;
  expect(done(watch(lain, 300, 'ember'))).toBe(0);
  expect(done(watch(life, 300, 'ember'))).toBeGreaterThan(0);
  expect(done(watch(does(lain, 'cat', 'lift'), 300, 'ember'))).toBeGreaterThan(0);
  // It is out as soon as nobody is there.
  expect(done(game.step(game.step(lain, { do: 'leave' }), { do: 'pass', to: lain.now + 7200 }))).toBeGreaterThan(0);
  const next = game.step(lain, { do: 'end', keep: [] });
  expect(catOf(next)).toMatchObject({ life: 2, on: 0 });
  told.length = 0;
  watch(next, 60, 'ember');
  expect(told.find((t) => t.p === 'cat')).toMatchObject({ kind: 'back', d: { n: 'second' } });
});

test('spoiling something for a habit to put right is worth nothing the third time within some minutes, and again after them', () => {
  let life = old();
  life.shut = false;
  life = game.step({ ...life, ennui: 50, wonder: 9999, habits: [] }, { do: 'write', habit: { name: 'x', when: { p: 'ember', key: 'dark' }, ifs: [], dos: [{ p: 'ember', key: 'light', args: {} }] } });
  Object.assign(ember(life), { lit: true, wax: 900, wick: 200 });
  const spoil = (l: Life): [Life, number] => {
    Object.assign(ember(l), { lit: true, wick: 200, wax: 900 });
    const was = l.ennui;
    const next = does(l, 'ember', 'trim');
    expect(ember(next).lit).toBe(true);
    return [next, next.ennui - was];
  };
  const got: number[] = [];
  let n: number;
  for (let i = 0; i < 5; i++) { [life, n] = spoil({ ...watch(life, 10, 'ember') }); got.push(n); }
  expect(got[1]).toBeGreaterThan(0);
  expect(got.slice(2)).toEqual([0, 0, 0]);
  expect(life.lately.some((t) => t.p === 'right' && t.kind === 'spoilt')).toBe(true);
  // Where no habit puts it right nobody says that one has.
  const alone = { ...life, lately: [], habits: life.habits.map((h) => ({ ...h, on: false })) };
  Object.assign(ember(alone), { lit: true, wick: 200, wax: 900 });
  expect(does(alone, 'ember', 'trim').lately.some((t) => t.kind === 'spoilt')).toBe(false);
  expect(isSpoiling(life, 'ember')).toBe(true);
  expect(isSpoiling(watch(life, 700, 'ember'), 'ember')).toBe(false);
});
