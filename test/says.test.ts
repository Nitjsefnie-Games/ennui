import { readdirSync, readFileSync } from 'node:fs';
import { afterEach, expect, test, vi } from 'vitest';
import { withDraft, type Night } from '../src/core/again.ts';
import { createGame, fresh } from '../src/core/game.ts';
import { read } from '../src/core/save.ts';
import type { Habit, HabitDraft } from '../src/core/types.ts';
import { variants } from '../src/core/vary.ts';
import { pastimes } from '../src/pastimes/index.ts';
import { rooms } from '../src/rooms.ts';
import { twists } from '../src/twists/index.ts';
import { sayNight } from '../src/ui/again.ts';
import { judgeWords, type Answer } from '../src/ui/ahead.ts';
import { ASLEEP, AT_THE_DOOR, NOT_YET, sayOffered } from '../src/ui/foretold.ts';
import { sayCure, sayWaking, type Minded } from '../src/ui/odds.ts';
import { clearOf, sayPromise, sayPromiseShort } from '../src/ui/promise.ts';
import { sayBut, sayPurposeOnce, subjectsOf, wayOf, wentOnce, type Purpose } from '../src/ui/purpose.ts';
import { Session } from '../src/ui/session.ts';
import { sayTogether, sayWithout } from '../src/ui/together.ts';
import { doesHarm, judgeAll, numberOf, sayAll, sayVerdict, settled, verdictOf, type Verdict } from '../src/ui/verdict.ts';
import { numberThan, sayThan, type Between } from '../src/ui/than.ts';
import { withName } from '../src/ui/words.ts';

afterEach(() => { vi.useRealTimers(); vi.unstubAllGlobals(); });

/** Nothing that is said of a habit contradicts itself, its number, or what is said of the same evening beside another wording. It is read off the sentences, as somebody reads them. */

const game = createGame(pastimes, twists, rooms);
/** What is counted, by its name, and whether there had better be more of it (1) or less (-1). */
const ways = new Map(pastimes.flatMap((p) => [
  ...Object.entries(p.tales).flatMap(([key, { many }]) => { const way = wayOf(game, p.id, key); return many && way !== 0 ? [[many.toLowerCase(), way] as const] : []; }),
  ...Object.values(p.fares?.counted ?? {}).map(({ many }) => [many.toLowerCase(), 1] as const)]));

interface Pair { name: string; now: number; was: number; /** It is said that it goes the other way: behind a “but”, or an “although”. */ but: boolean }
const n = (x: string) => (x === 'none' ? 0 : Number(x));
/** All that is told with one number for nights with a habit and another without it. */
const pairs = (say: string): Pair[] => [...say.matchAll(/([^.:“”]+): (none|\d+)(?: a night)? (?:with it|like this), and (none|\d+)(?: a night)? without it(?!\. That may be chance)/g)]
  .map(({ 1: name, 2: now, 3: was, index }) => ({ name: name!.trim().toLowerCase().replace(/^but /, ''), now: n(now!), was: n(was!), but: name!.trim().startsWith('But ') || say.slice(0, index).includes(', although ') }));
