import { readFileSync } from 'node:fs';
import { describe, expect, test } from 'vitest';
import { mix } from '../src/core/rand.ts';
import { createGame } from '../src/core/game.ts';
import { fresh } from '../src/core/habits.ts';
import { read } from '../src/core/save.ts';
import type { DoCard, Life } from '../src/core/types.ts';
import { change, type Hall, type Mood, type Picture, restless, runsFrom, type Shape, SIZES, type Size, stageOf, stale, THEIRS } from '../src/pastimes/ember/hall.ts';
import { JOKES } from '../src/pastimes/ember/jokes.ts';
import { flame } from '../src/pastimes/ember/kinds.ts';
import type { Ember } from '../src/pastimes/ember/rules.ts';
import { emberView } from '../src/pastimes/ember/view.ts';
import { says, theirs } from '../src/pastimes/ember/tells.ts';
import { pastimes } from '../src/pastimes/index.ts';
import { rooms } from '../src/rooms.ts';
import { twists } from '../src/twists/index.ts';

/** What hands can do before a candle that habits look after, for those who sit on the wall. */

const game = createGame(pastimes, twists, rooms);
const saved = (name = 'v10-pastime-2') => structuredClone(read(readFileSync(new URL(`./saves/${name}.json`, import.meta.url), 'utf8'), game.pastimes).life);
const candle = (life: Life) => life.pastimes.ember!.s as Ember;
const hall = (life: Life): Hall => candle(life).hall;
const does = (life: Life, key: string, args: Record<string, string> = {}) => game.step(life, { do: 'deed', p: 'ember', key, args });
const watch = (life: Life, seconds: number, at = 'ember') => {
  for (const to = life.now + seconds; life.now < to;) life = game.step(life, { do: 'pass', to: life.now + 2, here: true, at });
  return life;
};
/** The next one is poured and burns well, nobody comes to it, and they have been seen to sit there. */
function open(change: Partial<Hall> = {}, name?: string): Life {
  const life = watch({ ...saved(name), habits: [] }, 2);
  Object.assign(candle(life), { kind: 'same', lit: true, wax: 900, wick: 500, coming: 0, lull: 999 });
  Object.assign(candle(life).guests, { who: '', next: 999 });
  Object.assign(hall(life), { open: true }, change);
  return life;
}
/** Hands are up, with these in mind, before these who sit there. */
function up(deal: Shape[], folk = [0, 1, 2], change: Partial<Hall> = {}): Life {
  const life = structuredClone(does(open(change), 'raise', { whom: 'them' }));
  Object.assign(hall(life).play!, { deal, folk: folk.map((id) => ({ id, tired: 0 })), still: 30, wish: '' });
  return life;
}
/** Pictures one after the other: a thing, or how near it is held. */
const row = (life: Life, ...all: string[]): Life => all.reduce((l, x) => (SIZES.some((s) => s.value === x) ? does(l, 'hold', { how: x }) : does(l, 'show', { what: x })), life);
const last = (life: Life): Picture => (hall(life).play ?? hall(life).over)!.row.at(-1)!;
const got = (life: Life) => (hall(life).play ?? hall(life).over)!.row.map((x) => `${x.got}${x.loud ? '!' : ''}`);

test('they are there once the next candle is poured, or once nobody has wanted to watch the first one for long enough, and in an old save at once', () => {
  const life = saved();
  expect(hall(watch(life, 60)).open).toBe(false);
  candle(life).met.people = true;
  Object.assign(candle(life), { kind: 'same' });
  candle(life).end.sat = 0;
  expect(hall(watch(life, 200)).open).toBe(false);
  expect(hall(watch(life, 300)).open).toBe(true);
  candle(life).end.sat = 4000;
  expect(hall(watch(life, 4)).open).toBe(true);
  // Nobody finds out about it who is not there.
  expect(hall(game.step({ ...life, here: life.now - 100 }, { do: 'pass', to: life.now + 40_000 })).open).toBe(false);
  Object.assign(candle(life), { kind: '' });
  Object.assign(candle(life).end, { open: life.now, rest: 1400 });
  expect(hall(watch(life, 60)).open).toBe(false);
  const later = watch(life, 200);
  expect(hall(later).open).toBe(true);
  // Whoever does not want to know how a candle ends can hold up their hands all the same.
  Object.assign(candle(later), { lit: true });
  expect(hall(does(later, 'raise', { whom: 'them' })).play).not.toBe(null);
});

