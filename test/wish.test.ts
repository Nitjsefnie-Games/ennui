import { readFileSync } from 'node:fs';
import { afterEach, expect, test, vi } from 'vitest';
import { createGame, fresh } from '../src/core/game.ts';
import { read, type Wish } from '../src/core/save.ts';
import type { HabitDraft } from '../src/core/types.ts';
import { pastimes } from '../src/pastimes/index.ts';
import { rooms } from '../src/rooms.ts';
import { twists } from '../src/twists/index.ts';
import { headsOf } from '../src/ui/heads.ts';
import { tellLot, theFew } from '../src/ui/many.ts';
import { sayCure, sayWaking } from '../src/ui/odds.ts';
import { sayPromiseShort } from '../src/ui/promise.ts';
import { Session } from '../src/ui/session.ts';
import { allJudged, doesHarm, isAgainstIt, isBad, judgeAll, numberOf, sayAll, sayVerdict, side, toDo, verdictOf, type Verdict } from '../src/ui/verdict.ts';
import { atOnce, isAgainst, inTheirWay, keyOfWish, sayMuch, sayWanted, sayWantedLast, sayWished, subjectOf, weigh, wishes, type Wished } from '../src/ui/wish.ts';

afterEach(() => { vi.useRealTimers(); vi.unstubAllGlobals(); });

const game = createGame(pastimes, twists, rooms);
/** The morning after a night, from before anybody could say what they want. */
const old = readFileSync(new URL('./saves/v6-last-night.json', import.meta.url), 'utf8');
const PEOPLE: Wish = { p: 'hamlet', part: 'people' };
function opened(text = old): Session {
  vi.useFakeTimers({ now: (JSON.parse(text) as { wall: number }).wall, toFake: ['Date'] });
  const kept = new Map([['ennui', text]]);
  vi.stubGlobal('localStorage', { getItem: (k: string) => kept.get(k) ?? null, setItem: (k: string, v: string) => kept.set(k, v) });
  return new Session(game);
}
const run = <T>(work: Generator<void, T>): T => { for (;;) { const { done, value } = work.next(); if (done) return value; } };

test('a save from before a wish could be said opens without one, and one that is said is kept, answered after the night and forgotten with the life', () => {
  const session = opened();
  expect([session.wish, session.wished]).toEqual([undefined, undefined]);
  expect(JSON.parse(session.text())).not.toHaveProperty('wish');
  session.wants(PEOPLE);
  const again = opened(session.text());
  expect([again.wish, again.wished]).toEqual([PEOPLE, undefined]);
  vi.advanceTimersByTime(8 * 3600 * 1000);
  again.catchUp();
  // What was wanted in the evening is what the morning answers, whatever is wanted since.
  again.wants(undefined);
  expect([again.wish, again.wished]).toEqual([undefined, PEOPLE]);
  expect(headsOf(game, again)).toMatchObject({ p: 'hamlet', part: 'people', wanted: true });
  // Somebody who brings a life from elsewhere has not left it in the evening.
  const text = opened(again.text()).text();
  again.wants(PEOPLE);
  const brought = opened();
  brought.bring(again.text());
  expect([brought.wish, brought.wished]).toEqual([PEOPLE, undefined]);
  // Of what this game has no words for nobody can want more.
  const raw = JSON.parse(text) as Record<string, unknown>;
  for (const wish of [{ p: 'nowhere', part: 'people' }, { p: 'hamlet', part: 'geese' }, { p: 'hamlet' }, 'people', null]) expect(read(JSON.stringify({ ...raw, wish }), game.pastimes)).not.toHaveProperty('wish');
});