/** What is wrong with a sentence, for whoever reads it beside its number. */
function faults(number: string, say: string): string[] {
  const all: string[] = [];
  const [up, down] = [number.startsWith('+') || /^(Keep it|Let it in|Wake it)|\b[Ii]t helps[.,]/.test(say), number.startsWith('−') || /^(Let it rest\.|Let it rest on|Send it away|It had better be broken|There are others)|\bIt does harm/.test(say)];
  if (up && down) all.push('the number says the opposite of what is to be done');
  if (/\bluck\b/i.test(say)) all.push('a number is called luck');
  if ((up || down) && /^(Nothing|(Most nights|Nights) come to the same|Some nights are better)/.test(say)) all.push('there is something to it and there is not');
  if (/(All|Most) of what it does is taken back/.test(say) && /^Nothing/.test(say) && number !== '') all.push('a number for what comes to nothing');
  if (up && /All of what it does is taken back/.test(say)) all.push('it does good, and none of it stays');
  const each = say.split(/(?<=\.) (?=\p{Lu})/u);
  if (new Set(each).size < each.length) all.push('it is said twice');
  for (const [, name] of say.matchAll(/(?:More|Fewer) ([^.:]+): no clear difference/g)) if (pairs(say).some((x) => x.name === name)) all.push(`${name} is clear, and is not`);
  if ((up || down) && /That may be chance|, with it or without it/.test(say)) all.push('a figure that may be chance stands with a piece of advice');
  if (/differ too much/.test(say)) all.push('it is said that nothing can be said');
  if (/^(Some nights are better|\d of \d nights)/.test(say) && (pairs(say).length > 0 || /: (none|\d+)( a night)?, and not \d+/.test(say))) all.push('something is clear, and it is said that nothing is');
  for (const { name, now, was, but } of pairs(say)) {
    const way = ways.get(name);
    // What is otherwise is told of whatever it is, but nothing speaks for a habit, or against it, of which nobody knows which way is the better one.
    if (way === undefined) { if (up || down) all.push(`nobody knows whether more of “${name}” is better`); continue; }
    const goes = Math.sign(now - was) * way;
    if (goes === 0) all.push(`two numbers for ${name}, and they are the same`);
    // Where no side is taken both numbers speak for themselves, unless it is said that nothing comes of it.
    else if (!up && !down ? /^(Nothing|(Most nights|Nights) come to the same)/.test(say) : (goes > 0 ? down : up) && !but) all.push(`${name} speaks ${goes > 0 ? 'for' : 'against'} it, and is told as the reason`);
  }
  return all.map((x) => `${x}: ${number} ${say}`);
}

test('whoever reads a sentence that contradicts itself finds that out', () => {
  expect(faults('+5', 'Keep it. Coughs passed on: 2 a night with it, and 29 without it.')).toEqual([]);
  expect(faults('+5', 'Keep it. Coughs passed on: 29 a night with it, and 2 without it.')).toHaveLength(1);
  // Whoever reads that takes it for the reason, whatever comes after it.
  expect(faults('+5', 'Keep it. Coughs passed on: 29 a night with it, and 2 without it. But without it: less light, by 5.')).toHaveLength(1);
  expect(faults('+5', 'Keep it. Without it: less light, although something is worse for it. Coughs passed on: 29 a night with it, and 2 without it.')).toEqual([]);
  expect(faults('−20', 'Let it rest. Coughs passed on: 29 a night with it, and 31 without it. That may be chance.')).toHaveLength(1);
  expect(faults('+5', 'Let it rest.')).toHaveLength(1);
  expect(faults('', 'Most nights come to the same without it. Coughs passed on: 11 a night with it, and 25 without it.')).toHaveLength(1);
  expect(faults('', 'Some nights are better with it, and some worse. Times that a draught put it out: 11 a night, and not 92.')).toHaveLength(1);
  expect(faults('+13', 'Keep it. All of what it does is taken back in the same moment, 25 times a night.')).toHaveLength(1);
});

const { life } = read(readFileSync(new URL('./saves/v11-pastimes-3-and-6.json', import.meta.url), 'utf8'), game.pastimes);
const draft: HabitDraft = { name: 'x', when: { p: 'ember', key: 'draught' }, ifs: [{ p: 'ember', key: 'wax', op: 'under', v: 300 }], dos: [{ p: 'ember', key: 'shield', args: {} }] };
const odds = (by: number) => ({ better: Math.sign(by) as 1, by, changes: by === 0 ? [] : [{ p: 'ember', key: 'light', by, gone: false }] });
const minds = (good: boolean): Minded => ({ say: `births, ${good ? '8' : '1'} a night and ${good ? '1' : '8'} without it`, good, of: 'hamlet.born', often: { say: 'births', was: good ? 1 : 8, now: good ? 8 : 1 } });
const counts = (p: string, key: string, shows: string, was: number, now: number): Purpose => ({ of: { p, key }, shows: [shows], was, now, differs: was !== now, steady: was !== now, never: was + now === 0 });

