import { readFileSync } from 'node:fs';
import { describe, expect, test } from 'vitest';
import { createGame } from '../src/core/game.ts';
import { fresh } from '../src/core/habits.ts';
import { read } from '../src/core/save.ts';
import type { Habit, Life, Pastime } from '../src/core/types.ts';
import { ending, kept, MOST, PARTS, whole } from '../src/pastimes/ember/end.ts';
import { flame, type Kind } from '../src/pastimes/ember/kinds.ts';
import { ember, type Ember } from '../src/pastimes/ember/rules.ts';
import { emberView } from '../src/pastimes/ember/view.ts';
import type { Bazaar } from '../src/pastimes/bazaar/rules.ts';
import { newcomer, type Hamlet } from '../src/pastimes/hamlet/rules.ts';
import { pastimes } from '../src/pastimes/index.ts';
import { wallHere } from '../src/pastimes/understudy/rules.ts';
import { rooms } from '../src/rooms.ts';
import { twists } from '../src/twists/index.ts';

/** What becomes of a candle that nobody does anything to, and how the next one burns. */

const game = createGame(pastimes, twists, rooms);
const saved = (name: string) => structuredClone(read(readFileSync(new URL(`./saves/${name}.json`, import.meta.url), 'utf8'), game.pastimes).life);
const candle = (life: Life) => life.pastimes.ember!.s as Ember;
const does = (life: Life, key: string, what = '') => game.step(life, { do: 'deed', p: 'ember', key, args: what ? { what } : {} });
const watch = (life: Life, seconds: number, at = 'ember') => {
  for (let i = 0; i < seconds; i += 10) life = game.step(life, { do: 'pass', to: life.now + 10, here: true, at });
  return life;
};
/** Nothing else that takes a great deal waits to be settled. */
function settled(name = 'v9-pastime-2', ennui = 100): Life {
  const life = saved(name);
  life.ennui = ennui;
  Object.assign((life.pastimes.hamlet!.s as Hamlet).bucket, { open: 1, whose: 'nobody', sides: [{ name: 'Oda', trait: 'why' }, { name: 'Osk', trait: 'sings' }] });
  (life.pastimes.hamlet!.s as Hamlet).word = { who: 0, given: false, till: 9999 };
  return life;
}
const open = (ennui?: number): Life => { const life = settled(undefined, ennui); candle(life).end.open = life.now; return life; };
const down = (life: Life, parts = PARTS) => { for (let i = 0; i < parts; i++) life = does(life, 'watch', 'end'); return life; };

test('a save from before it goes on as it was, and it is thought of there once nothing else that takes as much is open', () => {
  const life = settled();
  expect(candle(life)).toMatchObject({ kind: '', two: null });
  expect(ending(candle(life))).toBe(false);
  expect(ending(candle(watch(life, 3600)))).toBe(true);
  const busy = structuredClone(life);
  candle(busy).end.sat = 3900;
  Object.assign((busy.pastimes.hamlet!.s as Hamlet).bucket, { whose: '' });
  expect(ending(candle(watch(busy, 900)))).toBe(false);
  // Somebody who has given their word saves for that, and has something to choose from all the same.
  const given = structuredClone(life);
  const s = given.pastimes.hamlet!.s as Hamlet;
  candle(given).end.sat = 9000;
  s.dead = [{ id: 1, name: 'Ulf', at: 'field', trait: 'why', days: 20 }];
  s.word = { who: 1, given: true, till: 9999 };
  expect(ending(candle(watch(given, 900)))).toBe(true);
  // Nobody is told of it who is not there.
  expect(ending(candle(game.step(life, { do: 'pass', to: life.now + 40_000 })))).toBe(false);
});

test('it takes as much ennui as there is candle, and up to the scratch no more than that', () => {
  const life = open();
  candle(life).wax = 200;
  const least = whole(candle(life));
  candle(life).wax = 1040;
  expect(whole(candle(life))).toBe(MOST);
  expect(least).toBeLessThan(MOST);
  candle(life).wax = 200;
  const marked = does(life, 'scratch', 'end');
  candle(marked).wax = 1000;
  expect(whole(candle(marked))).toBe(least);
  expect(kept(candle(marked))).toBe(least);
  expect(down(marked).ennui).toBe(100 - least);
  // Nobody sits down who could not see it to the end, and to say no costs nothing.
  expect(down({ ...marked, ennui: least - 1 }).ennui).toBe(least - 1);
  const no = does(marked, 'rub', 'end');
  expect([no.ennui, kept(candle(no))]).toEqual([100, 0]);
});