test('what can be wanted is what the places count already, as far as it has been met', () => {
  const session = opened();
  const all = wishes(game, session).flatMap((x) => x.all);
  expect(all.map(keyOfWish)).toContain(keyOfWish(PEOPLE));
  expect(all.every((x) => 'part' in x || `tale:${x.p}.${x.tale}` in session.life.firsts)).toBe(true);
  expect(all.every((x) => session.life.pastimes[x.p])).toBe(true);
  expect(sayWanted(game, subjectOf(PEOPLE))).toBe('more people');
  expect(sayWanted(game, subjectOf({ p: 'hamlet', tale: 'spread' }))).toBe('fewer coughs passed on');
  // No two of them are called the same.
  const said = all.map((x) => sayWanted(game, subjectOf(x)));
  expect(new Set(said).size).toBe(said.length);
  // What has been wanted stays among them, also when there is none of it at the moment.
  const strike: Wish = { p: 'hamlet', tale: 'strike' };
  expect(wishes(game, { life: { ...session.life, firsts: {} }, left: undefined, wish: strike }).flatMap((x) => x.all)).toContainEqual(strike);
});

/** Nights with so many people each, first without something and then with it. */
const nights = (pairs: readonly (readonly [number, number])[]) => pairs.map((x) => x.map((n) => ({ counts: {}, signals: {}, parts: { hamlet: { people: [n * 8] } } })) as [never, never]);

test('something is clear for a wish only where nights agree, and is told in its own count', () => {
  const people = subjectOf(PEOPLE);
  expect(weigh(game, people, nights([[9, 11], [8, 10.2], [9, 11], [10, 11.8]]))).toMatchObject({ way: 1, was: 9, now: 11 });
  expect(weigh(game, people, nights([[11, 9], [10, 8], [11, 10], [12, 9]]))).toMatchObject({ way: -1 });
  expect(weigh(game, people, nights([[9, 11], [8, 10], [11, 9], [10, 12]]))).toBeUndefined();
  expect(weigh(game, people, nights([[9, 9.1], [8, 8.2], [9, 9.1], [10, 10.2]]))).toBeUndefined();
  // Seven of eight are enough.
  const eight = [[9, 11], [8, 10], [9, 11], [10, 12], [9, 11], [9, 11], [9, 11], [10, 9]] as const;
  expect(weigh(game, people, nights(eight))).toMatchObject({ way: 1 });
  expect(weigh(game, people, nights([...eight.slice(0, 6), [11, 10], [10, 9]]))).toBeUndefined();
  // Fewer of what goes wrong is what is wanted of it.
  const spread = [[9, 2], [8, 3], [9, 1], [7, 2]].map((x) => x.map((n) => ({ counts: { 'hamlet.spread': n }, signals: {}, parts: {} })) as [never, never]);
  expect(weigh(game, subjectOf({ p: 'hamlet', tale: 'spread' }), spread)).toMatchObject({ way: 1, was: 8, now: 2 });
});

const wished = (was: number, now: number): Wished => ({ ...subjectOf(PEOPLE), was, now, differs: true, steady: true, never: false, way: now > was ? 1 : -1, by: Math.abs(now - was) });
const draft: HabitDraft = { name: 'x', when: { p: 'ember', key: 'draught' }, ifs: [], dos: [{ p: 'ember', key: 'shield', args: {} }] };
const verdict = (by: number, wish: Wished | undefined, word: Verdict['word'] = 'leave'): Verdict => ({ odds: { better: Math.sign(by) as 1, by, changes: [{ p: 'ember', key: 'light', by, gone: false }] }, minded: [], idle: false, word, ...(wish && { wish }) });

