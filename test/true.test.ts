import { readFileSync } from 'node:fs';
import { expect, test } from 'vitest';
import { sayTale } from '../src/core/chronicle.ts';
import { createGame, fresh } from '../src/core/game.ts';
import { read } from '../src/core/save.ts';
import type { Life, Tale } from '../src/core/types.ts';
import { GOODS, QUALITIES, QUALITY_IS } from '../src/pastimes/bazaar/goods.ts';
import type { Bazaar } from '../src/pastimes/bazaar/rules.ts';
import { about } from '../src/pastimes/bazaar/view.ts';
import { lately, takenAway } from '../src/pastimes/hamlet/moved.ts';
import { PLACE_SAY, season, TRAITS, twinOf, type Dead, type Hamlet, type Person, type Trait } from '../src/pastimes/hamlet/rules.ts';
import { is, was } from '../src/pastimes/hamlet/view.ts';
import { pastimes } from '../src/pastimes/index.ts';
import { rooms } from '../src/rooms.ts';
import { twists } from '../src/twists/index.ts';
import { sayTook } from '../src/ui/took.ts';
import { doneBy, withName } from '../src/ui/words.ts';
import { introduced } from '../src/ui/why.ts';
import { doesAt } from '../src/pastimes/cat.ts';
import { catOf } from '../src/twists/cat.ts';
import { isOver } from '../src/ui/large.ts';

/** What the page says is so, in every state in which it can be said. */

const game = createGame(pastimes, twists, rooms);
const saved = (name = 'v10-pastime-2'): Life => structuredClone(read(readFileSync(new URL(`./saves/${name}.json`, import.meta.url), 'utf8'), game.pastimes).life);
const village = (life: Life) => life.pastimes.hamlet!.s as Hamlet;
const hamlet = pastimes.find((p) => p.id === 'hamlet');
const passes = (life: Life, days = 1): Life => game.step(life, { do: 'pass', to: life.now + 20 * days, here: true, at: 'hamlet' });
const does = (life: Life, key: string, args = {}): Life => { const next = game.step(life, { do: 'deed', p: 'hamlet', key, args }); expect(next, key).not.toBe(life); return next; };

test('whoever is introduced in a line about somewhere else is introduced once and in words that fit together, in every telling there is', () => {
  const NAMES = ['Ibb', 'Oda', 'Kit', 'Zeb'];
  let n = 0;
  for (const { id, tales } of pastimes) for (const [kind, { say }] of Object.entries(tales)) for (const [way] of say.entries()) for (const at of [0, 1]) {
    const d = Object.fromEntries(['who', 'of', 'a', 'b', 'with', 'guest', 'from', 'x', 'w', 'o', 'by', 'name', 'to'].map((k, i) => [k, NAMES[i % NAMES.length]!]));
    const tale: Tale = { at, p: id, kind, d: { ...d, nth: 9 }, way, w: 5, h: 0, card: 0 };
    const said = introduced(tale, sayTale(tale, game.pastimes));
    expect(said, `${id}.${kind} ${way}`).not.toMatch(/\b(an?|the|another|other|this|that|same|no|every|old|late) (a certain|somebody called)/i);
    n += Number(/a certain|somebody called/i.test(said));
  }
  expect(n).toBeGreaterThan(500);
  expect(introduced({ at: 0, d: { who: 'Ibb' } } as unknown as Tale, 'Another Ibb. The same way of standing.')).toBe('Another Ibb. The same way of standing.');
});

/** A village with twins in it who know nothing, and nobody who does anything by habit. */
function twins(): { life: Life; a: Person; b: Person } {
  const life: Life = { ...saved(), habits: [], ennui: 999 };
  const s = village(life);
  const [a, b] = s.people.filter((p) => p.trait !== 'goat' && p.name !== s.soul && s.day - p.born > 5) as [Person, Person];
  for (const p of [a, b]) Object.assign(p, { trait: 'gentle', wish: 'hill', knows: 0, lesson: 0, till: s.day + 20, hurt: 0, ill: 0, love: 0, hate: 0, sulks: false, stories: [] });
  Object.assign(s, { pair: [a.id, b.id], choice: '', waits: '', word: { who: 0, given: false, till: s.day + 99 } });
  Object.assign(s.asks, { ever: true });
  return { life, a, b };
}
const both = (life: Life) => village(life).pair.map((id) => village(life).people.find((p) => p.id === id)!);