test('what a lamp in a window is for is said once, with the first of them, whenever that is and whatever else is new', () => {
  const first = (l: Life) => 'rule:ember.hall-lamp' in l.firsts;
  const told = (l: Life) => l.lately.filter((t) => t.kind.startsWith('hall-lamp')).length;
  // Nobody has seen anything yet that would be worth one.
  const poor = does(row(up(['fox', 'hen']), 'fox'), 'lower');
  expect([hall(poor).over!.lamps, first(poor), told(poor)]).toEqual([0, false, 0]);
  const good = does(row(up(['fox', 'hen'], undefined, { plays: 2, fame: 2 }), 'fox', 'thumb', 'roofs', 'hen'), 'lower');
  expect(hall(good).over!.lamps).toBeGreaterThan(0);
  expect([hall(good).over!.news, first(good), told(good)]).toEqual(['chairs', true, 1]);
});

test('whoever cannot see the wall hears what is on it, how many sit there, and what an end would leave', () => {
  const life = row(up(['fox', 'hen']), 'fox', 'thumb', 'roofs', 'hen');
  expect(emberView.describe({ ...life, at: 'ember' })).toMatch(/a hen, larger than the roofs\. 5 of them sit there, and \d windows are bright\./);
  // Once, and whatever else there is to say, somebody has looked round at the door.
  const tired = up(['hen', 'dog', 'boat']);
  hall(tired).play!.still = 4;
  const looks = ['hen', 'boat', 'thumb'].map((_, i, all) => says(candle(row(tired, ...all.slice(0, i + 1)))));
  expect(looks.map((x) => /door|shifts on the chair|feels for their hat/.test(x))).toEqual([false, true, false]);
});

test('a save from before it goes on with the candle that it had, and with a wall that nobody has shown anything', () => {
  const old = JSON.parse(readFileSync(new URL('./saves/v12-pastime-2.json', import.meta.url), 'utf8')).life as Life;
  expect(old.pastimes.ember!.v).toBe(5);
  expect(old.pastimes.ember!.s).not.toHaveProperty('hall');
  const life = saved('v12-pastime-2');
  expect(candle(life)).toMatchObject({ ...(old.pastimes.ember!.s as object), hall: { open: false, plays: 0, play: null, worn: {} } });
});

describe('what a change does to them goes by the change and not by the picture', () => {
  test('what would eat the last one is a fright, and the other way round it is a joke', () => {
    expect(got(row(up(['hen', 'fox']), 'hen', 'fox'))).toEqual(['murmur', 'gasp']);
    expect(got(row(up(['hen', 'fox']), 'fox', 'hen'))).toEqual(['murmur', 'laugh']);
  });
  test('what is dangerous and comes nearer is one as well, and what is harmless is a joke once it is larger than the roofs', () => {
    expect(last(row(up(['dog']), 'dog', 'roofs')).got).toBe('gasp');
    expect(last(row(up(['hen']), 'hen', 'roofs')).got).toBe('laugh');
  });
  test('what goes away makes them quiet, whatever it is', () => {
    for (const x of ['dog', 'hen'] as const) expect(last(row(up([x]), x, 'thumb')).got).toBe('hush');
  });
  test('one press changes one of the two, and the same again is no picture', () => {
    const life = row(up(['hen', 'fox']), 'hen', 'thumb', 'fox');
    expect(hall(life).play).toMatchObject({ what: 'fox', size: 0, n: 3 });
    expect(row(life, 'fox')).toBe(life);
    expect(row(life, 'thumb')).toBe(life);
    // Nothing can be held nearer before there is anything.
    const none = up(['hen']);
    expect(row(none, 'roofs')).toBe(none);
  });
});

