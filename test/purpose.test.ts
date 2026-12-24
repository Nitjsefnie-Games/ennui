import { readFileSync } from 'node:fs';
import { afterEach, expect, test, vi } from 'vitest';
import { again, withDraft, type Night } from '../src/core/again.ts';
import { createGame, fresh } from '../src/core/game.ts';
import { read } from '../src/core/save.ts';
import type { Habit, HabitDraft, Life, Pastime } from '../src/core/types.ts';
import { pastimes } from '../src/pastimes/index.ts';
import { rooms } from '../src/rooms.ts';
import { twists } from '../src/twists/index.ts';
import { sayMost, sayMostFirst, tallied } from '../src/ui/again.ts';
import { sayWaking, tryCures, undoneShare } from '../src/ui/odds.ts';
import { helps, isCounted, isOfDays, nameSubject, purposeOf, sayPurpose, sayPurposeLast, sayPurposeOnce, subjectsOf, type Counted } from '../src/ui/purpose.ts';
import { sayPromise } from '../src/ui/promise.ts';
import { Session } from '../src/ui/session.ts';
import { sayFor } from '../src/ui/together.ts';
import { crossed, judgeAll, sayVerdict, verdictOf } from '../src/ui/verdict.ts';

afterEach(() => { vi.useRealTimers(); vi.unstubAllGlobals(); });

/** What a habit was written for is what is said of it first, wherever it is spoken of. */

const game = createGame(pastimes, twists, rooms);
const text = readFileSync(new URL('./saves/v6-last-night.json', import.meta.url), 'utf8');
const village = read(readFileSync(new URL('./saves/v10-pastime-2.json', import.meta.url), 'utf8'), game.pastimes).life;
function whole<T>(all: Generator<unknown, T>): T {
  for (;;) {
    const { done, value } = all.next();
    if (done) return value as T;
  }
}
function page(save = text): Session {
  vi.useFakeTimers({ now: (JSON.parse(save) as { wall: number }).wall, toFake: ['Date'] });
  vi.stubGlobal('localStorage', { getItem: () => save, setItem: () => {} });
  return new Session(game);
}
const put = (when: string, to: string, who = '@it'): HabitDraft => ({ name: `${who} ${to}`, when: { p: 'hamlet', key: when }, ifs: [], dos: [{ p: 'hamlet', key: 'put', args: { who, to } }] });
const night = (counts: Record<string, number>, signals: Record<string, number> = {}, parts: Counted['parts'] = {}): Counted => ({ counts, signals, parts });
const four = (was: Counted, now: Counted) => Array.from({ length: 4 }, () => [was, now] as const);

test('of a habit it is said what became of what it was written for, with it and without it', () => {
  const say = (x: HabitDraft, was: Counted, now: Counted, had?: Counted) => sayPurpose(game, village, purposeOf(game, x, four(was, now))!, had && purposeOf(game, x, four(had, now)));
  const cough = put('cough', 'edge');
  expect(say(cough, night({ 'hamlet.spread': 29 }), night({ 'hamlet.spread': 2 }))).toBe('Coughs passed on: 2 a night with it, and 29 without it.');
  expect(say(cough, night({ 'hamlet.spread': 29 }), night({ 'hamlet.spread': 2 }), night({ 'hamlet.spread': 11 }))).toBe('Coughs passed on: 2 a night like this, 11 as you had it, and 29 without it.');
  // One more or less than they had is what nights are like, and no news of a word that is good for something else.
  const some = [[2, 3], [3, 3], [2, 2], [2, 4]].map(([a, b]) => [night({ 'hamlet.spread': a! }), night({ 'hamlet.spread': b! })] as const);
  expect(sayPurpose(game, village, purposeOf(game, cough, four(night({ 'hamlet.spread': 3 }), night({ 'hamlet.spread': 3 })))!, purposeOf(game, cough, some))).toBe('Coughs passed on: 3 a night, with it or without it.');
  // Where it makes no difference that is said, and what it was like before the change all the same.
  expect(say(cough, night({ 'hamlet.spread': 8 }), night({ 'hamlet.spread': 8 }), night({}))).toBe('Coughs passed on: 8 a night like this or without it, and none as you had it.');
  // Whatever else there is more of is no answer to that.
  expect(say(put('thins', 'field'), night({ 'ember.brim': 8 }), night({ 'ember.brim': 3 }))).toBe('Times the soil gave out: none on nights like this one.');
  // All that shows it is counted.
  expect(say(put('last', 'field'), night({ 'hamlet.lost': 4, 'hamlet.lost-many': 3 }), night({ 'hamlet.lostnear': 1 }))).toBe('Things nobody knows any more: 1 a night with it, and 7 without it.');
});