test('whatever is known of a habit, no two things that are said of it contradict each other', () => {
  const x = fresh(draft, 900, 0);
  const wrong: string[] = [];
  let said = 0;
  for (const by of [58, 12, 0, NaN, -12, -58]) for (const minded of [[], [minds(true)], [minds(false)], [minds(true), minds(false)]])
    for (const purpose of [undefined, ...[[9, 2], [2, 9], [5, 5], [0, 0]].flatMap(([was, now]) => [counts('ember', 'draught', 'blown', was!, now!), counts('hamlet', 'grown', 'undone', was!, now!), counts('hamlet', 'few', 'born', was!, now!)])])
      for (const undone of [undefined, { n: 25, times: 25, by: 1, most: 25 }, { n: 25, times: 15, by: 1, most: 15 }])
        for (const word of ['leave', 'rest', 'change', undefined] as const) {
          const it: Verdict = { wanted: 'tale hamlet.born', odds: Number.isNaN(by) ? { ...odds(0), torn: true } : odds(by), minded, idle: false, word, purpose, undone, ...(word === 'change' && { by: 31, way: { at: 1, draft: { ...draft, ifs: [] } } }) };
          // What does no harm is not told to rest, nor is what somebody would miss, and there is always more to say for a change of what does good.
          if (word === 'rest' && (!doesHarm(it) || minded.some((y) => y.good) || undone)) continue;
          // Both are counted on the same nights: births are not more of them and fewer.
          if (purpose?.shows?.[0] === 'born' && minded.some((y) => y.good !== purpose.now > purpose.was)) continue;
          const v = settled(it);
          for (const most of [0, 2]) {
            wrong.push(...faults(numberOf(game, v), sayVerdict(game, life, x, v, most)));
            said += 1;
            if (word === 'leave' || word === 'rest') for (const answers of [AT_THE_DOOR, ASLEEP, NOT_YET]) { const [, number = '', say = ''] = /^([+−]\d+)? ?(.*)$/s.exec(sayOffered(game, { life }, x, v, answers))!; wrong.push(...faults(number, say)); }
          }
        }
  expect(said).toBeGreaterThan(1500);
  expect(wrong.slice(0, 5), `${wrong.length} of them`).toEqual([]);
});

/** What is wrong with the answer to a change: whether it is better or worse, what is told as the reason and what as the price all have to go one way, and every number says which way it goes. */
function wrongs(number: string, say: string): string[] {
  const all: string[] = [];
  const way = say.startsWith('Better') ? 1 : say.startsWith('Worse') ? -1 : 0;
  const onSome = / than what you have on (some|\d+)/.test(say);
  if (number !== '' && (way === 0 || onSome || number.startsWith(way > 0 ? '−' : '+'))) all.push('the number says something else');
  if (number === '' && way !== 0 && !onSome) all.push('it is better or worse, and has no number');
  if (!onSome && (say.match(/\b[Bb]etter than|\b[Ww]orse than/g) ?? []).length > 1) all.push('it answers twice');
  // Where nights come to the same it begins with what became of what it was written for, and what stands behind that goes the other way, or that was nothing.
  if (/ All in all the night /.test(say)) {
    const all = [...say.matchAll(/(^|But )(more|fewer) ([^:.]+): (none|\d+)[^,.]*, and (none|\d+)(?: a night)? as you have it/gi)].map(([, before, way, name, now, was]) => {
      const more = way!.toLowerCase() === 'more';
      return { before, good: (more ? 1 : -1) * ways.get(name!)! > 0, isSo: n(now!) !== n(was!) && n(now!) > n(was!) === more };
    });
    if (all.some((x) => !x.isSo) || (all.length > 1 && all[0]!.before === '' && all[0]!.good === all[1]!.good) || all.length > 2) return [`they do not go together: ${say}`];
    return [];
  }
  // Where nights do not agree the others have a sentence of their own.
  for (const part of say.split(/(?<=\.) (?=(?:Better|Worse) on \d)/)) for (const [, before, more, name, now, was] of part.matchAll(/(with |But )(more|fewer) ([^:.]+): (none|\d+)[^,.]*, and (none|\d+)(?: a night)? as you have it/g)) {
    if (n(now!) === n(was!) || (n(now!) > n(was!)) !== (more === 'more')) all.push(`there are not ${more} ${name}`);
    const good = (more === 'more' ? 1 : -1) * ways.get(name!)!;
    const goes = part.startsWith('Better') ? 1 : part.startsWith('Worse') ? -1 : 0;
    if (!(good > 0 === (before === 'But ' ? goes < 0 : goes >= 0))) all.push(`${more} ${name} is no ${before === 'But ' ? 'price' : 'reason'}`);
  }
  return all.map((x) => `${x}: ${number} ${say}`);
}