test('what one of two who are alike comes to know the other knows as well, however it came about, and they stay alike', () => {
  const ways: Readonly<Record<string, (life: Life) => Life>> = {
    // Told about somebody, with all that they knew.
    word(life) {
      const s = village(life);
      s.dead.unshift({ id: 9000, name: 'Pell', at: 'hill', trait: 'why', days: 20, knows: 5 });
      s.word = { who: 9000, given: true, till: s.day + 20 };
      return does(life, 'tell', { who: `p${s.pair[0]}`, of: 'p9000' });
    },
    // Told about somebody, and no more than that.
    told(life) {
      village(life).dead.unshift({ id: 9001, name: 'Osk', at: 'hill', trait: 'sings', days: 20 });
      return does(life, 'tell', { who: `p${village(life).pair[0]}`, of: 'p9001' });
    },
    // Taught by somebody beside them.
    taught(life) {
      const s = village(life);
      const [p] = both(life);
      Object.assign(p!, { at: 'wood', lesson: 11, since: s.day - 9 });
      Object.assign(s.people.find((x) => !s.pair.includes(x.id) && x.trait !== 'goat')!, { at: 'wood', knows: 1, hurt: 0, ill: 0, till: s.day + 20 });
      return passes(life);
    },
    // Read off a stone.
    read(life) {
      const s = village(life);
      if (!s.open.includes('hill')) s.open.push('hill');
      for (const p of s.people) Object.assign(p, { knows: 0, ...(p.at === 'hill' && { at: 'field' }) });
      s.lost = ['letters'];
      Object.assign(both(life)[1]!, { at: 'hill', lesson: 7, stone: 'letters', meant: true });
      return passes(life);
    },
    // Asked for on a day with a name, of somebody beside them.
    asked(life) {
      const s = village(life);
      for (const p of s.people) p.knows = 0;
      Object.assign(both(life)[1]!, { at: 'wood' });
      Object.assign(both(life)[0]!, { at: 'field' });
      Object.assign(s.people.find((x) => !s.pair.includes(x.id) && x.trait !== 'goat')!, { at: 'wood', knows: 1, hurt: 0, ill: 0, till: s.day + 20 });
      s.calendar.days = [{ who: 'Isolde', trait: 'why', on: (s.day + 1) % 24, n: 0 }];
      return passes(life);
    },
    // Come up with by themselves.
    found(life) {
      const s = village(life);
      for (const p of s.people) p.knows = 0;
      Object.assign(s.found, { graves: 1 });
      s.brewing = { graves: 5 };
      Object.assign(both(life)[0]!, { at: 'field' });
      return passes(life);
    },
  };
  for (const [name, way] of Object.entries(ways)) {
    const start = twins().life;
    const next = way(start);
    const [a, b] = both(next);
    expect([a!.knows, a!.trait], name).toEqual([b!.knows, b!.trait]);
    expect(a!.knows !== 0 || a!.trait !== 'gentle', name).toBe(true);
    // Somebody says so.
    expect(next.lately.filter((t) => t.at >= start.now && t.kind.startsWith('twin')).length, name).toBe(1);
  }
});

