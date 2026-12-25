import { readFileSync } from 'node:fs';
import { expect, test } from 'vitest';
import { sayTale } from '../src/core/chronicle.ts';
import { createGame, fresh } from '../src/core/game.ts';
import { read } from '../src/core/save.ts';
import type { Ctx, DoCard, Life, Tale } from '../src/core/types.ts';
import { GOODS, QUALITIES, QUALITY_IS } from '../src/pastimes/bazaar/goods.ts';
import type { Bazaar } from '../src/pastimes/bazaar/rules.ts';
import { about } from '../src/pastimes/bazaar/view.ts';
import { lately, takenAway } from '../src/pastimes/hamlet/moved.ts';
import type { Ember } from '../src/pastimes/ember/rules.ts';
import { answers, PLACE_SAY, season, TRAITS, twinOf, type Dead, type Hamlet, type Person, type Trait } from '../src/pastimes/hamlet/rules.ts';
import { is, was } from '../src/pastimes/hamlet/view.ts';
import { pastimes } from '../src/pastimes/index.ts';
import type { Statute } from '../src/pastimes/statute/rules.ts';
import { rooms } from '../src/rooms.ts';
import { foretold, type Foretold } from '../src/twists/foretold.ts';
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

test('of two who are alike it is said that the other one knows what only one was taught, and nothing of what only one has heard', () => {
  const start = twins().life;
  const s = village(start);
  const [p] = both(start);
  Object.assign(p!, { at: 'wood', lesson: 11, since: s.day - 9 });
  Object.assign(s.people.find((x) => !s.pair.includes(x.id) && x.trait !== 'goat')!, { at: 'wood', knows: 1, hurt: 0, ill: 0, till: s.day + 20 });
  const taught = passes(start);
  expect(both(taught).map((x) => x.knows)).toEqual([1, 1]);
  expect(taught.lately.filter((t) => t.at >= start.now && t.kind === 'twin').length).toBe(1);
  // An evening about one of the dead is for whoever hears it, and that is said before it is paid for.
  const { life, a, b } = twins();
  const d: Dead = { id: 9000, name: 'Pell', at: 'hill', trait: 'why', days: 20, knows: 5 };
  village(life).dead.unshift(d);
  village(life).word = { who: 9000, given: true, till: village(life).day + 20 };
  expect(is(village(life), a, d)).toContain(`That goes for ${a.name} alone: ${b.name} will not have heard it.`);
  const told = does(life, 'tell', { who: `p${a.id}`, of: 'p9000' });
  const [first, second] = both(told) as [Person, Person];
  expect([first, second].map((x) => [x.knows, x.trait])).toEqual([[5, 'why'], [0, 'gentle']]);
  // Whoever goes on to the other one reads nothing of the kind: the first has heard it by now.
  expect(is(village(told), second, d)).toMatch(/Would then take after Pell/);
  for (const x of [first, second]) expect(is(village(told), x, d)).not.toMatch(/alone/);
  // Nobody says more than that of them when they are decided on, in any telling.
  Object.assign(village(life), { choice: 'twins' });
  for (const ever of [false, true]) {
    village(life).asks.ever = ever;
    expect(answers(village(life)).find((x) => x.key === 'twins-alike')!.guess).toBe(`Whatever one of them is taught, the other one knows as well.${ever ? ' What you tell one of them about the dead only that one has heard.' : ''}`);
  }
  const all = [...hamlet!.tales['twins-alike']!.say, ...hamlet!.tales.twin!.say].map((x) => x({ a: 'Dov', b: 'Hesper', who: 'Dov', with: 'Hesper', what: 'how to dig' }));
  for (const text of all) expect(text).not.toMatch(/You tell/);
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
    expect(text.includes(`${b.name} will not have heard it`), text).toBe(!!twinOf(s, a) && theirs !== mine);
    n += like.length;
  }
  expect(n).toBeGreaterThan(100);
});