test('the answer to a change is whether it is better than what somebody has, and nothing in it says the opposite', () => {
  expect(wrongs('+1', 'Worse than what you have.')).toHaveLength(1);
  expect(wrongs('−7', 'Worse than what you have, with more births: 9 a night, and 5 as you have it.')).toHaveLength(1);
  expect(wrongs('−7', 'Worse than what you have, with fewer births: 9 a night, and 5 as you have it.')).toHaveLength(1);
  const x = fresh(draft, 900, 0);
  const people = { of: { p: 'hamlet', key: '' }, part: 'people', steady: true, never: false, differs: true };
  const wishes = [undefined, { ...people, was: 9, now: 11, way: 1 as const, by: 2 }, { ...people, was: 11, now: 9, way: -1 as const, by: 2 }];
  const splits = [undefined, [6, 1], [1, 6], [3, 3], [5, 0]].map((y) => y && { better: { n: y[0]!, by: 20, changes: [{ p: 'hamlet', key: 'grain', by: 60, gone: false }] }, worse: { n: y[1]!, by: -20, changes: [{ p: 'ember', key: 'light', by: -60, gone: false }] } });
  const way = ({ better, worse }: { better: { n: number }; worse: { n: number } }) => (worse.n > better.n ? -1 : 1);
  const [wrong, long]: [string[], string[]] = [[], []];
  for (const wish of wishes) for (const by of [58, 12, 0, NaN, -12, -58]) for (const minded of [[], [minds(true)], [minds(false)]]) for (const purpose of [undefined, ...[[9, 2], [2, 9], [5, 5]].map(([was, now]) => counts('ember', 'draught', 'blown', was!, now!))])
    for (const split of Number.isNaN(by) ? splits : [undefined]) for (const [untried, isTheirs] of [['', true], ['', false], ['It is called once a night, and never does anything.', true]] as const) {
      const b: Between = { odds: Number.isNaN(by) ? { ...odds(0), torn: true, nights: 8, ...(split && { split }) } : { ...odds(by), nights: 4 }, minded, purpose, wish, tells: [], wanted: wish && 'part hamlet.people' };
      const v: Verdict = { odds: b.odds, minded, purpose, idle: untried !== '', word: 'leave', wish: wish && { ...wish, was: wish.was + 1, now: wish.now + 1 } };
      const { say, rest } = sayThan(game, life, x, v, b, untried, isTheirs);
      if (!say.startsWith('It is called')) wrong.push(...wrongs(wish ? (wish.way > 0 ? '+' : '−') : numberThan(game, b), say));
      if (!untried && !wish && purpose && purpose.was !== purpose.now && by === 0 && !/^(More|Fewer) times that a draught put it out: /.test(say)) wrong.push(`it does not begin with what it is for: ${say}`);
      if (/undefined|\.\.|, with \.| But \.|  /.test(`${say} ${rest}`)) wrong.push(`${say} ${rest}`);
      // Two numbers of one thing are never of two things: what is wanted is counted beside what they have, and not once more beside nothing.
      if (wish && /with it\b|without it\b/.test(rest)) wrong.push(rest);
      if (split && !wish && (way(split) > 0 ? split.better : split.worse).n > 0 && !/^(It is called|\w+ than what you have on \d of 8 nights, with )/.test(say)) wrong.push(`no reason: ${say}`);
      if (say.split(' ').length > 60) long.push(say);
    }
  expect(wrong.slice(0, 5), `${wrong.length} of them`).toEqual([]);
  expect(long.slice(0, 3)).toEqual([]);
});

