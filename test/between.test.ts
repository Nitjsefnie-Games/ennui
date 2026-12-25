import { readFileSync } from 'node:fs';
import { expect, test } from 'vitest';
import { createGame, fresh } from '../src/core/game.ts';
import { guess } from '../src/core/habits.ts';
import { read } from '../src/core/save.ts';
import type { HabitDraft, Life } from '../src/core/types.ts';
import { hamlet, whyNot, YEAR, type Hamlet, type Person, type Place, type Trait } from '../src/pastimes/hamlet/rules.ts';
import { between, lonely, sitting, ways } from '../src/pastimes/hamlet/between.ts';
import { noSince } from '../src/pastimes/hamlet/since.ts';
import { plight, weighsPlight } from '../src/pastimes/hamlet/plight.ts';
import { sayBowls, sends } from '../src/pastimes/hamlet/wanes.ts';
import { pastimes } from '../src/pastimes/index.ts';
import { rooms } from '../src/rooms.ts';
import { twists } from '../src/twists/index.ts';

/** What two people in pastime 2 have between them, and what can be done about it. */

const game = createGame(pastimes, twists, rooms);
const saved = (name: string): Life => read(readFileSync(new URL(`./saves/${name}.json`, import.meta.url), 'utf8'), game.pastimes).life;
const village = (life: Life) => life.pastimes.hamlet!.s as Hamlet;
const day = (life: Life): Life => game.step(life, { do: 'pass', to: life.now + 20, here: true, at: 'hamlet' });
const deed = (life: Life, key: string, args = {}): Life => game.step(life, { do: 'deed', p: 'hamlet', key, args });
const one = (life: Life, id: number): Person => village(life).people.find((p) => p.id === id)!;
const told = (life: Life, kind: string) => life.lately.filter((t) => t.kind === kind);

/** Grown people who all have nobody, in the spring of the tenth year, with bread for a child. There were more of them not long ago. */
function town(all: readonly (readonly [Place, Trait])[], over: Partial<Hamlet> = {}): Life {
  const life = structuredClone({ ...saved('v22-pastime-2'), habits: [], taken: [], ennui: 60 });
  const s = village(life);
  const like = s.people.find((p) => p.trait !== 'goat' && p.name !== s.soul)!;
  const today = YEAR * 9 + 3;
  const n = all.length;
  Object.assign(s, { day: today, grain: 800, fuel: 800, soil: 1000, open: ['field', 'wood', 'chandlery', 'watch', 'hill', 'school', 'edge'], lost: [], choice: '', waits: '', holder: 0, cough: 9999, holy: '', customs: ['lantern'], kin: today,
    short: { grain: false, winter: false, fuel: false, heads: false, soil: false }, without: { who: '', days: 0, hand: false, till: 0, by: 0, made: 0, ate: false }, word: { who: 0, given: false, till: 9999 }, asks: { who: 0, of: 0, day: 0, ever: false },
    most: { n: n * 2, day: today - 12, left: 2 * YEAR, low: { n, day: today - 1 }, since: noSince() }, losses: [], laid: 1, undo: null, looked: 9, ...over });
  s.bucket = { ...s.bucket, open: 0, whose: '', at: '' };
  s.people = all.map(([at, trait], i): Person => ({ ...structuredClone(like), id: 1000 + i, name: `N${i}`, trait, wish: 'field', at, born: today - 9 - (i % 5), till: today + 22, since: today - 5, parents: [], love: 0, hate: 0, knows: 32, lesson: 0, hurt: 0, ill: 0, sulks: false, asked: 0, moved: 0, kept: false, held: 0, by: 0 }));
  s.next = 2000;
  return life;
}
/** One at the Wood, and one in the Field who would take to them and stands there among children of their own, so that nobody meets anybody by chance. */
function apart(over: Partial<Hamlet> = {}): Life {
  const life = town([['wood', 'counts'], ['field', 'sings'], ['field', 'counts'], ['field', 'counts'], ['field', 'counts'], ['field', 'counts']], over);
  for (const p of village(life).people.slice(2)) p.parents = [1001];
  return life;
}

test('where there is bread for a child the page names two who go home alone, and what is between them, and there is more than one thing to press', () => {
  const life = apart();
  const s = village(life);
  const [a, b] = lonely(s)!;
  weighsPlight(s, 700, true);
  expect(plight(s)).toMatchObject({ why: `There are no couples, and ${a.name} and ${b.name} go home alone.`, done: false, two: [a, b] });
  const said = between(s, one(life, 1000), one(life, 1001));
  expect(said).toMatch(/N0.*N1/);
  expect(said).toContain('N0 is at the Wood all day, and N1 at the Field.');
  expect(sends(s, 700, 60).map((x) => x.key)).toEqual(expect.arrayContaining(['candle', 'put']));
  // While that is what they lack most, nothing else is advised beside it.
  expect(sends(s, 700, 60).some((x) => x.args.to === 'field')).toBe(false);
  expect(sayBowls(s, 700)).toMatch(/^Now /);
  // Without bread for one it is the bread that they lack.
  expect(lonely({ ...s, grain: 0 })).toBeUndefined();
  // Nothing is offered for two who would fall out.
  expect(ways(s, one(life, 1000), one(life, 1002), 700, 60)).toEqual([]);
  expect(between(s, one(life, 1000), one(life, 1002))).toMatch(/Two of a kind/);
});