test('how often something came up says nothing of what became of it, and is said nowhere', () => {
  const [x] = subjectsOf(game, put('strike', 'field'));
  const strikes = (n: number) => night({}, { 'hamlet.strike': n });
  const of = (was: number, now: number) => purposeOf(game, put('strike', 'field'), four(strikes(was), strikes(now)))!;
  expect(isCounted(x!)).toBe(false);
  expect(of(143, 7054)).toMatchObject({ differs: false, steady: false });
  expect([sayPurpose(game, village, of(143, 7054)), sayPurposeOnce(game, village, x!, strikes(143), strikes(7054), ['like this', 'as it was'])]).toEqual(['', '']);
  expect(tallied(game, [strikes(143), strikes(7054)].map((all) => ({ ...all, told: {}, wrongs: [] })), village, x)).toEqual([]);
  // Nor that it did not: how often the habit is called says that, and of nights like the ones that it was tried on.
  expect(sayPurpose(game, village, of(0, 0))).toBe('');
});

test('of what is there and does not happen it is said how many there are', () => {
  const some = createGame(pastimes.map((p) => (p.id === 'hamlet' ? { ...p, signals: { ...p.signals, few: { say: p.signals.few!.say, part: 'people' } } } as Pastime : p)), twists, rooms);
  const { each } = pastimes.find((p) => p.id === 'hamlet')!.fares!.counted!.people!;
  const people = (...all: number[]) => night({}, {}, { hamlet: { people: all.map((n) => n * each) } });
  const of = (was: Counted, now: Counted) => purposeOf(some, put('few', 'edge'), four(was, now))!;
  expect(sayPurpose(some, village, of(people(8, 8), people(10, 12)))).toBe('People: 11 with it, and 8 without it.');
  expect(sayPurpose(some, village, of(people(9), people(9)))).toBe('People: 9, with it or without it.');
  expect([helps(some, of(people(8), people(11))), helps(some, of(people(11), people(8)))]).toEqual([1, -1]);
  // One more now and then is what nights are like.
  expect([of(people(8), people(9)).differs, of(people(8), people(10)).differs]).toEqual([false, true]);
});

test('a difference is one that every night has', () => {
  const nights = [[4, 9], [9, 4], [5, 9], [9, 5]].map(([a, b]) => [night({ 'hamlet.spread': a! }), night({ 'hamlet.spread': b! })] as const);
  expect(purposeOf(game, put('cough', 'edge'), nights)).toMatchObject({ differs: false });
  // What is not much on every night, or not so on every night, is no difference, and no second number stands there as if it were one.
  const say = (key: string, all: readonly (readonly [number, number])[]) => sayPurpose(game, { ...village, past: [], story: { ...village.story, counts: {} } }, purposeOf(game, put(key, 'edge'), all.map(([a, b]) => [night({ 'hamlet.spread': a }), night({ 'hamlet.spread': b })] as const))!);
  expect(say('cough', [[197, 170], [198, 171], [196, 169], [197, 170]])).toBe('Coughs passed on: 170 a night, with it or without it.');
  expect(say('cough', [[1, 0], [2, 0], [0, 0], [1, 0]])).toBe('Coughs passed on: hardly any, with it or without it.');
  // A few more or fewer, or more on one night and fewer on another, are what nights are like.
  expect(say('cough', [[18, 15], [9, 9], [10, 10], [10, 10]])).toBe('Coughs passed on: 11 a night, with it or without it.');
  expect(say('cough', [[12, 13], [19, 19], [9, 11], [22, 15]])).toBe('Coughs passed on: 15 a night, with it or without it.');
  expect(say('cough', [[2, 5], [3, 5], [3, 6], [3, 5]])).toBe('Coughs passed on: 5 a night, with it or without it.');
  expect(say('cough', [[3, 0], [2, 0], [1, 0], [3, 0]])).toBe('Coughs passed on: none with it, and 2 a night without it.');
  expect(sayPurpose(game, village, purposeOf(game, put('cough', 'edge'), four(night({ 'hamlet.spread': 9 }), night({ 'hamlet.spread': 8 })))!)).toBe('Coughs passed on: 8 a night, with it or without it.');
  expect(say('cough', [[1, 1], [0, 0], [0, 0], [0, 0]])).toBe('Coughs passed on: hardly any, with it or without it.');
  expect(purposeOf(game, put('cough', 'edge'), [])).toBeUndefined();
});