test('why nothing comes of a change, that nights do not agree on it, and what had been another number, are each said in the same place', () => {
  const x = fresh(draft, 900, 0);
  const same: Between = { odds: { ...odds(0), nights: 4 }, minded: [], tells: [] };
  const v: Verdict = { odds: same.odds, minded: [], idle: false, word: 'leave', acts: { asked: 160, did: 4, nights: 4, idle: 2, calling: 4, held: { card: 1, n: 150 } } };
  expect(sayThan(game, life, x, v, same).say).toMatch(/^Over a whole night no better and no worse than what you have: “if .+” holds it back, 38 of the 40 times a night that it is called\.$/);
  const torn: Between = { ...same, odds: { ...odds(0), torn: true, nights: 8, split: { better: { n: 2, by: 20, changes: [{ p: 'hamlet', key: 'grain', by: 60, gone: false }] }, worse: { n: 5, by: -20, changes: [{ p: 'ember', key: 'light', by: -60, gone: false }] } } } };
  expect(sayThan(game, life, x, { ...v, odds: torn.odds }, torn).say).toBe('Worse than what you have on 5 of 8 nights, with less light. Better on 2, with grain for more of them in the Hamlet.');
  const blown = counts('ember', 'draught', 'blown', 19, 6);
  const then = (others: boolean): Between => ({ ...same, odds: { ...odds(58), nights: 4 }, purpose: blown, told: new Map([['ember.blown', { n: 28, others }]]) });
  expect([true, false].map((others) => sayThan(game, life, x, v, then(others)).say)).toEqual([
    'Better than what you have, with fewer times that a draught put it out: 6 a night, and 19 as you have it (28 a while ago, on other nights).',
    'Better than what you have, with fewer times that a draught put it out: 6 a night, and 19 as you have it (28 before your last change).']);
  // Under a line that says how many there are as they have it that is left out, but for what had been told to be another number.
  const over = (b: Between) => sayThan(game, life, x, v, b, '', false, 'ember.blown').say;
  expect(over(then(true))).toBe(sayThan(game, life, x, v, then(true)).say);
  expect(over({ ...then(true), told: new Map() })).toBe('Better than what you have, with fewer times that a draught put it out: 6 a night.');
});

test('what is promised of an evening begins with what a habit was written for, and tells its price last', () => {
  const first = { say: 'People who left with what they came with', was: 5, now: 13 };
  const say = (by: number, way: -1 | 0 | 1, minded: Minded[] = []) => sayPromise(game, 1, { ...odds(by), changes: [{ p: 'bazaar', key: 'word', by, gone: false }] }, minded, undefined, true, first, way);
  expect(say(220, -1)).toBe('People who left with what they came with: 13 a night, and not 5. But what you have changed since the last night: most nights go better for it, by about 22 (more good said of the table in the Bazaar).');
  expect(say(220, 1)).toMatch(/^People who left with what they came with: 13 a night, and not 5\. What you have changed .* by about 22/);
  expect(say(220, 0, [minds(false)])).toMatch(/ But births, 1 a night and 8 without it\.$/);
  const blown = { say: 'Times that a draught put it out', was: 92, now: 11 };
  const same = { better: 0 as const, by: 0, changes: [] };
  expect(sayPromise(game, 2, same, [], blown)).toBe('What you have changed since the last night, both together: most nights come to the same, all in all. Times that a draught put it out: 11 a night, and not 92.');
  expect(sayPromise(game, 1, same, [], undefined, true, blown, 1)).toMatch(/^Times that a draught put it out: 11 a night, and not 92\. /);
  expect(sayPromiseShort(2, same, clearOf([], blown))).toBe(`Your 2 changes: much the same, but for ${Math.abs(blown.now - blown.was)} fewer times that a draught put it out.`);
  // Where that is too long for the line there is no room for more than that.
  expect(sayPromiseShort(2, same, clearOf([], { ...blown, say: 'People who left with what they came with, and said so' }))).toMatch(/^Your 2 changes: 81 fewer people/);
});