test('what came of it is said of those two, and not before it is so', () => {
  let life = apart();
  weighsPlight(village(life), 700, true);
  // Beside each other they are no couple yet, and a candle makes them one tonight.
  const put = ways(village(life), one(life, 1000), one(life, 1001), 700, 60).find((x) => x.key === 'put')!;
  expect(plight(village(deed(life, 'put', put.args)))!.why).toMatch(/^N\d and N\d stand beside each other now\. That takes a day or two\.$/);
  life = deed(life, 'candle', { who: 'p1000', with: 'p1001' });
  expect(plight(village(life))!.why).toBe('Two more of them go home together now.');
  life = day(life);
  expect(village(life).people.filter((p) => p.parents.includes(1000))).toHaveLength(1);
  expect(plight(village(life))!.why).toMatch(/^Since then one was born(, and one came)?\.$/);
});

test('an evening with a candle takes ennui, ends what is between them, and there is a child on the next day', () => {
  let life = apart();
  Object.assign(one(life, 1000), { hate: 1002 });
  Object.assign(one(life, 1002), { hate: 1000 });
  expect(between(village(life), one(life, 1000), one(life, 1001))).toContain('N0 is busy not speaking to N2');
  life = deed(life, 'candle', { who: 'p1000', with: 'p1001' });
  expect(life.ennui).toBe(50);
  expect([one(life, 1000).love, one(life, 1001).love, one(life, 1000).hate, one(life, 1002).hate]).toEqual([1001, 1000, 0, 0]);
  expect(told(life, 'candle')).toHaveLength(1);
  // The next one in the same year is duller, and in the year after that it is as it was.
  expect([sitting(village(life)), sitting({ ...village(life), day: village(life).day + YEAR })]).toEqual([15, 10]);
  life = day(life);
  expect(village(life).people.filter((p) => p.parents.includes(1000) && p.parents.includes(1001))).toHaveLength(1);
  expect(village(life).courts!.wait).toEqual([]);
});

test('a child waits until there is bread for one, and nobody pays for that without knowing it', () => {
  let life = apart({ grain: 0, soil: 100 });
  expect(ways(village(life), one(life, 1000), one(life, 1001), 700, 60)[0]!.guess).toMatch(/A child waits for bread, for/);
  life = day(deed(life, 'candle', { who: 'p1000', with: 'p1001' }));
  expect(village(life).courts!.wait).toEqual([1000]);
  village(life).grain = 900;
  life = day(life);
  expect(village(life).courts!.wait).toEqual([]);
  expect(village(life).people.some((p) => p.parents.includes(1000))).toBe(true);
  // Those who had a candle before them come first, one child a day.
  life = deed(apart(), 'candle', { who: 'p1000', with: 'p1001' });
  Object.assign(one(life, 1002), { parents: [] });
  Object.assign(one(life, 1003), { parents: [], trait: 'sings' });
  expect(ways(village(life), one(life, 1002), one(life, 1003), 700, 60)[0]!.guess).toContain('others who come first: it would be there in two days');
  // Of two of whom one is dead nothing is waited for any more. Nobody else has died lately, so nobody has to wait for that.
  life = day(deed(apart({ grain: 0, soil: 100 }), 'candle', { who: 'p1000', with: 'p1001' }));
  one(life, 1001).till = village(life).day;
  village(life).dead = [];
  expect(village(day(day(life))).courts!.wait).toEqual([]);
});

test('whoever has too little ennui, or nobody to hold it for, holds no candle', () => {
  const life = { ...apart(), ennui: 9 };
  expect(deed(life, 'candle', { who: 'p1000', with: 'p1001' })).toBe(life);
  expect(ways(village(life), one(life, 1000), one(life, 1001), 700, 9)[0]!.say).toContain('10 ennui, and you have 9');
  // What the page offers there it offers elsewhere as well, to whoever can pay for it.
  const eased = (ennui: number) => hamlet.fares!.eases!(village(life), 'field', game.look({ ...life, ennui }, 'hamlet'));
  expect([eased(9), eased(10)].map((all) => all.some((x) => x.key === 'candle'))).toEqual([false, true]);
  expect(eased(9).find((x) => x.args.to?.startsWith('@by-'))!.done).toMatch(/^N\d has gone to the (Field|Wood)\.$/);
  const rich = apart();
  expect(deed(rich, 'candle', { who: 'p1000', with: 'p1002' })).toBe(rich);
});