test('each is loudest at its time: a fright after quiet, a laugh after a fright, and quiet after a laugh, and then somebody else sits down', () => {
  const life = row(up(['hen', 'fox']), 'fox', 'thumb', 'roofs', 'hen', 'thumb');
  expect(got(life)).toEqual(['murmur', 'hush', 'gasp!', 'laugh!', 'hush!']);
  // There are five chairs at first.
  expect(hall(life).play!.folk).toHaveLength(5);
  expect(got(row(up(['hen', 'dog']), 'dog', 'roofs', 'thumb'))).toEqual(['murmur', 'gasp', 'hush']);
});

test('each of them remembers what they have seen, and whoever has only just come has seen nothing', () => {
  const once = does(row(up(['hen', 'fox']), 'fox', 'hen'), 'lower');
  const again = (folk: number[]) => { const life = structuredClone(does(once, 'raise', { whom: 'them' })); Object.assign(hall(life).play!, { deal: ['hen', 'fox'], folk: folk.map((id) => ({ id, tired: 0 })), still: 30, wish: '' }); return life; };
  expect(got(row(again([0, 1, 2]), 'fox', 'hen'))).toEqual(['murmur', 'yawn']);
  expect(got(row(again([5, 6, 7]), 'fox', 'hen'))).toEqual(['murmur', 'laugh']);
  // Most of them count, and those who know it already yawn all the same.
  expect(last(row(again([0, 5, 6]), 'fox', 'hen'))).toMatchObject({ got: 'laugh', bored: [0] });
  // Told at the right moment it does once more.
  expect(got(row(again([0, 1, 2]), 'fox', 'thumb', 'roofs', 'hen')).at(-1)).toBe('laugh');
  // A hand can see beforehand what most of them know.
  const s = candle(row(again([0, 1, 5]), 'fox'));
  expect([stale(s, 'hen', 1), stale(s, 'fox', 2)]).toEqual([true, false]);
  // After an hour of company nobody knows it any more.
  const later = structuredClone(once);
  candle(later).said.company += 4000;
  const forgot = structuredClone(does(later, 'raise', { whom: 'them' }));
  Object.assign(hall(forgot).play!, { deal: ['hen', 'fox'], folk: [0, 1, 2].map((id) => ({ id, tired: 0 })), still: 30, wish: '' });
  expect(got(row(forgot, 'fox', 'hen'))).toEqual(['murmur', 'laugh']);
});

test('whoever is bored twice goes home, and before empty chairs it is over', () => {
  let life = row(up(['hen', 'goose']), 'hen', 'goose', 'hen');
  expect(got(life)).toEqual(['murmur', 'murmur', 'yawn']);
  expect(hall(life).play!.folk).toHaveLength(3);
  life = row(life, 'goose');
  expect(hall(life).play!.folk).toHaveLength(2);
  life = row(life, 'hen', 'goose');
  expect(hall(life)).toMatchObject({ play: null, over: { how: 'empty', worth: 0, lamps: 0 } });
});

test('they sit still for some pictures, one can see when that is nearly over, and whoever is held sits still for longer', () => {
  const life = up(['hen', 'dog', 'boat']);
  hall(life).play!.still = 4;
  expect(restless(hall(row(life, 'hen')).play!)).toBe(0);
  expect(restless(hall(row(life, 'hen', 'boat')).play!)).toBe(1);
  expect(got(row(life, 'hen', 'boat', 'thumb', 'life', 'roofs')).at(-1)).toBe('yawn');
  expect(hall(row(life, 'dog', 'thumb', 'roofs')).play!.still).toBe(5);
});