test('of an evening no two sentences contradict each other, whatever anybody is like', () => {
  const { life, a, b } = twins();
  const s = village(life);
  const kinds = TRAITS.filter((t) => t !== 'goat' && t !== 'looks');
  let n = 0;
  for (const pair of [s.pair, []]) for (const mine of kinds) for (const theirs of kinds) for (const other of ['', ...kinds] as (Trait | '')[]) {
    // Everybody else there is is a goat, but for one.
    s.pair = pair;
    s.people = [a, b, ...s.people.filter((p) => p.trait === 'goat').slice(0, 1)];
    Object.assign(a, { trait: mine });
    Object.assign(b, { trait: pair.length > 0 ? mine : other || 'looks' });
    const d: Dead = { id: 9000, name: 'Isolde', at: 'hill', trait: theirs, days: 20 };
    const text = `${was(s, d, a)} ${is(s, a, d)}`;
    const like = [a, b].filter((p) => p.trait === theirs);
    if (/Nobody is like that now/.test(text)) expect(like, text).toEqual([]);
    if (/Nobody but (\S+) is like that/.test(text)) expect(like, text).toEqual([a]);
    if (/and nobody else is like that/.test(text)) expect(b.trait, text).not.toBe(a.trait);
    if (twinOf(s, a) && theirs !== mine) expect(text).toContain(`So would ${b.name}`);
    n += like.length;
  }
  expect(n).toBeGreaterThan(100);
});

test('what grows does not come in the snow, nor is anybody asked about it there', () => {
  let bees = 0;
  for (let seed = 1; seed <= 12; seed++) {
    let life: Life = { ...saved(), seed, habits: [] };
    const s = village(life);
    // All the others have been, so this is the one that comes, whenever it does.
    Object.assign(s, { odd: ['elder', 'flood', 'stone', 'theatre', 'twins', 'choir', 'beloved', 'statue', 'goat'], choice: '', waits: seed % 3 === 0 ? 'bees' : '', day: s.day + seed * 2, news: s.story - 20 });
    for (let i = 0; i < 40; i++) {
      life = passes(life);
      const now = village(life);
      if (now.choice === 'bees') { bees += 1; expect(season(now.day), `day ${now.day % 24}`).toBeLessThan(3); }
      for (const t of life.lately) if (t.at > life.now - 20 && t.kind === 'odd-bees') expect(now.day % 24).toBeLessThan(10);
    }
  }
  expect(bees).toBeGreaterThan(0);
});

test('a cradle that stayed empty says why, and it is so', () => {
  const seen = new Set<string>();
  for (const how of ['alone', 'widowed', 'full'] as const) {
    let life: Life = { ...saved(), habits: [] };
    const s = village(life);
    const [p, q] = s.people.filter((x) => x.trait !== 'goat' && x.name !== s.soul && s.day - x.born > 5) as [Person, Person];
    for (const x of s.people) Object.assign(x, { love: 0, till: s.day + 60 });
    Object.assign(s, { day: s.day - (s.day % 24) + 47, grain: 1000, fuel: 800, choice: '', waits: '', cradle: { made: true, who: p.id, idle: false } });
    for (const x of s.people) x.till = s.day + 20;
    if (how === 'widowed') s.dead.unshift({ id: 9000, name: 'Osk', at: 'wood', trait: 'sings', days: 20, love: p.id, day: s.day - 2 });
    if (how === 'full') {
      [p.love, q.love] = [q.id, p.id];
      while (s.people.length < 20) s.people.push({ ...structuredClone(q), id: s.next++, name: `Extra${s.next}`, love: 0 });
    }
    life = passes(life);
    const tale = life.lately.findLast((t) => t.kind === 'cradle-none');
    expect(tale, how).toBeDefined();
    for (const [way] of hamlet!.tales['cradle-none']!.say.entries()) {
      const text = sayTale({ ...tale!, way }, game.pastimes);
      expect(text).toMatch({ alone: new RegExp(`${p.name} has nobody to go home with`), widowed: /Osk was gone before the snow was/, full: /twenty of them, and there was nowhere to put one more/ }[how]);
      seen.add(text);
    }
    // One from before that was written down says what it said.
    expect(hamlet!.tales['cradle-none']!.say[0]!({ who: 'Orrin' })).not.toMatch(/undefined/);
  }
  expect(seen.size).toBe(6);
});

