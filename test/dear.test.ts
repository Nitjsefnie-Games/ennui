import { readFileSync } from 'node:fs';
import { expect, test } from 'vitest';
import { createGame } from '../src/core/game.ts';
import { read } from '../src/core/save.ts';
import type { Args, Life } from '../src/core/types.ts';
import { foreseen, mumble, TOPICS } from '../src/pastimes/bazaar/nap.ts';
import { type Bazaar } from '../src/pastimes/bazaar/rules.ts';
import { bazaarView } from '../src/pastimes/bazaar/view.ts';
import { MOST, noBucket, PARTS, quarrelled, setBy, whole, type Whose } from '../src/pastimes/hamlet/bucket.ts';
import { hamlet, newcomer, outlook, soilGoes, type Hamlet, type Person, type Place, type Trait } from '../src/pastimes/hamlet/rules.ts';
import { hamletView } from '../src/pastimes/hamlet/view.ts';
import { pastimes } from '../src/pastimes/index.ts';
import { rooms } from '../src/rooms.ts';
import { twists } from '../src/twists/index.ts';

/** What takes a great deal of ennui, and is different for good afterwards. */

const game = createGame(pastimes, twists, rooms);
const saved = (name: string) => structuredClone(read(readFileSync(new URL(`./saves/${name}.json`, import.meta.url), 'utf8'), game.pastimes).life);
const village = (life: Life) => life.pastimes.hamlet!.s as Hamlet;
const road = (life: Life) => life.pastimes.bazaar!.s as Bazaar;
const does = (life: Life, p: string, key: string, args: Args = {}) => game.step(life, { do: 'deed', p, key, args });
const watch = (life: Life, seconds: number, at = 'hamlet') => {
  for (let i = 0; i < seconds; i += 20) life = game.step(life, { do: 'pass', to: life.now + 20, here: true, at });
  return life;
};
const person = (id: number, trait: Trait, at: Place | '', more: Partial<Person> = {}): Person => ({
  ...newcomer(), id, name: `P${id}`, trait, at, born: 90, till: 160, since: 95, parents: [], love: 0, hate: 0, knows: 0, lesson: 0, wish: 'field', hurt: 0, ill: 0, had: -99, asked: 0, sulks: false, moved: 0, kept: false, held: 0, by: 0, dugTill: -1, leftBy: 0, warned: false, ...more,
});

/** A village of which the whole matter can be heard, by somebody without a habit. */
function open(ennui = 100): Life {
  const life = saved('v9-pastime-2');
  const s = village(life);
  Object.assign(life, { habits: [], ennui });
  Object.assign(s, { waits: '', choice: '', holder: 0, day: 100, story: 100, word: { who: 0, given: false, till: 999 }, bucket: noBucket(), grain: 900, fuel: 900 });
  s.people = [person(901, 'hungry', 'field'), person(902, 'gentle', 'field'), person(903, 'gentle', 'wood', { wish: 'hill' }), person(904, 'sings', 'wood', { wish: 'watch' }), person(905, 'counts', 'field')];
  for (let i = 0; i < 6; i++) quarrelled(s, s.people[0]!, s.people[1]!, 'the Field');
  Object.assign(s.bucket, { open: 99, before: 5 });
  return life;
}
const hear = (life: Life, parts = PARTS) => { for (let i = 0; i < parts; i++) life = does(life, 'hamlet', 'hear', { what: 'on' }); return life; };
const judged = (whose: Whose) => does(hear(open()), 'hamlet', 'judge', { whose });

test('a village and a table from before go on, and both dear things turn up in them', () => {
  const old = saved('v9-pastime-2');
  expect(village(old).bucket).toMatchObject({ open: 0, whose: '' });
  expect(village(old).bucket.n).toBeGreaterThanOrEqual(2);
  let life = old;
  for (let i = 0; i < 40 && village(life).bucket.open === 0; i++) life = does(watch(life, 60), 'hamlet', 'see');
  expect(village(life).bucket.open).toBeGreaterThan(0);
  const table = saved('v5-own');
  expect(road(table).nap).toBe(null);
  // Nobody asks for two such things at a time.
  Object.assign(village(table).bucket, { whose: 'nobody', open: 1, sides: [{ name: 'Oda', trait: 'why' }, { name: 'Osk', trait: 'sings' }] });
  expect(road(watch(table, 900, 'bazaar')).nap).toMatchObject({ over: '', put: false });
});