describe('an end', () => {
  const well = ['fox', 'thumb', 'roofs', 'hen'];
  test('is worth more when it has had everything in it, and less when they have seen it coming, and is seen in the windows', () => {
    const four = row(up(['fox', 'hen']), ...well);
    const all = does(row(four, 'thumb'), 'lower');
    expect(hall(all).over!.worth).toBeGreaterThan(hall(does(row(up(['fox', 'hen']), 'fox', 'hen', 'roofs', 'thumb'), 'lower')).over!.worth);
    const same = structuredClone(row(four, 'thumb'));
    hall(same).ended = 'hush';
    expect(hall(does(same, 'lower')).over).toMatchObject({ same: true, worth: hall(all).over!.worth >> 1 });
    expect(hall(all).lamps).toBeGreaterThan(3);
    // It is a little brighter for that, for a while.
    const dark = structuredClone(all);
    Object.assign(hall(dark), { lamps: 0, burn: 0 });
    expect(flame(candle(all))).toBeGreaterThan(flame(candle(dark)));
    expect(hall(watch(all, 1000)).lamps).toBe(0);
  });
  test('is best when the light goes out while they hold their breath, and poor when it does so at any other time', () => {
    const out = (life: Life) => { life = structuredClone(life); Object.assign(candle(life), { coming: 1, force: 3 }); return watch(life, 4); };
    const breath = row(up(['fox', 'hen']), 'hen', 'thumb', 'fox');
    const taken = hall(does(breath, 'lower')).over!.worth;
    expect(hall(out(breath)).over).toMatchObject({ how: 'dark', worth: 2 * taken });
    const quiet = row(up(['fox', 'hen']), 'fox', 'thumb');
    expect(hall(out(quiet)).over).toMatchObject({ how: 'dark', worth: hall(does(quiet, 'lower')).over!.worth >> 1 });
  });
  test('is not made worse by a poorer one after it', () => {
    const good = does(row(up(['fox', 'hen']), ...well), 'lower');
    const { lamps } = hall(good);
    expect(hall(does(row(structuredClone(does(good, 'raise', { whom: 'them' })), hall(does(good, 'raise', { whom: 'them' })).play!.deal[0]!), 'lower')).lamps).toBe(lamps);
  });
});

test('whatever a habit does to the candle is to be seen in the middle of it', () => {
  const life = row(up(['hen', 'fox']), 'hen');
  const draught = structuredClone(life);
  draught.habits = [fresh({ name: 'x', when: { p: 'ember', key: 'draught' }, ifs: [], dos: [{ p: 'ember', key: 'shield', args: {} }] }, 1, 0)];
  Object.assign(candle(draught), { lull: 1 });
  expect(last(watch(draught, 4))).toMatchObject({ what: 'hand', by: 'hand', got: 'gasp' });
  // Unless its card asks whether they sit there.
  draught.habits[0]!.ifs = [{ p: 'ember', key: 'wall', op: 'is', v: 'home' }];
  expect(last(watch(draught, 4)).by).toBe(undefined);
  expect(candle(watch({ ...draught, habits: draught.habits.map((h) => ({ ...h })) }, 4)).shield).toBe(0);
});

test('while hands are up only a moth comes to the light, and is an enormous one', () => {
  const life = row(up(['hen']), 'hen');
  Object.assign(candle(life).guests, { ends: { moth: '', thief: '', fox: '' }, was: 'moth', next: 1 });
  expect(candle(watch(life, 20)).guests.who).toBe('');
  candle(life).guests.ends = {};
  candle(life).guests.was = '';
  const moth = watch(life, 4);
  expect(candle(moth).guests.who).toBe('moth');
  expect(last(moth)).toMatchObject({ what: 'moth', by: 'moth', size: 2 });
});

test('nobody takes it out of a hand, and nobody holds their hands up on another page', () => {
  const life = row(up(['hen', 'fox']), 'hen');
  life.habits = [fresh({ name: 'x', when: { p: 'ember', key: 'smoke' }, ifs: [], dos: [{ p: 'ember', key: 'show', args: { what: 'fox' } }, { p: 'ember', key: 'lower', args: {} }] }, 1, 0)];
  Object.assign(candle(life), { wick: 699, met: { ...candle(life).met, smoke: true } });
  const after = watch(life, 6);
  expect(after.habits[0]!.heard).toBeGreaterThan(0);
  expect(hall(after).play).toMatchObject({ what: 'hen', n: 1 });
  expect(hall(watch(life, 12, 'hamlet')).play).toBe(null);
});