test('what helps a wish and costs something elsewhere is said with both, and what is in its way is not praised for the rest', () => {
  const { life } = opened();
  const x = fresh(draft, 900, 0);
  const [helps, hinders] = [verdict(-90, wished(9, 11)), verdict(90, wished(11, 9), 'rest')];
  expect([numberOf(game, helps), isBad(helps), doesHarm(helps), side(game, helps)]).toEqual(['2 more', false, false, 1]);
  expect(sayVerdict(game, life, x, helps)).toBe('Keep it, for more people. People: 11 with it, and 9 without it. It costs something elsewhere: all in all most nights are worse with it, by 9: less light.');
  expect([numberOf(game, hinders), isBad(hinders), doesHarm(hinders), side(game, hinders)]).toEqual(['2 fewer', true, true, -1]);
  expect(sayVerdict(game, life, x, hinders)).toBe('Let it rest, for more people. People: 9 with it, and 11 without it. It does good elsewhere: all in all most nights are better with it, by 9: more light.');
  for (const by of [-90, 0, 90]) for (const most of [0, 2]) expect(sayVerdict(game, life, x, verdict(by, wished(9, 11)), most)).toMatch(/^Keep it, for more people\. People: 11 with it, and 9 without it\.(?!.*(harm|luck))/);
  // What somebody minds more than any number is told where that is the price, and nothing is told as the price of itself.
  const born = { say: 'births, 8 a night and none without it', good: true, of: 'hamlet.born', often: { say: 'births', was: 0, now: 8 } };
  expect(sayVerdict(game, life, x, { ...hinders, minded: [born] })).toMatch(/ Births: 8 a night with it, and none without it\.$/);
  const dark: Wished = { ...subjectOf({ p: 'ember', part: 'light' }), was: 49, now: 40, differs: true, steady: true, never: false, way: -1, by: 9 };
  expect(sayVerdict(game, life, x, verdict(90, dark, 'rest'))).toBe('Let it rest, for more light. Without it: more light, by 9. It does good elsewhere: all in all most nights are better with it, by 9.');
  // One that makes no difference to it is not praised as if it did.
  expect(sayVerdict(game, life, x, { ...verdict(90, undefined), wanted: keyOfWish(PEOPLE) })).toBe('Keep it. Without it: less light.');
  // Without a wish all is as it was.
  expect(sayVerdict(game, life, x, verdict(90, undefined))).toBe('Keep it. Without it: less light.');
  expect(numberOf(game, verdict(90, undefined))).toBe('+9');
  // One of them has no name of its own.
  expect([wished(9, 11), wished(9, 10), wished(10, 9)].map((y) => sayMuch(game, y))).toEqual(['2 more people', 'more people, by 1', 'fewer people, by 1']);
  // Of what nobody can count it is said by how much.
  const light: Wished = { ...subjectOf({ p: 'ember', part: 'light' }), was: 40, now: 49, differs: true, steady: true, never: false, way: 1, by: 9 };
  expect([numberOf(game, verdict(90, light)), sayWished(game, life, light)]).toEqual(['+9', 'Without it: less light, by 9.']);
});

test('what costs much elsewhere is done for a wish only where the evening before says the same, and what costs little where it does not say the opposite', () => {
  expect([1, undefined, -1].map((then) => isAgainstIt(1, then, 150))).toEqual([false, true, true]);
  expect([1, undefined, -1].map((then) => isAgainstIt(1, then, 0))).toEqual([false, false, true]);
});

test('whatever is in the way of a wish comes before what is in the way of anything else, the worst first', () => {
  const session = opened();
  const habits = session.life.habits.filter((x) => x.on).slice(0, 4);
  const all = [verdict(-300, undefined, 'rest'), verdict(90, wished(11, 10), 'rest'), verdict(90, wished(13, 9), 'rest'), verdict(-50, wished(9, 11))];
  const of = (x: (typeof habits)[number]) => all[habits.indexOf(x)];
  expect(toDo(habits, of).map((x) => habits.indexOf(x))).toEqual([2, 1, 0]);
  // Among those that stand out for the good they do is what helps the wish, although nights are worse for it.
  expect(theFew({ life: { ...session.life, habits }, worked: session.worked } as Session, of, () => false).map((x) => habits.indexOf(x))).toEqual([2, 1, 0, 3]);
});