test('bees that come in the snow are told of as such, and so is what is asked about them and how it ends', () => {
  const met = new Set<string>();
  const { say } = hamlet!.tales['odd-bees']!;
  for (let seed = 1; seed <= 12; seed++) {
    let life: Life = { ...saved(), seed, habits: [] };
    const s = village(life);
    // They have waited for somebody to be there, and come whenever that is.
    Object.assign(s, { choice: '', waits: 'bees', day: s.day + seed * 2, news: s.story - 20 });
    life = does(life, 'see');
    const now = village(life);
    const [snow, tale] = [season(now.day) === 3, life.lately.findLast((t) => t.kind === 'odd-bees')!];
    met.add(`comes ${snow}`);
    expect(/through the snow/.test(sayTale(tale, game.pastimes)), `day ${now.day % 24}`).toBe(snow);
    const keep = answers(now).find((x) => x.key === 'bees-keep')!;
    expect(/once the snow has gone/.test(keep.guess)).toBe(snow);
    const kept = does(life, 'bees-keep').lately.findLast((t) => t.kind === 'bees-keep')!;
    expect(/for the winter/.test(sayTale(kept, game.pastimes))).toBe(snow);
    expect(/everything that grows is/.test(sayTale(kept, game.pastimes))).toBe(!snow);
  }
  expect([...met].sort()).toEqual(['comes false', 'comes true']);
  expect(say[0]!({ at: 'the Wood' })).toMatch(/already honey/);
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
  expect(seen.size).toBe(3 * hamlet!.tales['cradle-none']!.say.length);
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
    s.calendar.days = [{ who: 'Isolde', trait, on: (s.day + 1) % 24, n: 4, seen: s.day + 1 - 4 * 24 }];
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

test('whoever is named in a line is what it says for as long as it waits, and no tale has to ask for that', () => {
  const start = undone().life;
  const s = village(start);
  const p = s.people.find((x) => x.trait !== 'goat' && x.name !== s.soul)!;
  const named: Tale = { at: 0, p: 'hamlet', kind: 'found-feasts', d: { who: p.name, whom: `${p.id}` }, w: 16, h: 0, card: 0 };
  expect(over(start, named)).toBe(false);
  // Once they have died it is not said, also when somebody else has been given the name.
  const gone = structuredClone(start);
  village(gone).people = village(gone).people.filter((x) => x.id !== p.id);
  expect(over(gone, named)).toBe(true);
  village(gone).people.push({ ...structuredClone(p), id: 9999 });
  expect(over(gone, named)).toBe(true);
  // One from before that was written down is said as it was.
  expect(over(gone, { ...named, d: { who: p.name } })).toBe(false);
  // That somebody is dead is news until somebody has been told about them: it can wait on its page for whoever has gone to another one.
  let life: Life = { ...saved(), habits: [] };
  const old = village(life).people.find((x) => x.trait !== 'goat' && x.name !== village(life).soul && x.at !== 'edge')!;
  Object.assign(old, { till: village(life).day, kept: false, knows: 0 });
  Object.assign(village(life), { word: { who: 0, given: false, till: village(life).day + 99 }, choice: '', waits: '', holder: 0, grace: 0 });
  life = passes(life);
  const died = life.lately.findLast((t) => t.d.who === old.name && /died|yours/.test(t.kind))!;
  expect(String(died.d.whom)).toMatch(new RegExp(`-${old.id}\\b`));
  expect(over(life, { ...died, d: { ...died.d, whom: `-${old.id}` } })).toBe(false);
  const later = structuredClone(life);
  village(later).day += 13;
  expect(over(later, died)).toBe(false);
  // What went with them is asked about by itself, and is gone for as long as nobody knows it again.
  village(later).lost = ['letters'];
  expect(over(later, { ...died, kind: 'lost', d: { ...died.d, what: 'letters', whom: `-${old.id}` } })).toBe(false);
  const told = structuredClone(life);
  village(told).dead.find((d) => d.id === old.id)!.told = village(told).day;
  expect(over(told, died)).toBe(true);
});

test('what has died is said after what is new today, and only for as long as it takes to read', () => {
  const { life, who } = undone();
  const s = village(life);
  s.losses = [{ who: 'Isolde', trait: 'gentle', how: 'died at the School', of: 'Una', read: 0 }];
  s.just.died = [{ who: 'Osk', at: 'at the Wood' }];
  s.just.moved.push({ who: s.people.find((p) => p.at === 'field' && !p.kept && p.name !== who)?.name ?? '', to: 'field' });
  const said = lately(s, false);
  expect(said.indexOf('Osk died')).toBe(0);
  expect(said.indexOf('Osk died')).toBeLessThan(said.indexOf('Isolde has died at the School'));
  let on: Life = { ...life, habits: [] };
  Object.assign(village(on), { choice: '', waits: '', grain: 3000 });
  for (let i = 0; i < 3; i++) on = passes(on);
  expect(lately(village(on), false)).not.toMatch(/Isolde/);
});

test('a favour, a letter and the end of money are spoken of as they are', () => {
  const life = saved('v13-pastime-6');
  const t = (p: string, kind: string, d: Tale['d']): Tale => ({ at: 0, p, kind, d, w: 12, h: 0, card: 0 });
  const { dares } = life.pastimes.statute!.s as Statute;
  dares.owes = ['Hob'];
  expect(['Hob', 'Kit'].map((who) => over(life, t('statute', 'favour-back', { who })))).toEqual([false, true]);
  const lit = saved();
  const { post } = lit.pastimes.ember!.s as Ember;
  Object.assign(post, { read: true, open: 1, asked: '' });
  expect(over(lit, t('ember', 'letter-open', {}))).toBe(false);
  post.asked = 'matches';
  expect(over(lit, t('ember', 'letter-open', {}))).toBe(true);
  const bust = (n: string) => sayTale(t('bazaar', 'bust-none', { n }), game.pastimes);
  expect(bust('no')).toMatch(/You did not have any/);
  expect(bust('one')).toMatch(/You have one/);
});

test('what a hand had to do is told in words that were so before it was done', () => {
  const life = saved('v13-pastime-6');
  const s = life.pastimes.statute!.s as Statute;
  const { deeds } = pastimes.find((p) => p.id === 'statute')!;
  const [at, to] = ['at', 'to'].map((name) => deeds.change!.slots!.find((x) => x.name === name)!.options(s, false)) as [{ value: string; say: string }[], { value: string; say: string }[]];
  const thing = at.find((x) => x.value.endsWith(':thing'))!;
  const now = to.find((x) => x.value.startsWith('thing:') && !thing.say.includes(x.say))!;
  Object.assign(s.laws.find((l) => thing.value.startsWith(`L${l.id}:`))!, { thing: now.value });
  const chronicle: Foretold = { written: [{ at: 9, p: 'statute', kind: 'x', text: 'X', bad: false, warned: false }], places: [], until: 0, right: 0, crossed: 0, hand: null, page: '', how: 'all' };
  const did = (card: DoCard) => { foretold.did!(chronicle, { cards: [card], good: true, fits: [], touches: [] }, { now: 0, mind: { life, pastimes: game.pastimes, wake() {} } } as unknown as Ctx); return chronicle.hand!.did; };
  expect(did({ p: 'statute', key: 'change', args: { at: thing.value, to: now.value } })).toBe(`change “to what” to ${now.say}`);
});