/** Nights with these habits and nobody there: how the evenings on the wall went. */
function nights(days: number, ...rules: [when: string, ...does: string[]][]): Record<string, number> {
  const life = open({ known: ['dog', 'hen', 'fox', 'goat'] });
  const act = (say: string): DoCard => { const [key, what] = say.split(' ') as [string, string?]; return { p: 'ember', key, args: key === 'show' ? { what: what! } : key === 'hold' ? { how: what! } : {} }; };
  life.habits = [['dark', 'light'], ['draught', 'shield'], ['smoke', 'trim'], ['low', 'feed'], ...rules].map(([when, ...all], i) => fresh({ name: `${i}`, when: { p: 'ember', key: when! }, ifs: [], dos: all.map(act) }, i + 1, 0));
  const { story } = game.step(game.step(life, { do: 'leave' }), { do: 'pass', to: life.now + days * 86_400 });
  return Object.fromEntries(Object.entries(story.counts).filter(([key]) => key.startsWith('ember.evening')).map(([key, n]) => [key.slice(6), n]));
}
test('at night habits can do it as well: one that always shows the same empties the chairs, and some that answer what they see do not', () => {
  const answers = nights(3, ['sit', 'show @new', 'hold thumb'], ['hush', 'show @scares'], ['gasp', 'show @runs'], ['laugh', 'hold thumb'], ['yawn', 'lower']);
  const same = nights(3, ['sit', 'show hen', 'show fox', 'hold roofs', 'show hen', 'hold thumb', 'lower']);
  expect(answers.evening).toBeGreaterThan(same.evening ?? 0);
  const bored = (all: Record<string, number>) => (all['evening-empty'] ?? 0) + (all['evening-yawned'] ?? 0);
  expect(bored(same)).toBeGreaterThan(bored(answers));
  // With one picture nobody goes home, and nobody says so.
  expect(nights(5, ['sit', 'show hen'])['evening-empty'] ?? 0).toBe(0);
  expect(nights(3)).toEqual({});
});

test('it leads on: more chairs, a sign, a hand that answers, and a chair for whoever sits here', () => {
  const at = (fame: number) => structuredClone(open({ fame, plays: 3 }));
  expect([0, 4, 12, 22, 34].map((fame) => stageOf(hall(at(fame))))).toEqual([0, 1, 2, 3, 4]);
  // What somebody has asked for is worth more the longer they have waited for it.
  const wish = (n: number) => { const life = up(['boat', 'hen', 'goose', 'cat'], undefined, { fame: 12 }); Object.assign(hall(life).play!, { wish: 'cat', n, what: 'boat', row: [{ what: 'boat', size: 1, got: 'murmur' }] }); return hall(row(life, 'cat')).play!.much; };
  expect(wish(6)).toBeGreaterThan(wish(1));
  // They go on by themselves with what they have been shown most often, once it is loud, and not if a hand is quicker.
  const answer = up(['dog', 'hen', 'fox'], undefined, { fame: 22, known: ['dog', 'hen', 'fox', 'goat'], after: { 'hen>goat': 3 } });
  const loud = row(answer, 'fox', 'thumb', 'roofs', 'hen');
  expect(last(watch(loud, 6))).toMatchObject({ what: 'goat', by: 'them' });
  expect(hall(watch(row(loud, 'thumb'), 1)).play!.row.some((x) => x.by === 'them')).toBe(false);
  // Theirs is seen in parts, the candle waits for it, and it comes once.
  let life = does(at(34), 'sit', { whom: 'them' });
  const { lit, lull } = candle(life);
  expect(candle(watch(life, 100))).toMatchObject({ lit, lull });
  expect(candle(watch(life, 300)).lull).toBeLessThan(lull);
  for (let i = 0; i < THEIRS; i++) {
    expect(theirs(life, hall(life).theirs!).say).toMatch(/^\p{Lu}.*\.$/u);
    life = does(life, 'feel', { what: ['gasp', 'laugh', 'hush'][i % 3]! });
  }
  expect(hall(life)).toMatchObject({ theirs: null, seen: true });
  expect(does(life, 'sit', { whom: 'them' })).toBe(life);
});

test('whoever has seen it in a life before hears of it in other words', () => {
  const told = (again: number) => {
    const life = open({ open: false });
    Object.assign(life.finished, { ember: again });
    candle(life).met.people = true;
    candle(life).end.sat = 4000;
    return watch(life, 4).lately.filter((t) => t.kind.startsWith('hall')).map((t) => t.kind);
  };
  expect([told(0), told(1)]).toEqual([['hall'], ['hall-again']]);
});