/** Somebody whom a hand has put at the School, and a habit that is about to put them elsewhere. */
function undone(): { life: Life; id: number; who: string } {
  const life = saved();
  const s = village(life);
  const p = s.people.find((x) => x.trait !== 'goat' && x.name !== s.soul && s.day - x.born > 5 && x.at !== 'edge')!;
  Object.assign(p, { at: 'field', kept: true, held: 0, hurt: 0, ill: 0, sulks: false, trait: 'thrifty', moved: 0, till: s.day + 20, wish: 'field', by: 0 });
  Object.assign(s, { choice: '', waits: '' });
  life.habits = [fresh({ name: 'Put someone who throws nothing away at the Wood', when: { p: 'hamlet', key: 'grown' }, ifs: [], dos: [{ p: 'hamlet', key: 'put', args: { who: '@is-thrifty', to: 'wood' } }] }, 900, 0)];
  // Somebody has just come, and calls it.
  for (const x of s.people) if (x !== p && x.trait === 'thrifty') x.trait = 'gentle';
  s.people.push({ ...structuredClone(p), id: s.next++, name: 'Newcomer', at: '', kept: false, trait: 'counts', born: s.day - 3 });
  return { life: passes({ ...life, nextHabit: 901 }), id: p.id, who: p.name };
}

test('whoever moved somebody is named in the words that it had then, also once it is rewritten or forgotten', () => {
  const { life, id } = undone();
  const last = (x: Life) => x.hands.all.findLast((t) => t.what === `p${id}`)!;
  expect(last(life)).toMatchObject({ by: 900, say: 'put them at the Wood' });
  const then = doneBy(game, life, last(life)).name;
  expect(then).toMatch(/^“Put someone who throws nothing away at the Wood”$/);
  const [h] = life.habits;
  const written = game.step({ ...life, now: life.now + 1, ennui: 50 }, { do: 'write', habit: { ...h!, dos: [{ p: 'hamlet', key: 'put', args: { who: '@pupil', to: 'edge' } }] } });
  expect(doneBy(game, written, last(written)).name).toBe(`${then}, as you had it then,`);
  // And once more: it is still the first that did it.
  const again = game.step({ ...written, now: written.now + 9, ennui: 50 }, { do: 'write', habit: { ...written.habits[0]!, dos: [{ p: 'hamlet', key: 'put', args: { who: '@oldest', to: 'field' } }] } });
  expect(doneBy(game, again, last(again)).name).toBe(`${then}, as you had it then,`);
  const gone = game.step(life, { do: 'forget', id: 900 });
  expect(doneBy(game, gone, last(gone)).name).toBe(`${then}, which you have forgotten since,`);
  // A save from before that knows only that it was another one.
  const { as: _, ...old } = last(written);
  expect(doneBy(game, written, old).name).toBe('A habit of yours, as it was before you rewrote it,');
  // The same goes for what one has used up.
  const spent = { at: life.now, n: 14, what: 'to tell Lorn about Marl', by: 900 };
  const rich = game.step({ ...life, ennui: 50, spent: [spent] }, { do: 'write', habit: { ...h!, dos: [{ p: 'hamlet', key: 'put', args: { who: '@pupil', to: 'edge' } }] } });
  expect(sayTook(game, rich, rich.spent).text).toBe(`${then}, as you had it then, took 14 ennui to tell Lorn about Marl.`);
});