test('wherever nights do not agree, what is clear is said, and that they do not agree only where nothing is', () => {
  const torn = { better: 0 as const, by: 0, torn: true as const, changes: [] };
  const what = 'Times that a draught put it out: 11 a night with it, and 92 without it.';
  const x = counts('ember', 'draught', 'blown', 92, 11);
  const v: Verdict = { odds: { ...torn, unsure: 'hamlet' }, minded: [], idle: false, word: 'leave', purpose: x };
  const all = [sayWaking(torn, what), sayCure('“X”', torn, what), sayWithout(game, [x], torn, what, sayTogether(game, { ...torn, unsure: 'hamlet' }, [], [0], true)), sayVerdict(game, life, fresh(draft, 900, 0), v, 2)];
  for (const say of all) {
    expect(faults('', say)).toEqual([]);
    expect(say).toMatch(/11 a night with it, and 92 without it\.( That comes of a suggestion, “X”\.)?$/);
  }
  // Where nothing is clear that is what is said.
  expect([sayWaking(torn), sayCure('“X”', torn), sayTogether(game, torn, [], [0])]).toEqual(['It can rest on: awake, it would help on some nights, and do harm on others.', 'A suggestion that helps on some nights, and does harm on others: “X”.', 'Some nights are better without it, and some worse.']);
});

test('of the last night, and of several that are left out, what goes the other way stands after a but', () => {
  const night = (light: number, blown: number): Night => ({ from: 0, to: 28_800, habits: [], fared: { ember: [light, light] }, parts: { ember: { light: [light, light] } }, wrong: {}, calls: [{ at: light, h: 1, card: 0, did: [{ p: 'ember', key: 'shield', args: {} }] }], counts: { 'ember.blown': blown }, unanswered: {}, signals: {}, came: {}, lacked: {}, moved: {}, told: {}, wrongs: [], late: [] });
  const [was, now] = [night(400, 9), night(300, 2)].map((x) => ({ ...x, habits: [fresh(draft, 1, 0)] })) as unknown as [Night, Night];
  const [aim] = subjectsOf(game, draft);
  expect([wentOnce(game, aim!, was, now), wentOnce(game, aim!, now, was), wentOnce(game, aim!, now, now)]).toEqual([1, -1, 0]);
  expect(sayBut(sayNight(game, was, now, { own: 'ember', against: true }), sayPurposeOnce(game, life, aim!, was, now, ['like this', 'as it was'])))
    .toBe('Last night goes worse for it, by 10: less light. But times that a draught put it out: 2 like this, and 9 as it was.');
  const x = counts('ember', 'draught', 'blown', 9, 2);
  expect(sayWithout(game, [x], { better: 1 }, 'Times: 2 with it, and 9 without it.', 'Without it most nights are better, by 5.')).toBe('Times: 2 with it, and 9 without it. But without it most nights are better, by 5.');
  expect(sayWithout(game, [x], { better: -1 }, 'Times: 2 with it, and 9 without it.', 'Without it most nights are worse, by 5.')).toBe('Times: 2 with it, and 9 without it. Without it most nights are worse, by 5.');
});

function page(name: string): Session {
  const save = JSON.parse(readFileSync(new URL(`./saves/${name}.json`, import.meta.url), 'utf8')) as { wall: number; judged?: unknown };
  delete save.judged;
  const text = JSON.stringify(save);
  vi.useFakeTimers({ now: save.wall, toFake: ['Date'] });
  vi.stubGlobal('localStorage', { getItem: () => text, setItem: () => {} });
  return new Session(game);
}
function whole<T>(all: Generator<unknown, T>): T {
  for (;;) {
    const { done, value } = all.next();
    if (done) return value as T;
  }
}
test('in all that the saves know of their habits no piece of advice stands beside a figure that speaks against it', () => {
  const saves = readdirSync(new URL('./saves/', import.meta.url)).map((name) => readFileSync(new URL(`./saves/${name}`, import.meta.url), 'utf8'));
  let advised = 0;
  const wrong = saves.flatMap((text) => {
    const { judged = { worth: [], words: [] } } = JSON.parse(text) as { judged?: { worth: [string, Verdict][]; words: [string, Partial<Verdict>][] } };
    const [{ life: of }, words] = [read(text, game.pastimes), new Map(judged.words)];
    return judged.worth.flatMap(([key, worth]) => {
      const [id, when, ifs, dos] = JSON.parse(key) as [number, Habit['when'], Habit['ifs'], Habit['dos']];
      const x: Habit = { ...(of.habits.find((y) => y.id === id) ?? fresh(draft, id, 0)), when, ifs, dos };
      const v = settled({ ...worth, word: 'leave', ...words.get(key) });
      const all = [0, 2].map((most) => sayVerdict(game, of, x, v, most));
      if (/^(Keep it|Let it rest|It does harm)/.test(all[0]!)) advised += 1;
      return all.flatMap((say) => faults(numberOf(game, v), say));
    });
  });
  expect(advised).toBeGreaterThan(20);
  expect(wrong).toEqual([]);
});