test('no habit spends what is put by for it', () => {
  const life = settled('v6-last-night', 70);
  // They have been there for a while: just after a night no habit uses any.
  life.past = [];
  candle(life).end.open = life.now;
  Object.assign(life.pastimes.bazaar!.s as Bazaar, { waits: '', sitters: [], nap: { id: 900, name: 'Runa', road: 'hills', nights: 42, put: false, told: [], over: '', at: 0, soon: null, bench: '' } });
  (life.pastimes.bazaar!.s as Bazaar).past.asleep = 1;
  const spends = (l: Life) => {
    l = structuredClone(l);
    l.habits = [fresh({ name: 'x', when: { p: 'ember', key: 'dark' }, ifs: [], dos: [{ p: 'bazaar', key: 'bore', args: { what: 'sat' } }] }, 1, 0)];
    return 70 - watch(l, 200).ennui;
  };
  expect(spends(life)).toBeGreaterThan(0);
  expect(spends(does(life, 'scratch', 'end'))).toBe(0);
});

/** The candle has been thought of, and a village where somebody has a week left, two sides have a bucket to fall out over, and there is somebody to tell of. */
function asked(): Life {
  const life = open(60);
  life.habits = [];
  const s = life.pastimes.hamlet!.s as Hamlet;
  Object.assign(s, { waits: '', choice: '', holder: 0, day: 100, story: 100, grain: 900, fuel: 900, asks: { who: 0, of: 0, day: 0, ever: true }, dead: [{ id: 1, name: 'Ulf', at: 'field', trait: 'why', days: 20 }], word: { who: 0, given: false, till: 0 } });
  s.people = (['hungry', 'gentle', 'sings', 'counts'] as const).map((trait, i) => ({
    ...newcomer(), id: 901 + i, name: `P${i}`, trait, at: 'field', born: 70, till: 106 + 30 * Number(i > 0), since: 95, parents: [], love: 0, hate: 0, knows: 0, lesson: 0, wish: 'field', hurt: 0, ill: 0, had: -99, asked: 0, sulks: false, moved: 0, kept: false, held: 0, by: 0, dugTill: -1, leftBy: 0, warned: false,
  }));
  Object.assign(s.bucket, { open: 0, whose: '', told: 0, put: false, n: 5, sides: [{ name: 'P0', trait: 'hungry' }, { name: 'P1', trait: 'gentle' }] });
  return life;
}

test('nor does one that tells of the dead, and nobody asks for the player’s word meanwhile', () => {
  const tells = (l: Life) => {
    l = structuredClone(l);
    Object.assign((l.pastimes.hamlet!.s as Hamlet).word, { till: 9999 });
    l.habits = [fresh({ name: 'x', when: { p: 'ember', key: 'dark' }, ifs: [], dos: [{ p: 'hamlet', key: 'tell', args: { who: '@is-counts', of: '@last' } }] }, 1, 0)];
    Object.assign(candle(l), { lit: false, steady: 19 });
    return 60 - watch(l, 10).ennui;
  };
  const marked = does(asked(), 'scratch', 'end');
  expect(tells(asked())).toBe(20);
  expect(tells(marked)).toBe(0);
  const word = (l: Life) => (watch(l, 100, 'hamlet').pastimes.hamlet!.s as Hamlet).word.who;
  expect(word(asked())).toBe(901);
  expect(word(marked)).toBe(0);
});

test('other things that take as much wait for it, and not for ever where nobody has said that they will', () => {
  const both = (l: Life) => { l = structuredClone(l); Object.assign((l.pastimes.hamlet!.s as Hamlet).word, { till: 9999 }); return watch(l, 420, 'hamlet'); };
  const bucket = (l: Life) => (both(l).pastimes.hamlet!.s as Hamlet).bucket.open > 0;
  const long = asked();
  candle(long).end.rest = 1500;
  expect(bucket(asked())).toBe(false);
  expect(bucket(long)).toBe(true);
  // Once they have said so there is no need to wait: there can be two to choose from.
  expect(bucket(does(asked(), 'scratch', 'end'))).toBe(true);
  // And so does whoever cannot sleep.
  const road = settled('v6-last-night');
  Object.assign(road.pastimes.bazaar!.s as Bazaar, { waits: '', sitters: [], nap: null, seen: 9999 });
  expect((watch(road, 400, 'bazaar').pastimes.bazaar!.s as Bazaar).nap).not.toBe(null);
  candle(road).end.open = road.now;
  expect((watch(road, 400, 'bazaar').pastimes.bazaar!.s as Bazaar).nap).toBe(null);
});