test('the evening says first what comes for the wish, and only then what comes for all places', () => {
  const odds = (by: number) => ({ better: Math.sign(by) as 1, by });
  expect(sayPromiseShort(20, odds(210), [], { say: '2 more people', way: 1 })).toBe('Your 20 changes: 2 more people, and better by 21.');
  expect(sayPromiseShort(1, odds(-40), [], { say: '2 more people', way: 1 })).toBe('Your change: 2 more people, but worse by 4.');
  expect(sayPromiseShort(20, odds(210), [], { say: '2 fewer people', way: -1 })).toBe('Your 20 changes: 2 fewer people, but better by 21.');
  expect(sayPromiseShort(20, odds(210), [], { say: 'more people', way: 0 })).toBe('Your 20 changes: better by 21, and no clear sign of more people.');
  expect(sayPromiseShort(20, odds(0), [], { say: 'more people', way: 0 })).toBe('Your 20 changes: much the same, and no clear sign of more people.');
  expect(sayPromiseShort(20, odds(210))).toBe('Your 20 changes: better by 21.');
});

test('of what rests, and of what is offered, it goes by the wish as well', () => {
  const { life } = opened();
  const [good, bad] = [wished(9, 11), wished(11, 9)];
  const what = (x: Wished, them = false) => sayWished(game, life, x, them);
  expect(sayWaking({ better: -1, by: -40, wish: good }, what(good, true), 'them')).toBe('Wake them. People: 11 with them, and 9 without them. All in all they would make most nights worse, by about 4.');
  expect(sayWaking({ better: 1, by: 40, wish: bad }, what(bad))).toMatch(/^Let it rest on\. People: 9 with it/);
  expect(isAgainst({ better: 1, wish: bad })).toBe(true);
  expect(isAgainst({ better: -1, wish: good })).toBe(false);
  expect(sayCure('“X”', { better: -1, by: -40, wish: good }, what(good))).toBe('People: 11 with it, and 9 without it. That comes of a suggestion, “X”. All in all most nights go worse for it, by about 4.');
  const lot = { key: 'wish', say: 'Two wait for the same.', all: life.habits.slice(0, 2), good: [], loud: true };
  const odds = verdict(-90, undefined).odds;
  expect(tellLot(game, life, lot, { odds, lost: [], minded: [], wish: bad })).toEqual({
    say: 'Two wait for the same.', does: 'Which of them can rest is for you to say.', more: 'People: 9 with them, and 11 without them. All in all most nights are worse without them, by 9: less light in the Ember.' });
  // What a place says of them is one thing however many sentences that has, and what is to be done stays beside it where others of whom it says the same do good.
  expect(tellLot(game, life, { ...lot, say: 'Three do the same too often: “It is said again. Nobody listens.”', good: life.habits.slice(2, 3) }, { odds: { ...odds, better: 0, by: 0, changes: [] }, lost: [], minded: [] })).toEqual({
    say: 'Three do the same too often: “It is said again. Nobody listens.”', does: 'They can all rest.', more: 'Without them it comes to the same. Another one does so as well, and stays: it may be missed on other nights.' });
});

test('with a wish the page of habits begins with who does most for it, a habit keeps its number, and without the wish all is as before', () => {
  const session = opened();
  const mine = session.life.habits.filter((x) => x.on && x.when.p === 'ember');
  session.life = { ...session.life, habits: mine };
  const judge = () => { run(judgeAll(game, session, () => {})); return mine.map((x) => ({ x, v: verdictOf(game, session, x)! })); };
  const before = judge();
  const said = sayAll(game, session);
  session.wants({ p: 'ember', part: 'light' });
  // Nothing is said of a wish before anybody has looked.
  expect(allJudged(game, session)).toBe(false);
  expect(mine.map((x) => verdictOf(game, session, x))).toEqual(mine.map(() => undefined));
  const after = judge();
  expect(after.map(({ v }) => v.odds)).toEqual(before.map(({ v }) => v.odds));
  const [most] = after.filter(({ v }) => v.wish?.way === 1).sort((a, b) => b.v.wish!.by - a.v.wish!.by);
  expect(most).toBeDefined();
  expect(sayAll(game, session)).toMatch(/^“.*” does most for more light/);
  // It is found again in the save.
  expect(verdictOf(game, session, most!.x)!.wish).toEqual(most!.v.wish);
  session.wants(undefined);
  expect(judge()).toEqual(before.map(({ x, v }) => ({ x, v: expect.objectContaining({ odds: v.odds, purpose: v.purpose, word: v.word }) })));
  expect(sayAll(game, session)).toBe(said);
});