test('where a habit has taken somebody away from where a hand had put them it is never only called a habit where its name could stand', () => {
  const { life, id, who } = undone();
  const s = village(life);
  expect(takenAway(s, false)).toMatchObject([{ p: { id }, from: 'field', to: 'wood' }]);
  expect(lately(s, false)).toContain(`You had put ${who} at ${PLACE_SAY.field}, and a habit has moved them to the Wood.`);
  // Of several each has its own.
  const other = s.people.find((p) => p.id !== id && p.at !== '' && p.at !== 'edge' && p.trait !== 'goat')!;
  s.just.moved.push({ who: other.name, to: other.at as 'field', from: other.at === 'hill' ? 'wood' : 'hill' });
  other.kept = false;
  const said = lately(s, false, undefined, (p) => `“${p.name}’s” put them there.`, true);
  expect(said).toContain(`You had put ${who} at ${PLACE_SAY.field}. “${who}’s” put them there.`);
  expect(said).toMatch(new RegExp(`You had put ${other.name} at [^.]*\\.$`));
  for (const x of [who, other.name]) expect(said).not.toMatch(new RegExp(`${x}[^.]* out of habit`));
  for (const d of [{ ill: 1 }, { foe: 'Kit' }] as Tale['d'][]) for (const say of hamlet!.tales.torn!.say) expect(withName(say({ who: 'Orrin', from: 'the School', to: 'the Wood', ...d }), '“X”')).toMatch(/“X” has moved them to the Wood/);
});

test('what a thing on the table has been told to be stands on it, on both that are taken for it, and nowhere else', () => {
  const life = saved('v4-finished');
  const s = life.pastimes.bazaar!.s as Bazaar;
  s.signs.up = [];
  for (const as of QUALITIES) {
    s.fame = { kind: 'ring', as, also: 'candle', age: 0, step: 1 };
    for (const kind of ['ring', 'candle', 'egg'] as const) {
      const says = about(s, kind);
      const own = GOODS[kind].is.includes(as);
      expect(/heard your story/.test(says), `${kind} ${as}`).toBe(!own && kind !== 'egg');
      if (!own && kind !== 'egg') expect(says).toContain(`And ${QUALITY_IS[as]}:`);
    }
  }
});

const over = (life: Life, t: Tale): boolean => isOver(t, game.pastimes.get(t.p)!, life.pastimes[t.p]!.s);

test('what is said of the end of a winter goes with that spring, and does not come back with the next', () => {
  let life: Life = { ...saved(), habits: [] };
  const s = village(life);
  const [p, q] = s.people.filter((x) => x.trait !== 'goat' && x.name !== s.soul && s.day - x.born > 5) as [Person, Person];
  for (const x of s.people) Object.assign(x, { love: 0, till: s.day + 90 });
  [p.love, q.love] = [q.id, p.id];
  Object.assign(s, { day: s.day - (s.day % 24) + 47, grain: 9000, fuel: 9000, choice: '', waits: '', cradle: { made: true, who: p.id, idle: false } });
  life = passes(life);
  const born = life.lately.findLast((t) => t.kind === 'cradle-born')!;
  const none: Tale = { ...born, kind: 'cradle-none', d: { who: p.name, day: village(life).day } };
  for (const t of [born, none]) {
    expect(over(life, t), t.kind).toBe(false);
    const on = (days: number): Life => { const next = structuredClone(life); village(next).day += days; return next; };
    for (const days of [6, 12, 23, 24, 26]) expect(over(on(days), t), `${t.kind}, ${days} days later`).toBe(true);
  }
});

test('a day with a name says what that day has changed, and is over with it', () => {
  for (const [trait, busy, idle] of [['gentle', /Two who could not stand each other/, /on good terms already/], ['why', /Some of them know more/, /Nobody knows any more/], ['restless', /find out who is where/, /back where they had been/]] as const) for (const still of [false, true]) {
    let life: Life = { ...saved(), habits: [] };
    const s = village(life);
    Object.assign(s, { choice: '', waits: '', open: ['field', 'wood', 'hill'] });
    s.people.forEach((p, i) => Object.assign(p, { at: still ? 'field' : ['field', 'wood'][i % 2], wish: still ? 'field' : 'hill', knows: still ? 0 : i, hate: 0, love: 0, hurt: 0, ill: 0, sulks: false, held: 0, till: s.day + 40, born: s.day - 20 }));
    const [a, b] = s.people.filter((p) => p.trait !== 'goat') as [Person, Person];
    if (!still) [a.hate, b.hate] = [b.id, a.id];
    s.calendar.days = [{ who: 'Isolde', trait, on: (s.day + 1) % 24, n: 0 }];
    life = passes(life);
    const t = life.lately.findLast((x) => x.kind === `day-${trait}`)!;
    expect(sayTale(t, game.pastimes), trait).toMatch(still ? idle : busy);
    expect(over(life, t)).toBe(false);
    village(life).day += 1;
    expect(over(life, t)).toBe(true);
  }
});