test('what happens to somebody who is there and hardly ever at night is said to be that, with how often it has happened this evening', () => {
  const evening = (n: number): Life => ({ ...village, past: [], story: { ...village.story, counts: n > 0 ? { 'hamlet.lost': n } : {} } });
  const of = (was: number, now: number) => purposeOf(game, put('last', 'field'), four(night({ 'hamlet.lost': was }), night({ 'hamlet.lost': now })))!;
  expect(sayPurpose(game, evening(2), of(0, 0))).toBe('Things nobody knows any more: 2 this evening while you were here, and none in a whole night without you. Only an evening can tell whether it helps with that.');
  expect(sayPurpose(game, evening(4), of(1, 1))).toContain('4 this evening while you were here, and 1 in a whole night without you.');
  // Where nights have as much of it, or tell a difference, they are what counts.
  expect([isOfDays(evening(0), of(0, 0)), isOfDays(evening(1), of(1, 1)), isOfDays(evening(9), of(5, 5)), isOfDays(evening(9), of(9, 0))]).toEqual([false, false, false, false]);
  // What was told while nobody was there, or before the last night, is not of this evening.
  const story = { ...evening(3).story, from: 0, to: 0 };
  expect(isOfDays({ ...evening(0), past: [story, { ...story, counts: {}, from: 0, to: 28_800 }] }, of(0, 0))).toBe(false);
});

test('whether what a habit is for goes better with it is known where every night says the same, and somebody has said which way is the better one', () => {
  const of = (key: string, tale: string, was: number, now: number) => helps(game, purposeOf(game, put(key, 'edge'), four(night({ [tale]: was }), night({ [tale]: now })))!);
  expect([of('cough', 'hamlet.spread', 9, 2), of('cough', 'hamlet.spread', 2, 9), of('cough', 'hamlet.spread', 5, 5)]).toEqual([1, -1, 0]);
  // Births are dear to them, and of days with work left over there had better be fewer, although nothing goes wrong on them.
  expect([of('few', 'hamlet.born', 41, 79), of('few', 'hamlet.born', 79, 41), of('grown', 'hamlet.undone', 158, 42)]).toEqual([1, -1, 1]);
});

test('a deed that does one thing says what it is for, and one that chooses among things does not', () => {
  const door: HabitDraft = { name: 'x', when: { p: 'ember', key: 'dark' }, ifs: [], dos: [{ p: 'ember', key: 'feed', args: {} }] };
  expect(subjectsOf(game, door).map((x) => x.of.key)).toEqual(['low', 'dark']);
  // The first of them is what is said of it, by its cards alone, whatever comes of it.
  for (const low of [0, 40]) expect(purposeOf(game, { ...door, when: { p: 'ember', key: 'draught' } }, four(night({ 'ember.blown': 30, 'ember.starved': low }), night({ 'ember.blown': 90 })))!.shows).toEqual(['starved']);
  expect(subjectsOf(game, put('snow', 'wood')).map((x) => x.of.key)).toEqual(['snow']);
  // Everything that a habit can wait for has a name to be counted by.
  for (const p of pastimes) for (const key of Object.keys(p.signals)) expect(nameSubject(game, undefined, subjectsOf(game, { when: { p: p.id, key }, dos: [] })[0]!)).toMatch(/^(“\p{Lu}.*”|\p{Lu}.*[^.])$/u);
});

test('of one night the same is said, by what that night is called', () => {
  const [of] = subjectsOf(game, put('cough', 'edge'));
  const [was, now] = [night({ 'hamlet.spread': 8 }), night({})];
  expect(sayPurposeOnce(game, village, of!, was, now, ['like this', 'as you had it'])).toBe('Coughs passed on: none like this, and 8 as you had it.');
  expect(sayPurposeOnce(game, village, of!, now, now, ['like this', 'as you had it'])).toBe('Coughs passed on: none, like this and as you had it.');
});