test('all of it takes what it was said to take, one more with every quarrel and never more than was said, and nobody begins what they could not hear to the end', () => {
  const life = open();
  const takes = whole(village(life));
  expect(takes).toBe(46);
  expect(hear({ ...life, ennui: takes - 1 }, 1).ennui).toBe(takes - 1);
  const all = hear({ ...life, ennui: takes });
  expect(all.ennui).toBe(0);
  expect(village(all).bucket.told).toBe(PARTS);
  // Whoever is halfway through pays no more for a quarrel meanwhile.
  const half = hear(life, 3);
  for (let i = 0; i < 90; i++) quarrelled(village(half), village(half).people[0]!, village(half).people[1]!, 'the Wood');
  expect(whole(village(half))).toBe(takes);
  for (let i = 0; i < 90; i++) quarrelled(village(life), village(life).people[0]!, village(life).people[1]!, 'the Wood');
  expect(whole(village(life))).toBe(MOST);
});

test('no habit spends what is put by for either, and to say no costs nothing', () => {
  const life = does(open(60), 'hamlet', 'listen', { what: 'bucket' });
  const s = village(life);
  expect(setBy(s)).toBe(46);
  s.asks = { who: 0, of: 0, day: 0, ever: true };
  s.dead = [{ id: 1, name: 'Ulf', at: 'field', trait: 'why', days: 20 }];
  life.pastimes.bazaar = undefined as never;
  delete (life.pastimes as Record<string, unknown>).bazaar;
  const told = (l: Life) => {
    l.habits = [{ id: 1, name: 'x', on: true, made: 0, when: { p: 'hamlet', key: 'thaw' }, ifs: [], dos: [{ p: 'hamlet', key: 'tell', args: { who: '@is-counts', of: '@last' } }], wear: [{ n: 0, base: 0, now: 0 }], heard: 0, done: 0, calls: [] }];
    village(l).day = 119;
    return watch(l, 60).ennui;
  };
  expect(told(structuredClone(life))).toBe(60);
  const later = does(life, 'hamlet', 'defer', { what: 'bucket' });
  expect(later.ennui).toBe(60);
  expect(told(structuredClone(later))).toBe(40);
});

test('whoever falls out with those whose bucket it is goes somewhere else, and the others ask for nothing any more', () => {
  const life = judged('first');
  const s = village(life);
  expect(s.bucket.sides.map((x) => x.trait)).toEqual(['hungry', 'gentle']);
  // 901 is hungry, and it is their bucket.
  Object.assign(s.people[0]!, { hate: 905 });
  Object.assign(s.people[4]!, { hate: 901 });
  s.people = [s.people[0]!, s.people[4]!, s.people[2]!];
  s.open = ['field', 'wood', 'hill'];
  const now = watch(life, 240);
  expect(now.story.counts['hamlet.gave-way']).toBeGreaterThan(0);
  expect(now.story.counts['hamlet.fight'] ?? 0).toBe(life.story.counts['hamlet.fight'] ?? 0);
  expect(village(now).people.find((p) => p.id === 903)).toMatchObject({ at: 'hill', asked: 0 });
  // Nor do two of their own.
  const own = structuredClone(life);
  village(own).people = [person(901, 'hungry', 'field', { hate: 906 }), person(906, 'hungry', 'field', { hate: 901, held: 999 }), person(905, 'counts', 'wood')];
  expect(watch(own, 240).story.counts['hamlet.fight'] ?? 0).toBe(life.story.counts['hamlet.fight'] ?? 0);
});

test('where it is nobody’s there is nothing left to fall out over', () => {
  const life = judged('nobody');
  const later = watch(life, 2400);
  for (const kind of ['hate', 'fight', 'feud']) expect(later.story.counts[`hamlet.${kind}`] ?? 0).toBe(life.story.counts[`hamlet.${kind}`] ?? 0);
  expect(village(later).people.every((p) => p.hate === 0)).toBe(true);
});

test('a bucket of one’s own does another thing at each place, for a hand and for a habit', () => {
  const life = judged('yours');
  expect(does(open(), 'hamlet', 'carry', { to: 'field' })).not.toBe(undefined);
  const at = (to: Place) => { const l = structuredClone(life); village(l).open = ['field', 'wood', 'chandlery', 'watch', 'hill', 'school', 'shrine', 'edge']; return does(l, 'hamlet', 'carry', { to }); };
  const crowd = (s: Hamlet) => { for (let i = 0; i < 9; i++) s.people.push(person(920 + i, 'counts', 'field')); return s; };
  expect(soilGoes(crowd(village(at('wood')))).day).toBeLessThan(0);
  expect(soilGoes(crowd(village(at('field')))).day).toBe(0);
  const eaten = (s: Hamlet) => { s.grain = 0; return outlook(s, 'grain').share; };
  expect(eaten(village(at('wood')))).toBeGreaterThan(eaten(village(at('hill'))));
  expect(village(at('edge')).bucket.at).toBe('');
  const drum = at('watch');
  Object.assign(village(drum), { grain: 310, day: 113 });
  village(drum).people.push(person(930, 'afraid', 'watch'));
  expect(watch(drum, 60).story.counts['hamlet.beaten']).toBe(1);
  expect(hamlet.deeds.carry!.because!(village(at('wood')), { to: 'wood' }, game.look(life, 'hamlet'))).toBe('it stood at the Wood already');
  expect(hamletView.became!(life, at('hill'), life.now)).toEqual(['Your bucket stands at the Hill, and is still yours. They have begun to fall out over a ladder.']);
});