test('nothing happens to it for as long as somebody sits there, and whoever gets up pays no more for it', () => {
  const half = down(open(), 3);
  const { wax, wick, end } = candle(half);
  expect(candle(watch(half, 100))).toMatchObject({ wax, wick });
  const later = watch(half, 600, 'hamlet');
  expect(candle(later).end).toMatchObject({ told: 3, takes: end.takes });
  expect(candle(later).wick).not.toBe(wick);
  expect(does(later, 'pour', 'two')).toBe(later);
  const dark = down(later, PARTS - 3);
  expect(100 - dark.ennui).toBe(end.takes);
  // What is poured is poured for as long as this life lasts.
  const poured = does(dark, 'pour', 'two');
  expect(candle(poured).kind).toBe('two');
  expect(does(poured, 'pour', 'bees')).toBe(poured);
  expect(ending(candle(poured))).toBe(false);
  expect(emberView.became!(dark, poured, poured.now)).toMatch(/two wicks/);
  expect(emberView.became!(dark, watch(poured, 30), poured.now + 10)).toBe(undefined);
});

const alone = createGame(pastimes.slice(0, 1));
type Rule = [when: string, does: string, ...ifs: [key: string, op: 'atLeast' | 'under', v: number][]];
const card = (key: string) => ({ p: 'ember', key });
const habits = (...all: Rule[]): Habit[] => all.map(([when, act, ...ifs], i) =>
  fresh({ name: `${when} ${i}`, when: card(when), ifs: ifs.map(([key, op, v]) => ({ ...card(key), op, v })), dos: act.split('+').map((key) => ({ ...card(key), args: {} })) }, i + 1, 0));
/** What anybody writes in the first ten minutes. */
const FOUR: Rule[] = [['draught', 'shield'], ['smoke', 'trim'], ['low', 'feed'], ['dark', 'light']];
const [, trim, feed, light] = FOUR as [Rule, Rule, Rule, Rule];
function burning(kind: Kind, seed = 1, cold = 400): Life {
  const life = structuredClone(alone.begin(seed));
  life.pastimes.ember!.folded = true;
  const s = candle(life);
  Object.assign(s, ember.settled!(s, { ...s, kind }), { cold, far: true, seen: 16, met: { draught: true, smoke: true, low: true, dark: true, shadow: true, people: true } });
  return life;
}
/** How much light there is in a few nights on average, and the longest that there was next to none, in seconds. */
function nights(kind: Kind, rules: Rule[]): { light: number; dark: number } {
  let [sum, n, run, dark] = [0, 0, 0, 0];
  for (const [seed, cold] of [[1, 200], [2, 500], [3, 800]] as const) {
    const life = burning(kind, seed, cold);
    life.habits = habits(...rules);
    for (const l of alone.along(life, Array.from({ length: 2880 }, (_, i) => (i + 1) * 10))) {
      const now = flame(candle(l));
      [sum, n, run] = [sum + now, n + 1, now < 150 ? run + 10 : 0];
      dark = Math.max(dark, run);
    }
  }
  return { light: sum / n, dark };
}

describe('habits from the first ten minutes go on with every kind, less well, and one that knows it does better', () => {
  const plain = nights('', FOUR);
  const better: Record<string, Rule[][]> = {
    two: [[...FOUR, ['half', 'kindle']], [['door', 'shield'], trim, feed, light, ['half', 'kindle']]],
    bees: [[['door', 'shield'], trim, feed, light], [['door', 'shield', ['force', 'atLeast', 3]], trim, feed, light]],
    thick: [[FOUR[0]!, ['smoke', 'trim', ['pool', 'under', 200]], feed, light], [['door', 'shield'], ['smoke', 'trim', ['pool', 'under', 200]], feed, light]],
  };
  test.each(['two', 'bees', 'thick'] as const)('%s', (kind) => {
    const old = nights(kind, FOUR);
    expect(old.light).toBeLessThan(plain.light - 30);
    expect(old.dark).toBeLessThanOrEqual(30);
    const [one, both] = better[kind]!.map((x) => nights(kind, x).light) as [number, number];
    expect(one).toBeGreaterThan(old.light + 100);
    expect(both).toBeGreaterThan(one + 30);
    expect(both).toBeGreaterThan(plain.light + 100);
  });
  test('the same again burns as it did', () => expect(nights('same', FOUR)).toEqual(plain));
});