test('of the last night it is said what became of it, and beside that what most nights are without the habit, unless it went the other way', () => {
  const cough = put('cough', 'edge');
  const [of] = subjectsOf(game, cough);
  const say = (n: number, was: number, now: number) => sayPurposeLast(game, village, of!, night({ 'hamlet.spread': n }), 'it', purposeOf(game, cough, four(night({ 'hamlet.spread': was }), night({ 'hamlet.spread': now }))));
  expect(say(1, 8, 1)).toBe('Coughs passed on: 1 last night, and 8 a night without it.');
  // Of what goes wrong none is the best that there can be.
  expect(say(0, 8, 1)).toBe('Coughs passed on: none last night, and 8 a night without it.');
  expect(say(12, 8, 1)).toBe('Coughs passed on: 12 last night, and 8 a night without it. This once it was the other way round.');
  expect(say(8, 8, 1)).toBe('Coughs passed on: 8 last night, and 8 a night without it. This once it made no difference.');
  // Where there is nothing to hold it against nothing is said.
  expect([say(1, 8, 8), sayPurposeLast(game, village, of!, night({}), 'it')]).toEqual(['', '']);
});

test('one night never speaks against most of them without saying which nights are meant', () => {
  const odds = (better: -1 | 0 | 1) => ({ better, by: 20 * better });
  expect(sayMost(odds(1), 1)).toBe('Most nights that begin like this evening go better for it as well, and that is what counts.');
  expect(sayMost(odds(1), -1)).toBe('That was one night. Most nights that begin like this evening go better for it, by about 2, and that is what counts.');
  // Where the one night went the other way most nights are read first.
  expect(sayMostFirst(odds(1))).toBe('Most nights that begin like this evening go better for it, by about 2, and that is what counts. This was one that did not.');
  expect(sayMost(odds(0), -1)).toBe('That was one night. Most nights that begin like this evening come to the same, and that is what counts.');
  expect(sayMost({ better: 0, by: 0, torn: true }, 1)).toMatch(/^That was one night\. .*some go better for it, and some worse\.$/);
});

test('where there is none of it with the habit, the other number says that it is of a night', () => {
  expect(sayPurpose(game, village, purposeOf(game, put('cough', 'edge'), four(night({ 'hamlet.spread': 11 }), night({})))!)).toBe('Coughs passed on: none with it, and 11 a night without it.');
});

test('a night that is lived counts what came up in it, answered or not, and the table under two nights begins with what the habit is for', () => {
  const left = game.step(village, { do: 'leave' });
  const live = (habits: readonly Habit[]): Night => whole(again(game, left, habits, left.now + 8 * 3600));
  const [was, now] = [live(village.habits), live([])];
  expect(was.signals['hamlet.grown']).toBeGreaterThan(0);
  for (const [key, n] of Object.entries(now.unanswered)) expect(now.signals[key]).toBeGreaterThanOrEqual(n);
  for (const key of ['cough', 'grown', 'last']) {
    const [about] = subjectsOf(game, put(key, 'field'));
    const rows = tallied(game, [was, now], village, about);
    // Those that went wrong stand before all others.
    expect(rows.filter((x) => x.bad === (key !== 'grown'))[0]!.say).toBe(nameSubject(game, village, about!));
    const bad = rows.filter((x) => x.bad);
    if (bad.at(-1)!.say === 'Whatever else went wrong') expect([0, 1].map((i) => bad.reduce((n, x) => n + x.times[i]!, 0))).toEqual([was.wrongs.length, now.wrongs.length]);
  }
});

test('of several that are left out it is said what becomes of what they are for, where that is something else', () => {
  const x = (key: string, was: number, now: number) => purposeOf(game, put(key, 'edge'), four(night({ 'hamlet.spread': was, 'hamlet.fight': was }), night({ 'hamlet.spread': now, 'hamlet.fight': now })));
  expect(sayFor(game, village, [x('cough', 29, 2), x('cough', 29, 2), x('quarrel', 5, 5)])).toBe('Coughs passed on: 2 a night with them, and 29 without them.');
  expect(sayFor(game, village, [x('cough', 29, 2)])).toBe('Coughs passed on: 2 a night with it, and 29 without it.');
});

test('an evening in which one habit was changed promises first what that is for', () => {
  const first = { say: 'Coughs passed on', was: 29, now: 2 };
  expect(sayPromise(game, 1, { better: 0, by: 0, changes: [] }, [], undefined, true, first)).toBe('Coughs passed on: 2 a night, and not 29. What you have changed since the last night: most nights come to the same, all in all.');
});

