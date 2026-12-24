import { readFileSync } from 'node:fs';
import { expect, test } from 'vitest';
import { createGame, fresh, type Witness } from '../src/core/game.ts';
import { read } from '../src/core/save.ts';
import type { Life } from '../src/core/types.ts';
import { hamlet, isSeen, lasting, tellsEye, YEAR, type Hamlet, type Person, type Place } from '../src/pastimes/hamlet/rules.ts';
import { remedies, shortAt } from '../src/pastimes/hamlet/short.ts';
import { because, noSince, weigh } from '../src/pastimes/hamlet/since.ts';
import { hamletView } from '../src/pastimes/hamlet/view.ts';
import { sayWanes } from '../src/pastimes/hamlet/wanes.ts';
import { pastimes } from '../src/pastimes/index.ts';
import { rooms } from '../src/rooms.ts';
import { twists } from '../src/twists/index.ts';

/** What pastime 2 says in time and before it is too late: whether the store lasts the winter, what they grow fewer of, and that nobody is lost under a finger. */

const game = createGame(pastimes, twists, rooms);
const saved = (name: string): Life => read(readFileSync(new URL(`./saves/${name}.json`, import.meta.url), 'utf8'), game.pastimes).life;
const village = (life: Life) => life.pastimes.hamlet!.s as Hamlet;
const day = (life: Life, at = 'hamlet'): Life => game.step(life, { do: 'pass', to: life.now + 20, here: true, at });
const deed = (life: Life, key: string, args = {}): Life => game.step(life, { do: 'deed', p: 'hamlet', key, args });
const one = (life: Life, id: number) => village(life).people.find((p) => p.id === id);
const of = (place: Place, n: number): Place[] => Array.from({ length: n }, () => place);

/** Grown people in the middle of their lives, on this day of the tenth year. */
function town(places: readonly Place[], on: number, over: Partial<Hamlet> = {}): Life {
  const life = structuredClone({ ...saved('v18-pastime-2'), habits: [], taken: [], ennui: 0 });
  const s = village(life);
  const like = s.people.find((p) => p.trait !== 'goat' && p.name !== s.soul)!;
  const today = YEAR * 9 + on;
  Object.assign(s, { day: today, grain: 800, fuel: 900, soil: 1000, open: ['field', 'wood', 'hill', 'school', 'edge'], lost: [], choice: '', waits: '', holder: 0, cough: 9999, holy: '', customs: ['lantern'], short: { grain: false, winter: false, fuel: false, heads: false, soil: false },
    without: { who: '', days: 0, hand: false, till: 0, by: 0, made: 0, ate: false }, word: { who: 0, given: false, till: 9999 }, asks: { who: 0, of: 0, day: 0, ever: false }, most: { n: places.length, day: today, left: 2 * YEAR, low: { n: places.length, day: today }, since: noSince() }, losses: [], laid: 1, undo: null, looked: 9, eyes: [],
    hunger: { ...s.hunger, why: '', weighed: true }, ...over });
  s.bucket = { ...s.bucket, open: 0, whose: '', at: '' };
  s.people = places.map((at, i): Person => ({ ...structuredClone(like), id: 1000 + i, name: `N${i}`, trait: 'counts', wish: 'field', at, born: today - 9 - (i % 5), till: today + 22, since: today - 5, parents: [], love: 0, hate: 0, knows: 32, lesson: 0, hurt: 0, ill: 0, sulks: false, asked: 0, moved: 0, kept: false, held: 0, by: 0 }));
  s.next = 2000;
  return life;
}