test('two who are put beside each other come to it within three days, and it costs nothing', () => {
  let life = apart();
  const [, put] = ways(village(life), one(life, 1000), one(life, 1001), 700, 60);
  expect(put!.key).toBe('put');
  life = deed(life, put!.key, put!.args);
  expect(one(life, 1000).at).toBe(one(life, 1001).at);
  for (let i = 0; i < 3 && one(life, 1000).love === 0; i++) life = day(life);
  expect(one(life, 1000).love).toBe(1001);
  expect(told(life, 'beside-love').length + told(life, 'love').length).toBeGreaterThan(0);
  // Put back as they were nothing is left of it.
  const back = deed(deed(apart(), put!.key, put!.args), 'undo', { who: 'p1000' });
  expect('beside' in one(back, 1000)).toBe(false);
});

test('a habit does both by the same rules', () => {
  const having = (life: Life, draft: HabitDraft): Life => ({ ...life, habits: [fresh(draft, life.nextHabit, life.now)], nextHabit: life.nextHabit + 1 });
  const on = (dos: HabitDraft['dos']): HabitDraft => ({ name: 'x', when: { p: 'hamlet', key: 'thaw' }, ifs: [], dos });
  // Somebody has put two of them beside each other by hand, and there is a word for it from then on.
  let life = apart();
  const words = (l: Life) => hamlet.deeds.put!.slots![1]!.options(village(l), true).map((x) => x.value);
  expect(words(life)).not.toContain('@match');
  life = deed(life, 'put', { who: 'p1000', to: '@by-p1001' });
  expect(words(life)).toContain('@match');
  expect(guess(life, hamlet as never, 'put')!.dos[0]!.args.to).toBe('@match');
  // Nobody is put beside anybody who is busy with a grudge: they would not come to it.
  Object.assign(one(life, 1000), { at: 'wood', hate: 1002 });
  const where = (l: Life) => hamlet.deeds.put!.can(village(l), { who: 'p1001', to: '@match' }, game.look(l, 'hamlet'));
  expect([where(life), where(apart())]).toEqual([false, true]);
  const eve = (l: Life) => { village(l).day = YEAR * 10 - 1; return l; };
  let beside = eve(having(apart(), on([{ p: 'hamlet', key: 'put', args: { who: '@is-sings', to: '@match' } }])));
  beside = day(beside);
  expect(one(beside, 1001)).toMatchObject({ at: 'wood', beside: 1000 });
  let candle = eve(having(apart(), on([{ p: 'hamlet', key: 'candle', args: { who: '@is-sings' } }])));
  candle = day(candle);
  expect(one(candle, 1001).love).not.toBe(0);
  expect(candle.ennui).toBeLessThan(60);
  // What a hand has done for two of them is done for whoever there is by the habit that comes of it, also once those two are dead.
  const made = guess(deed(apart(), 'candle', { who: 'p1001', with: 'p1000' }), hamlet as never, 'candle')!;
  let later = eve(having(apart(), { ...made, when: { p: 'hamlet', key: 'thaw' }, dos: [{ ...made.dos[0]!, args: { ...made.dos[0]!.args, who: '@is-sings' } }] }));
  one(later, 1000).trait = 'goat';
  Object.assign(one(later, 1002), { parents: [] });
  later = day(later);
  expect(one(later, 1001).love).toBe(1002);
});

test('a save from before there were such evenings goes on', () => {
  const old = saved('v25-first-morning');
  expect('courts' in village(old)).toBe(false);
  expect(() => day(day(old))).not.toThrow();
});

test('the Edge says beforehand that it is a journey, and what somebody who will not go is waiting for', () => {
  const life = apart();
  const s = village(life);
  const costs = (to: string) => hamlet.deeds.put!.costs!(s, { who: '@it', to }, game.look(life, 'hamlet'));
  expect(costs('edge')).toMatch(/^four days each time, .*nobody can call them back/);
  expect(costs('field')).toBeUndefined();
  const soul = { ...one(life, 1000), name: s.soul };
  const at = (over: Partial<Hamlet>, lives = 0) => whyNot({ ...s, memory: { ...s.memory, lives, asking: false }, ...over }, soul, 'edge');
  expect(at({ way: 0 })).toMatch(/not yet\. Somebody else has to go and look first/);
  expect(at({ way: 2 })).toMatch(/not yet\. Nobody has got as far as that light/);
  expect(at({ way: 9 })).toMatch(/not yet\. Not in this life/);
  expect(at({ way: 9 }, 1)).toMatch(/not yet\. They mean to come back/);
});