/** A table with somebody at it who cannot sleep. */
function sleepless(ennui = 100): Life {
  const life = saved('v6-last-night');
  Object.assign(life, { habits: [], ennui });
  Object.assign(road(life), { waits: '', sitters: [], nap: { id: 900, name: 'Runa', road: 'hills', nights: 42, put: false, told: [], over: '', at: 0, soon: null, bench: '' } });
  return life;
}
const bored = (last: string, life = sleepless()) => { for (const what of [...TOPICS.slice(0, -1).map(([x]) => x.key), last]) life = does(life, 'bazaar', 'bore', { what }); return life; };

test('somebody who cannot sleep takes one ennui for each night, and says afterwards who comes next', () => {
  expect(bored('stopped', sleepless(41)).ennui).toBe(41);
  let life = bored('stopped');
  expect(life.ennui).toBe(58);
  let right = 0;
  for (let i = 0; i < 60; i++) {
    const { nap, guests } = road(life);
    const next = watch(life, 4, 'bazaar');
    const come = road(next).guests.filter((g) => !guests.some((x) => x.id === g.id));
    if (nap!.soon && come.length > 0) {
      // Nobody else is there before them, and they are as they were said to be.
      const it = come.find((g) => g.id === nap!.soon!.id);
      if (it) { right += 1; expect(it).toMatchObject({ has: nap!.soon.has, name: nap!.soon.name }); }
    }
    life = next;
    const [g] = road(life).guests;
    if (g && i % 4 === 0) life = does(life, 'bazaar', 'wave', { who: `g${g.id}` });
  }
  expect(right).toBeGreaterThan(3);
  expect(mumble(road(life))).toMatch(/^… .* …$/);
  expect(bazaarView.became!(life, life, 0)).toBe('Runa has slept the whole night through, under the table, and is still talking.');
});

test('or what the next one to sit down will come for, and they do', () => {
  let life = watch(bored('sat'), 20, 'bazaar');
  const { bench } = road(life).nap!;
  expect(bench).not.toBe('');
  expect(foreseen(road(life)).length).toBeGreaterThan(0);
  for (let i = 0; i < 300 && road(life).sitters.length === 0; i++) life = does(watch(life, 20, 'bazaar'), 'bazaar', 'look');
  expect(road(life).sitters.map((x) => x.key)).toContain(bench === 'pair' ? 'book' : bench);
});

test('whoever is on the way back is not kept from the table by whoever is spoken of', () => {
  let life = bored('stopped');
  const s = road(life);
  s.due = [1, 2, 3].map((i) => ({ id: 950 + i, name: `D${i}`, road: 'hills' as const, at: s.n, because: 'egg' as const, owes: '' as const, found: '' as const, pressed: false }));
  for (let i = 0; i < 60 && road(life).due.some((d) => d.id > 950 && d.id < 954); i++) {
    life = watch(life, 4, 'bazaar');
    const [g] = road(life).guests;
    if (g && i % 3 === 0) life = does(life, 'bazaar', 'wave', { who: `g${g.id}` });
  }
  expect(road(life).due.filter((d) => d.id > 950 && d.id < 954)).toEqual([]);
});

test('a habit wakes them and bores them again in one go, and leaves alone what is put by', () => {
  const life = bored('sat', sleepless(200));
  const habit = (id: number, key: string, deed: string, args: Args) => ({ id, name: deed, on: true, made: 0, when: { p: 'bazaar', key }, ifs: [], dos: [{ p: 'bazaar', key: deed, args }], wear: [{ n: 0, base: 0, now: 0 }], heard: 0, done: 0, calls: [] });
  life.habits = [habit(1, 'mumbles', 'rouse', { who: '@any' }), habit(2, 'wakeful', 'bore', { what: 'stopped' })];
  road(life).nap!.bench = '';
  // They have been there for a while: just after a night no habit uses any.
  life.past = [];
  const { ennui } = life;
  const now = watch(life, 8, 'bazaar');
  expect(now.story.counts['bazaar.asleep-stopped']).toBeGreaterThan(0);
  expect((ennui - now.ennui) % 40).toBe(0);
  const kept = structuredClone(life);
  kept.ennui = 60;
  Object.assign(village(kept).bucket, { open: 1, put: true, sides: [{ name: 'Oda', trait: 'why' }, { name: 'Osk', trait: 'sings' }] });
  expect(watch(kept, 8, 'bazaar').ennui).toBe(60);
});

test('whoever is woken has not slept for forty nights', () => {
  const life = does(bored('sat'), 'bazaar', 'rouse', { who: 'n900' });
  expect(road(life).nap).toMatchObject({ over: '', nights: 40, told: [] });
});