test('one that rests is tried as if it were awake before anybody is told to wake it', () => {
  const woken = (which: (habits: readonly Habit[]) => Habit): string => {
    const session = page();
    const x = { ...which(session.life.habits), on: false };
    session.life = { ...session.life, habits: [...session.life.habits.filter((y) => y.id !== x.id), x], nextHabit: Math.max(session.life.nextHabit, x.id + 1) };
    let said = '';
    whole(tryCures(game, session, [{ draft: x, wakes: true, other() {}, tell: (odds, what) => { said = sayWaking(odds, what); } }]));
    return said;
  };
  expect(woken((all) => all.find((x) => x.on && x.dos[0]!.key === 'light')!)).toMatch(/^Wake it: it would make most nights better, by about \d+\./);
  // Whoever feeds it at every draught drowns it.
  expect(woken(() => fresh({ name: 'drowns', when: { p: 'ember', key: 'draught' }, ifs: [], dos: [{ p: 'ember', key: 'feed', args: {} }] }, 999, 0))).toMatch(/^Let it rest on: awake, it would make most nights worse, by about \d+\./);
});

test('that another habit takes back at once what one has done is known, whichever of them comes first', () => {
  const life: Life = { ...village, habits: [] };
  const both = withDraft({ ...life, habits: withDraft(life, put('grown', 'field')), nextHabit: life.nextHabit + 1 }, put('grown', 'wood'));
  const share = (habits: readonly Habit[], i: number) => whole(undoneShare(game, 4 * 3600, { life, habits }, habits[i]!.id));
  expect(share(both, 0)).toBeGreaterThan(0.5);
  expect(share(both, 1)).toBe(0);
  expect(share(both.slice(0, 1), 0)).toBe(0);
});

test('whoever has most of what they do taken back at once says so, names who does it, and is named there', () => {
  const session = page(readFileSync(new URL('./saves/v10-pastime-2.json', import.meta.url), 'utf8'));
  const one = { ...session.life, habits: [] };
  const [field, wood] = withDraft({ ...one, habits: withDraft(one, put('grown', 'field')), nextHabit: one.nextHabit + 1 }, put('grown', 'wood')) as [Habit, Habit];
  const other = fresh(put('cough', 'edge'), one.nextHabit + 2, one.now);
  session.life = { ...one, habits: [field, wood, other], nextHabit: one.nextHabit + 3 };
  whole(judgeAll(game, session, () => {}));
  const verdict = (x: Habit) => verdictOf(game, session, x);
  const say = (x: Habit, most: number) => sayVerdict(game, session.life, x, verdict(x)!, most);
  expect(verdict(field)!.undone).toMatchObject({ by: wood.id });
  expect(say(field, 2)).toMatch(/(Most|All) of what it does is taken back in the same moment, (\d+ of )?\d+ times a night, by “@it wood”\./);
  expect(say(wood, 2)).toContain('It takes back most of what “@it field” does, in the same moment.');
  expect([crossed(verdict(field)!), crossed(verdict(wood)!)]).toEqual([[wood.id], [field.id]]);
  // It is kept with the evening, stays while somebody else is laid to rest, and is over as soon as one of the two is.
  const text = session.text();
  expect(verdictOf(game, page(text), field)!.undone).toEqual(verdict(field)!.undone);
  const rests = (...ids: number[]) => {
    session.life = { ...session.life, habits: [field, wood, other].map((x) => (ids.includes(x.id) ? { ...x, on: false } : x)) };
    whole(judgeAll(game, session, () => {}));
    return verdict(field)!.undone?.by;
  };
  expect(rests(other.id)).toBe(wood.id);
  expect(rests(wood.id, other.id)).toBeUndefined();
});

test('what was kept of an evening before anybody asked what a habit is for is found out anew', () => {
  const session = page();
  const { life } = session;
  session.life = { ...life, habits: life.habits.filter((x) => x.on && x.when.p === 'ember') };
  whole(judgeAll(game, session, () => {}));
  const save = JSON.parse(session.text()) as { judged: { worth: [string, { purpose?: unknown }][] } };
  const known = (of: Session) => of.life.habits.map((x) => !!verdictOf(game, of, x));
  expect(known(page(JSON.stringify(save))).every(Boolean)).toBe(true);
  // One that goes by how often something came up is from before that was no answer.
  const old = structuredClone(save) as unknown as { judged: { worth: [string, { purpose: { of: { key: string }; differs: boolean } }][] } };
  old.judged.worth.find(([, x]) => x.purpose.of.key === 'dark')![1].purpose.differs = true;
  expect(known(page(JSON.stringify(old))).some(Boolean)).toBe(false);
  for (const [, x] of save.judged.worth) delete x.purpose;
  expect(known(page(JSON.stringify(save))).some(Boolean)).toBe(false);
});