test('what is said of somebody on the bench, or on a day that was lent to them, is so of them now', () => {
  const life = saved();
  const s = village(life);
  const [a, b] = s.people.filter((p) => p.trait !== 'goat') as [Person, Person];
  s.bench = { made: 1, at: 'wood' };
  Object.assign(a, { at: 'wood', hate: b.id });
  Object.assign(b, { at: 'wood', hate: a.id });
  const t = (kind: string, d: Tale['d']): Tale => ({ at: 0, p: 'hamlet', kind, d, w: 4, h: 0, card: 0 });
  const [old, apart, on] = [t('bench-old', { who: a.name }), t('bench-apart', { a: a.name, b: b.name }), t('days-on', { who: a.name, of: b.name })];
  expect([over(life, old), over(life, apart)]).toEqual([false, false]);
  a.hate = 0;
  expect([over(life, old), over(life, apart)]).toEqual([false, true]);
  Object.assign(a, { at: 'field', hate: b.id });
  expect([over(life, old), over(life, apart)]).toEqual([true, true]);
  // The day that they would have died on, some days after it, and before that of the next ones.
  for (const [due, gone] of [[0, false], [-2, false], [-3, true], [5, true]] as const) {
    s.loans = [{ who: a.id, of: b.id, name: a.name, from: b.name, due: s.day + due }];
    expect(over(life, on), `${due}`).toBe(gone);
  }
});

test('a letter is counted among those that nobody has opened only where that is so', () => {
  const ember = pastimes.find((p) => p.id === 'ember')!;
  expect(ember.tales['letter-left']!.say[0]!({})).toMatch(/two that you have not opened/);
  expect(ember.tales['letter-left']!.say[0]!({ burnt: 1 })).not.toMatch(/two/);
  expect(ember.tales['box-letter']!.say[0]!({})).toMatch(/nothing left in the box but a letter/);
  expect(ember.tales['box-letter']!.say[0]!({ read: 1 })).not.toMatch(/letter/);
});

test('the cat is only said to lie where it lies, and to look at what is there', () => {
  const lies = (on: number) => ({ pastimes: { cat: { s: { on } } } }) as unknown as Life;
  for (const kind of ['lies', 'stays', 'laid']) for (const [on, gone] of [[7, false], [0, true], [8, true]] as const) expect(over(lies(on), { at: 0, p: 'cat', kind, d: { what: 'X', on: 7 }, w: 4, h: 7, card: 0 }), `${kind} ${on}`).toBe(gone);
  expect(catOf(lies(7))!.on).toBe(7);
  const life = saved('v4-finished');
  const bazaar = life.pastimes.bazaar!.s as Bazaar;
  const all = (p: string, s: unknown) => Array.from({ length: 9 }, (_, i) => doesAt(p, i * 7, s)).join(' ');
  bazaar.table = bazaar.table.map(() => ({ kind: 'egg', since: 0 }));
  expect(all('bazaar', bazaar)).not.toMatch(/fish/);
  expect(all('bazaar', { ...bazaar, table: [null, null] })).not.toMatch(/on the table/);
  bazaar.table[0] = { kind: 'fish', since: 0 };
  expect(all('bazaar', bazaar)).toMatch(/fish/);
  for (const { id, no } of pastimes) if (no > 0 && life.pastimes[id]) expect(all(id, life.pastimes[id].s), id).toMatch(/^It /);
});