/** So many habits of each save, with so many other wordings of each. */
const [HABITS, WORDINGS] = [2, 4];

test.each(['v6-last-night', 'v14-pastime-2', 'v11-pastimes-3-and-6'])('in the evening of %s everything that is said of all habits agrees, and so does what is said of other words on them', (name) => {
  const session = page(name);
  whole(judgeAll(game, session, () => {}));
  const awake = session.life.habits.filter((x) => x.on);
  const all = awake.map((x) => ({ x, v: verdictOf(game, session, x)! }));
  const told = () => all.map(({ x }) => { const v = verdictOf(game, session, x)!; return [numberOf(game, v), sayVerdict(game, session.life, x, v, 2)] as const; });
  // How long ago it was is another thing a minute later.
  const still = () => told().map(([number, say]) => [number, say.replace(/(?:a moment|\d+ \w+) ago/g, 'then')]);
  const [was, then] = [told(), still()];
  expect(was.flatMap(([number, say]) => faults(number, say))).toEqual([]);
  // With all habits the same thing is so on as many nights, beside whichever of them it stands.
  const seen = new Map<string, number>();
  for (const { name: of, now } of was.flatMap(([, say]) => pairs(say))) expect(seen.get(of) ?? now, of).toBe(seen.set(of, seen.get(of) ?? now).get(of));
  if (all.some(({ v }) => v.word !== 'leave' || v.undone)) expect(sayAll(game, session)).not.toMatch(/^All of them can stay/);
  // It stays said for as long as nothing has changed.
  session.life = { ...session.life, now: session.life.now + 50 };
  whole(judgeAll(game, session, () => {}));
  expect(still()).toEqual(then);

  const some = awake.filter((x) => variants(game.pastimes, session.life, x).length >= WORDINGS && verdictOf(game, session, x)!.purpose?.shows).slice(0, HABITS);
  expect(some.length).toBeGreaterThan(0);
  for (const x of some) {
    const { id, name: called, when, ifs, dos } = x;
    const ways = variants(game.pastimes, session.life, { id, name: called, when, ifs, dos }).filter(({ card }) => card <= ifs.length);
    /** The evening as somebody has it is the same one, whatever is tried on it. */
    const without = new Map<string, Set<number>>();
    for (const { draft: other } of ways.filter((_, i) => i % Math.ceil(ways.length / WORDINGS) === 0)) {
      const habits = withDraft(session.life, other);
      const it: Habit = habits.find((y) => y.id === id)!;
      let answer: Answer | undefined;
      whole(judgeWords(game, session, habits, it, x, (_, y) => { answer = y; }));
      const { number, say, rest } = answer!;
      if (!say.startsWith('It is called')) expect(wrongs(number, say)).toEqual([]);
      // What somebody has is the same on the same nights, whichever words are held against it.
      for (const [, of, was] of `${say} ${rest}`.matchAll(/(?:more|fewer) ([^:.;]+): (?:none|\d+)[^,.]*, and (none|\d+)(?: a night)? as you have it/g)) without.set(of!, (without.get(of!) ?? new Set()).add(n(was!)));
    }
    for (const [of, numbers] of without) expect([...numbers], `${called}: ${of}`).toHaveLength(1);
  }
});

test('a sentence that says that a habit has done something can have its name there', () => {
  expect(withName('Kit stood there, so a habit has moved them to the Wood.', '“X”')).toBe('Kit stood there, so “X” has moved them to the Wood.');
  expect(withName('One of your habits has reached for the egg.', '“X”')).toBe('“X” has reached for the egg.');
  expect(withName('There is no word for a habit.', '“X”')).toBe('There is no word for a habit.');
});