const step = (life: Life, key: string) => alone.step(life, { do: 'deed', p: 'ember', key });
const on = (life: Life, beats: number) => alone.step(life, { do: 'pass', to: life.now + 10 * beats });

test('of two wicks a draught takes one, and the other lights it again when it is long enough to reach', () => {
  let life = burning('two');
  Object.assign(candle(life), { coming: 1, force: 2, wick: 500, two: { lit: true, wick: 500, right: true } });
  life = on(life, 1);
  expect(candle(life)).toMatchObject({ lit: true, two: { lit: false } });
  expect(life.heard.map((x) => x.key)).toContain('ember.half');
  const less = flame(candle(life));
  const short = structuredClone(life);
  candle(short).wick = 200;
  expect(step(short, 'kindle')).toBe(short);
  expect(ember.deeds.kindle!.because!(candle(short), {}, alone.look(short, 'ember'))).toMatch(/too short/);
  life = step(life, 'kindle');
  expect(candle(life).two!.lit).toBe(true);
  expect(flame(candle(life))).toBeGreaterThan(less);
  // A cut is one cut for both of them, and too much for one that has only just begun.
  life = step(life, 'trim');
  expect(candle(life)).toMatchObject({ lit: true, wick: 200, two: { lit: false } });
});

test('beeswax is the brighter the longer nobody touches it, and lies flat at a sigh', () => {
  let life = burning('bees');
  Object.assign(candle(life), { lull: 99, coming: 0 });
  const seen = [flame(candle(life))];
  life = on(life, 30);
  seen.push(flame(candle(life)));
  expect(seen[1]!).toBeGreaterThan(seen[0]! + 300);
  expect(flame(candle(step(life, 'shield')))).toBeLessThan(seen[1]! - 200);
  Object.assign(candle(life), { coming: 1, force: 1 });
  life = on(life, 1);
  expect(candle(life).lit).toBe(true);
  expect(flame(candle(life))).toBeLessThan(200);
  expect(flame(candle(on(life, 3)))).toBeGreaterThan(seen[1]!);
});

test('a thick candle goes under where it is cut to below what has melted, unless cold tallow has set that before', () => {
  const life = burning('thick');
  Object.assign(candle(life), { wick: 700, pool: 400, wax: 400 });
  expect(candle(step(life, 'trim'))).toMatchObject({ lit: false, wet: true });
  const cold = step(step(life, 'feed'), 'trim');
  expect(candle(cold)).toMatchObject({ lit: true, wick: 200 });
  // It is slower about burning again than one that a draught has put out.
  const again = (l: Life) => { const lit = on(step(l, 'light'), 6); return flame(candle(lit)); };
  const blown = structuredClone(life);
  Object.assign(candle(blown), { lit: false, pool: 0 });
  for (const l of [life, blown]) candle(l).lull = 99;
  expect(again(step(life, 'trim'))).toBeLessThan(again(blown));
});

test('a night from before it was poured is gone through with the candle there is now, and next door has a plain one', () => {
  const life = burning('');
  const s = candle(life);
  expect(ember.settled!(s, { ...s })).toBe(undefined);
  expect(ember.settled!(s, { ...s, kind: 'two' })).toMatchObject({ kind: 'two', wax: s.wax, wick: s.wick, two: { lit: true } });
  expect((ember as unknown as Pastime<Ember>).begin(alone.look(life, 'ember')).kind).toBe('');
  // Nor does a card hang there that waits for a second wick.
  const later = saved('v7-pastime-8-new');
  later.habits = [...habits(...FOUR, ['half', 'kindle'])].map((h) => ({ ...h, done: 99 }));
  expect(wallHere(game.look(later, 'understudy').beside!).map((h) => h.when.key)).toEqual(['draught', 'smoke', 'low', 'dark']);
});