test('from autumn on the store is measured by the winter, and what is missing is what will be lacking', () => {
  // Six of them eat six sacks a day, and nobody brings anything in.
  const life = town([...of('hill', 3), ...of('school', 3)], 12, { grain: 380 });
  const s = village(life);
  expect(lasting({ ...s, day: YEAR * 9 + 11 }, 'grain')).toBeUndefined();
  // Eleven days are still to come before the snow goes, and there is enough for six of them and a bit. On a day on which there is less than all of them eat it is said that there is none, so that much has to be left.
  expect(lasting(s, 'grain')).toEqual({ short: 34, just: false });
  expect(lasting({ ...s, grain: 700 }, 'grain')).toEqual({ short: 2, just: false });
  expect(lasting({ ...s, grain: 760 }, 'grain')).toEqual({ short: 0, just: true });
  expect(lasting({ ...s, grain: 800 }, 'grain')).toEqual({ short: 0, just: false });
  const [says] = shortAt(s, 'field', 700, 0)!;
  expect(says).toContain('The winter eats 36 sacks');
  expect(says).toContain('34 short');
  // There is something to be done about it, and it can be seen to help.
  const [send] = remedies(s, 'field', 700, 0);
  expect(send).toMatchObject({ key: 'put', args: { to: 'field' } });
  expect(lasting(village(deed(life, 'put', send!.args)), 'grain')!.short).toBeLessThan(34);
  expect(hamletView.now!(life)).toContain('34 short of the winter');
  // And so it comes, when nobody does anything.
  let now = life;
  let bare = 0;
  for (let i = 0; i < 11; i++) { now = day(now); bare += Number(village(now).grain === 0); }
  expect(bare).toBeGreaterThan(3);
});

test('whoever is in hand does not die under the finger, and does once they are put down', () => {
  const life = town(of('wood', 6), 3);
  village(life).people[0]!.till = village(life).day + 1;
  let now = deed(life, 'eye', { who: 'p1000' });
  for (let i = 0; i < 5; i++) now = day(now);
  expect(one(now, 1000)).toBeDefined();
  // What they had put off is no day of theirs that would have to be told of.
  expect(one(now, 1000)!.due).toBe(village(life).day + 1);
  expect(one(day(deed(now, 'eye', { who: '' })), 1000)).toBeUndefined();
  // Nor when the player looks at something else.
  expect(one(day(now, 'ember'), 1000)).toBeUndefined();
});

test('whoever a hand has put somewhere is there for some days, however few they had left', () => {
  const life = town(of('wood', 6), 3);
  village(life).people[0]!.till = village(life).day + 1;
  let now = deed(life, 'put', { who: 'p1000', to: 'hill' });
  for (let i = 0; i < 2; i++) { now = day(now); expect(one(now, 1000), `day ${i + 1}`).toBeDefined(); }
  for (let i = 0; i < 2; i++) now = day(now);
  expect(one(now, 1000)).toBeUndefined();
});

test('with nobody there nobody is held back, and the night is the same as without it', () => {
  const life = town([...of('field', 5), ...of('wood', 5)], 3);
  const seen = deed(life, 'eye', { who: 'p1001' });
  expect(isSeen(village(seen), one(seen, 1001)!)).toBe(true);
  // From the moment on in which they go.
  const [with_, without] = [seen, life].map((x) => game.step(game.step(x, { do: 'leave' }), { do: 'pass', to: x.now + 28_800 }));
  expect(village(with_!)).toEqual(village(without!));
  // A page that lies open with somebody in hand and nobody before it does not say that anybody is there.
  const open = game.step(seen, { do: 'pass', to: seen.now + 20 });
  expect(village(open).eyes).toEqual([]);
  expect(tellsEye(open, 1001)).toBeUndefined();
  expect(tellsEye(day(open), 1001)).toBe(1001);
  expect(tellsEye(day(seen), 1001)).toBeUndefined();
  expect(tellsEye(day(seen), 0)).toBe(0);
});

test('something turns up on the post also at night, as soon as there is a word for it, and its story waits for somebody to hear it', () => {
  const night = (left: number) => {
    const life = town([...of('field', 6), ...of('wood', 4)], 3, { left, thing: false, gave: '', same: 0, way: 5, open: ['field', 'wood', 'edge'], waits: left > 0 ? '' : 'left-1' });
    const habit = fresh({ name: 'post', when: { p: 'hamlet', key: 'post' }, ifs: [], dos: [{ p: 'hamlet', key: 'leave-wood', args: {} }] }, 900, 0);
    let called = 0;
    const told: string[] = [];
    const witness: Witness = { call: (h) => { called += Number(h.id === 900); }, tale: (t) => { told.push(t.kind); } };
    const now = game.step({ ...life, habits: [habit], at: '', here: life.now - 60 }, { do: 'pass', to: life.now + 28_800 }, witness);
    return { called, now, told };
  };
  const { called, now, told } = night(1);
  expect(called).toBeGreaterThan(10);
  expect(village(now).left).toBe(1);
  expect(told).not.toContain('left-more');
  // A card that leaves the same each time loses somebody by it now and then, and not each time.
  expect(told.filter((x) => x === 'taken').length).toBeLessThan(called / 2);
  expect(night(0).called).toBe(0);
});