test('what a habit does for the wish is asked again where another one is laid to rest beside it, and is what it was once that one is woken', () => {
  const session = opened();
  session.wants({ p: 'hamlet', part: 'wood' });
  const read = () => { run(judgeAll(game, session, () => {})); return new Map(session.life.habits.filter((x) => x.on).map((x) => [x.id, verdictOf(game, session, x)!.wish])); };
  const before = read();
  const [some] = [...before].filter(([, wish]) => wish);
  expect(some).toBeDefined();
  const other = session.life.habits.find((x) => x.on && !x.nature && x.when.p === 'hamlet' && !before.get(x.id))!;
  session.send({ do: 'rest', id: other.id, on: false });
  const without = read();
  expect(without.size).toBe(before.size - 1);
  expect(session.life.habits.filter((x) => x.on).map((x) => verdictOf(game, session, x)!.age)).toEqual([...without].map(() => undefined));
  session.send({ do: 'rest', id: other.id, on: true });
  expect(read()).toEqual(before);
  // Those that are in the way together wait for the same thing, and there is more of what is wanted without them.
  for (const { all, wish } of run(inTheirWay(game, session))) {
    expect(wish.way).toBe(-1);
    expect(all.length).toBeGreaterThan(1);
    expect(new Set(all.map((x) => `${x.when.p}.${x.when.key}`)).size).toBe(1);
  }
});

test('the morning answers what was wanted by its own count, and a life that is taken back has its wish again', () => {
  const night = (blown: number, light: number) => ({ counts: { 'ember.blown': blown }, parts: { ember: { light: [light] } } }) as never;
  const blown: Wish = { p: 'ember', tale: 'blown' };
  expect(sayWantedLast(game, blown, night(4, 0))).toBe('You wanted fewer times that a draught put it out: 4 last night.');
  expect(sayWantedLast(game, blown, night(4, 0), night(0, 0), { was: night(4, 0), undone: night(9, 0) })).toBe('You wanted fewer times that a draught put it out: 4 last night, and 9 without your changes.');
  const light: Wish = { p: 'ember', part: 'light' };
  expect(sayWantedLast(game, light, night(4, 500))).toBe('You wanted more light: the page goes through the night once more.');
  expect(sayWantedLast(game, light, night(4, 500), undefined, { was: night(4, 500), undone: night(4, 500) })).toBe('You wanted more light: 50 last night, with your changes or without.');
  const finished = readFileSync(new URL('./saves/v5-second-life-finished.json', import.meta.url), 'utf8');
  const session = opened(finished);
  session.wants(light);
  session.end([]);
  expect(session.life.no).toBe(3);
  expect(session.wish).toBeUndefined();
  session.takeBack();
  expect([session.life.no, session.wish]).toEqual([2, light]);
});

test('of all that can be wanted a dozen stand there at once, with what has been chosen among them', () => {
  const all = wishes(game, opened());
  const few = all.map((x) => atOnce(game, x));
  expect(few.flat().length).toBeLessThanOrEqual(12);
  expect(few.every((x) => x.length > 0)).toBe(true);
  const [village] = all.filter((x) => x.p === 'hamlet');
  const seldom = village!.all.find((x) => !atOnce(game, village!).includes(x))!;
  expect(atOnce(game, village!, seldom)).toContain(seldom);
});