test('there are words for every picture, and none of them says anything twice in a row', () => {
  const shapes: Shape[] = ['dog', 'hen', 'fox', 'goat', 'goose', 'boot', 'boat', 'crab', 'helmet', 'clerk', 'cat'];
  for (const a of shapes) {
    for (const b of shapes) if (a !== b) expect(JOKES[`${a}>${b}`], `${a}>${b}`).toBeTruthy();
    for (const [from, to] of [[0, 1], [1, 2], [1, 0], [2, 1]] as const) expect(JOKES[change({ what: a, size: from as Size }, a, to as Size).key], `${a} ${from} ${to}`).toBeTruthy();
    // Each of them would run from something, and there is something that would run from most.
    expect(shapes.some((b) => runsFrom(a, b)), a).toBe(true);
  }
  // Somebody who tries this and that for sixty plays.
  let life = open();
  let [n, before] = [0, ''];
  const all = new Map<string, number>();
  for (let i = 0; i < 60; i++) {
    life = structuredClone(does(watch(life, 20), hall(life).theirs === null && stageOf(hall(life)) === 4 && !hall(life).seen ? 'sit' : 'raise', { whom: 'them' }));
    Object.assign(candle(life), { lit: true, wax: 900, wick: 500, lull: 9 });
    while (hall(life).theirs) life = does(life, 'feel', { what: 'hush' });
    for (let k = 0; hall(life).play && k < 12; k++) {
      const { play } = hall(life);
      const things = [...play!.deal, ...SIZES.map((x) => x.value)];
      const next = k > 4 && mix(5, n++) % 5 === 0 ? does(life, 'lower') : row(life, things[mix(6, n++) % things.length]!);
      if (next === life) continue;
      life = next;
      const say = says(candle(life));
      expect(say).toMatch(/^[\p{Lu}“].*\.$/u);
      expect(say).not.toMatch(/undefined|NaN|\{|@/);
      expect(say).not.toBe(before);
      expect(say.length, say).toBeLessThan(330);
      before = say;
      all.set(say, (all.get(say) ?? 0) + 1);
      life = structuredClone(watch(life, 2));
      Object.assign(candle(life), { lit: true, wax: 900, wick: 500 });
    }
    if (hall(life).play) life = does(life, 'lower');
  }
  expect(all.size).toBeGreaterThan(150);
});

test('it takes no ennui and makes none', () => {
  const life = does(row(up(['fox', 'hen']), 'fox', 'hen', 'roofs', 'thumb', 'life', 'roofs'), 'lower');
  expect(life.ennui).toBe(open().ennui);
  const moods: Mood[] = hall(life).over!.row.flatMap((x) => (x.got === 'yawn' || x.got === 'murmur' ? [] : [x.got]));
  expect(new Set(moods).size).toBeGreaterThan(1);
});

test('a play before somebody’s hands does not end over a dish that is empty, or too full', () => {
  const low = (life: Life) => { Object.assign(candle(life), { wax: 180, coming: 0, lull: 999 }); return life; };
  // With no hands up it burns down as ever.
  expect(candle(watch(low(open()), 40)).lit).toBe(false);
  const life = watch(low(row(up(['dog', 'hen', 'fox', 'goat']), 'dog', 'hen')), 20);
  expect(hall(life).play).not.toBeNull();
  expect(candle(life)).toMatchObject({ lit: true });
  expect(candle(life).wax).toBeGreaterThan(150);
  expect(life.lately.filter((t) => t.kind === 'lent-tallow')).toHaveLength(1);
  // Nor does what the village sends run over meanwhile.
  const full = structuredClone(life);
  candle(full).wax = 1000;
  const { ember } = Object.fromEntries(pastimes.map((p) => [p.id, p]));
  ember!.takes!.tallow!(candle(full), 400, game.look(full, 'ember'));
  expect([candle(full).lit, hall(full).play !== null]).toEqual([true, true]);
});