test('while they grow fewer the page says what of, and the answer of the player where that is the reason', () => {
  const s = village(town([...of('field', 1), ...of('hill', 8)], 3));
  Object.assign(s.most, { n: 15, day: s.day - 12, low: { n: 9, day: s.day - 1 } });
  const since = (x: object) => ({ ...s, most: { ...s.most, since: { ...noSince(), ...x } } });
  expect(because(since({ old: 6, lean: 11 }))).toBe('They died of old age, and on nearly every day there was no bread for a child.');
  expect(because(since({ old: 2, hungry: 4, lean: 7 }))).toBe('Hunger took four of the six who are gone, and on most days there was no bread for a child.');
  expect(because(since({ old: 6, lean: 1, hushed: 9 }))).toContain('you had said that there were too many of them');
  expect(because(since({ old: 5, born: 2 }))).toBe('They died of old age, and no two of them go home together.');
  expect(because({ ...since({ old: 5, born: 2 }), people: s.people.map((p, i) => ({ ...p, love: i < 2 ? 1001 - i : 0 })) })).toBe('They died of old age, and fewer were born.');
  // What helps is said with it: others who are getting fewer, and once those have come along it is the bread, which says by itself why there are fewer.
  expect(sayWanes(since({ old: 6, lean: 11 }), 700)).toMatch(/^Nine of them, and there were fifteen\. They died of old age, .* Somebody could go to the Edge and ask\.$/);
  expect(sayWanes({ ...since({ old: 6, lean: 11 }), kin: s.day }, 700)).toMatch(/^Nine of them, and there were fifteen\. (Nobody digs|\w+ digs?), and .* more in the Field/);
});

test('days on which nobody has a child for the sake of what the player has said are counted as those, and what came of it is said once after a year', () => {
  const life = town([...of('field', 1), ...of('hill', 8)], 3, { grain: 900 });
  const s = village(life);
  Object.assign(s, { most: { ...s.most, n: 12, day: s.day - 3 }, hunger: { ...s.hunger, why: 'mouths', since: s.day - YEAR, weighed: false } });
  const now = day(life);
  expect(village(now).most.since).toMatchObject({ hushed: 1, lean: 0 });
  const told = (x: Life) => x.lately.filter((t) => t.kind === 'why-worth').length;
  expect(told(now) - told(life)).toBe(1);
  expect(village(day(now)).hunger.weighed).toBe(true);
  expect(told(day(now))).toBe(told(now));
  // Half of the bread in winter is worth something, and it is said how much.
  expect(weigh({ ...s, hunger: { ...s.hunger, why: 'winter' }, people: village(town([...of('field', 3), ...of('hill', 6)], 3)).people }, 700)).toMatch(/fills \w+ bowls? more/);
});

test('what is told of one is right for one', () => {
  const says = (kind: string, d: Record<string, string | number>) => hamlet.tales[kind]!.say.map((x) => x(d)).join('\n');
  expect(says('why-went', { n: 'one', nth: 4 })).not.toMatch(/\bone(?: of them)? have\b/);
  expect(says('why-went', { n: 'three', nth: 4 })).toMatch(/three of them have/);
  // A number is no name, and nobody introduces it as one.
  expect(says('fewer', { n: 'nine', most: 'fifteen', year: 'the second year', bowls: 'three', nth: 1 })).toContain('and fill three.');
});

test('a village from before that was counted goes on as it was', () => {
  const old = JSON.parse(readFileSync(new URL('./saves/v18-pastime-2.json', import.meta.url), 'utf8')) as { life: Life };
  const [was, life] = [village(old.life), saved('v18-pastime-2')];
  expect([old.life.pastimes.hamlet!.v, life.pastimes.hamlet!.v]).toEqual([18, hamlet.v]);
  expect(village(life)).toMatchObject({ day: was.day, eyes: [], hunger: { why: 'hands', since: was.day, weighed: false }, most: { since: { old: was.most.since.old, hushed: 0 } } });
  let now = life;
  for (let i = 0; i < 30; i++) now = day(now);
  expect(village(now).day).toBe(was.day + 30);
});
