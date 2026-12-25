import { readFileSync } from 'node:fs';
import { afterEach, expect, test, vi } from 'vitest';
import { again, gain, judge, type Night } from '../src/core/again.ts';
import { changed, isForetold, latest, touch, undo, undoAll, type Evening, type Said } from '../src/core/evening.ts';
import { createGame, fresh } from '../src/core/game.ts';
import { livedWith } from '../src/core/habits.ts';
import type { Odds } from '../src/core/odds.ts';
import { read } from '../src/core/save.ts';
import type { Habit, HabitDraft, Life, Pastime } from '../src/core/types.ts';
import { pastimes } from '../src/pastimes/index.ts';
import type { Hamlet } from '../src/pastimes/hamlet/rules.ts';
import { rooms } from '../src/rooms.ts';
import { twists } from '../src/twists/index.ts';
import { loanOf, TASKS, tasksOf, withSlate } from '../src/twists/tasks.ts';
import { points } from '../src/ui/again.ts';
import { cameTo, extremes, missedIn, namesOf, sayChange, sayDeeds, sayLast, sayMine, sayName, sayPaid, sayRule, sayWas, sayWorth, morning, tidings, worthOfChange } from '../src/ui/morning.ts';
import { Reasons } from '../src/ui/why.ts';
import { foresee, isOutdatedPromise, moveOn, sayOutdated, nightAhead, oddsBetween, tonight } from '../src/ui/odds.ts';
import { SURE } from '../src/core/odds.ts';
import { sayHadIt, sayTurnedOver } from '../src/ui/since.ts';
import { keyOf } from '../src/ui/verdict.ts';
import { isStill } from '../src/ui/justnow.ts';
import { isKept, promisedIn, sayKept, sayMissed, sayMissedShort, sayPromiseShort, tryAll } from '../src/ui/promise.ts';
import { stoppedIn } from '../src/ui/invain.ts';
import { Session } from '../src/ui/session.ts';
import { goThrough, type Book } from '../src/ui/worth.ts';

afterEach(() => { vi.useRealTimers(); vi.unstubAllGlobals(); });

const game = createGame(pastimes, twists, rooms);
const HOUR = 3600;
/** Somebody with two dozen habits, the morning after, from before anybody took note of what they change. */
const old = readFileSync(new URL('./saves/v6-last-night.json', import.meta.url), 'utf8');

function page(text = old) {
  const stored = new Map([['ennui', text]]);
  vi.useFakeTimers({ now: (JSON.parse(text) as { wall: number }).wall, toFake: ['Date'] });
  vi.stubGlobal('localStorage', { getItem: (k: string) => stored.get(k) ?? null, setItem: (k: string, v: string) => stored.set(k, v) });
  const session = new Session(game);
  session.foresee = (a, b) => foresee(game, session, a, b);
  return session;
}
function sleep(session: Session, seconds = 8 * HOUR) {
  vi.advanceTimersByTime(seconds * 1000);
  session.catchUp();
}
/** What there is to know of the last absence. */
function gone(session: Session): Book {
  const waiting: (() => void)[] = [];
  vi.stubGlobal('requestAnimationFrame', (f: () => void) => waiting.push(f));
  const book = goThrough(game, session, () => true, () => {}, { tried: true })!;
  for (let f = waiting.shift(); f; f = waiting.shift()) f();
  return book;
}
function live(session: Session, habits: readonly Habit[]): Night {
  const nights = again(game, session.left!, habits, session.night()!.to);
  for (;;) {
    const { done, value } = nights.next();
    if (done) return value;
  }
}
const draftOf = ({ id, name, when, ifs, dos }: Habit): HabitDraft => ({ id, name, when, ifs, dos });

test('what was changed in an evening can be undone, one by one and all together, whatever it was', () => {
  const life = read(old, game.pastimes).life;
  const [a, b, c, d] = life.habits as [Habit, Habit, Habit, Habit];
  let [now, evening]: [readonly Habit[], Evening] = [life.habits, {}];
  const does = (next: readonly Habit[], moved?: number) => { [evening, now] = [touch(evening, now, next, moved), next]; };
  does(now.map((x) => (x === a ? { ...x, on: false } : x)));
  does(now.map((x) => (x === b ? { ...fresh({ ...draftOf(b), ifs: [], dos: c.dos }, b.id, life.now) } : x)));
  does(now.filter((x) => x !== c));
  does([...now.filter((x) => x !== d), d], d.id);
  const made = fresh({ ...draftOf(a), name: 'mine' }, life.nextHabit, life.now);
  does([...now, made]);
  expect(changed(now, evening).map((x) => x.how).sort()).toEqual(['forgotten', 'moved', 'new', 'rest', 'rewritten']);
  expect(livedWith(undoAll(now, evening))).toBe(livedWith(life.habits));
  expect(livedWith(undo(now, evening, made.id))).toBe(livedWith(now.filter((x) => x !== made)));
  // What is changed back is no change.
  does(now.map((x) => (x.id === a.id ? { ...x, on: true } : x)));
  expect(changed(now, evening).map((x) => x.how)).not.toContain('rest');
  // One press that has one take the place of another is one change.
  const next = touch({}, life.habits, [...life.habits.map((x) => (x === a ? { ...x, on: false } : x)), made]);
  expect(changed([...life.habits.map((x) => (x === a ? { ...x, on: false } : x)), made], next)).toEqual([{ id: made.id, how: 'instead' }]);
});

test('two that have taken each other’s place in one evening are no riddle without an end, and a line of them is one change', () => {
  const [a] = read(old, game.pastimes).life.habits as [Habit];
  const child = (id: number) => fresh({ ...draftOf(a), ifs: [{ p: 'ember', key: 'wax', op: 'atLeast', v: 300 }] }, id, 0);
  const off = { ...a, on: false };
  // It has its way, and then its parent is had back.
  const first = touch({}, [a], [off, child(90)]);
  const back = touch(first, [off, child(90)], [{ ...off, on: true }]);
  expect([back[a.id]!.for, back[90]!.for]).toEqual([90, a.id]);
  expect(changed([a], back)).toEqual([]);
  expect(livedWith(undoAll([a], back))).toBe(livedWith([a]));
  // It has its way, and then so has its own child.
  const third = touch(first, [off, child(90)], [off, { ...child(90), on: false }, child(91)]);
  const now = [off, { ...child(90), on: false }, child(91)];
  expect(changed(now, third)).toEqual([{ id: 91, how: 'instead' }]);
  expect(livedWith(undo(now, third, 91))).toBe(livedWith([a]));
  // A save can say anything.
  const odd = read(JSON.stringify({ ...JSON.parse(old), evening: { 1: { for: 2 }, 2: { for: 1 }, 3: { for: 3 } } }), game.pastimes);
  expect(changed(odd.life.habits, odd.evening!).length).toBeGreaterThan(0);
});

test('a save from before anybody took note says what was written since the last night, and nothing of an evening in which nothing was', () => {
  const save = read(old, game.pastimes);
  const { to } = save.life.past.at(-1)!;
  expect(save.evening).toEqual(Object.fromEntries(save.life.habits.filter((x) => x.made >= to).map((x) => [x.id, {}])));
  expect(save.tried).toBeUndefined();
  const session = page();
  sleep(session);
  expect(changed(session.left!.habits, session.tried!)).toEqual([]);
  expect(gone(session).undone).toBeUndefined();
  // Where there has been no night nobody knows which are of today.
  const first = JSON.parse(old) as { life: { past: unknown[] } };
  first.life.past = [];
  expect(read(JSON.stringify(first), game.pastimes).evening).toBeUndefined();
  // From then on it is known, and answered for on the first morning of all.
  const begun = page(JSON.stringify(first));
  const a = begun.life.habits.find((x) => x.on)!;
  begun.send({ do: 'rest', id: a.id, on: false });
  sleep(begun);
  expect(changed(begun.left!.habits, begun.tried!)).toEqual([{ id: a.id, how: 'rest' }]);
});

test('what is changed before a short break is still of the evening before the night, also with the page closed in between', () => {
  const session = page();
  const [a, b] = session.life.habits.filter((x) => x.on) as [Habit, Habit];
  session.send({ do: 'rest', id: a.id, on: false });
  sleep(session, 120);
  expect(session.tried).toBeUndefined();
  const later = page(session.text());
  later.send({ do: 'forget', id: b.id });
  sleep(later);
  expect(changed(later.left!.habits, later.tried!)).toEqual([{ id: a.id, how: 'rest' }, { id: b.id, how: 'forgotten' }]);
  const again = page(later.text());
  expect(again.tried).toEqual(later.tried);
  sleep(again);
  expect(again.tried).toEqual({});
});

test('whether a night kept to what had been promised is the night held against the same night without any of the changes', () => {
  const session = page();
  const [light, other] = [session.life.habits.find((x) => x.on && x.dos[0]!.key === 'light')!, session.life.habits.find((x) => x.on && x.dos[0]!.key !== 'light')!];
  expect(session.send({ do: 'write', habit: { ...draftOf(light), ifs: [{ p: 'ember', key: 'wax', op: 'atLeast', v: 300 }] } })).toBe(true);
  session.send({ do: 'rest', id: other.id, on: false });
  sleep(session);
  const { undone, was } = gone(session);
  const without = live(session, undoAll(session.left!.habits, session.tried!));
  expect(judge(undone!, was!)).toEqual(judge(without, was!));
  expect(cameTo(game, undefined, undone!, was!)).toEqual({ by: gain(without, was!) });
  // One that was rewritten and then laid to rest goes by the name it had on the nights when it did something.
  const later = { ...session.life, habits: session.life.habits.map((x) => (x.id === light.id ? { ...x, name: 'as it is', dos: other.dos } : x)) };
  expect(sayName(game, later, { ...light, name: 'as it was' })).toBe('“as it was”');
});

/** Somebody who has written seven habits since their last night, three of them anew. */
const busy = readFileSync(new URL('./saves/v5-pastime-2.json', import.meta.url), 'utf8');
test('of a save from before anybody took note, what was rewritten since the last night is known as it was', () => {
  const { life, left, evening } = read(busy, game.pastimes);
  const all = Object.entries(evening!);
  expect(all.length).toBe(7);
  const rewritten = all.filter(([, x]) => x.was);
  expect(rewritten.map(([id]) => Number(id))).toEqual([3, 10, 26]);
  for (const [id, { was }] of rewritten) expect(was).toMatchObject({ dos: left!.habits.find((x) => x.id === Number(id))!.dos });
  expect(new Set(changed(life.habits, evening!).map((x) => x.how))).toEqual(new Set(['new', 'rewritten']));
});

test('of a habit that is changed twice in an evening nobody has said what comes of both changes together', () => {
  const [a] = read(old, game.pastimes).life.habits as [Habit];
  const said: Said = { by: 30, p: 'ember', key: 'light', to: 5, on: 'most' };
  const once = touch({}, [a], [{ ...a, on: false }], undefined, said);
  expect(once[a.id]!.said).toEqual(said);
  expect(touch(once, [{ ...a, on: false }], [a], undefined, { ...said, by: -10 })[a.id]!.said).toBeNull();
});

function through<T>(work: Generator<void, T>): T {
  for (;;) {
    const { done, value } = work.next();
    if (done) return value;
  }
}
/** What the page of habits does while somebody is on it. */
const reads = (session: Session): Odds => through(tryAll(game, session));
test('the number that stands under the habits in the evening is the number of the morning, also when it is read after a short break', () => {
  for (const pause of [0, 120]) {
    const session = page();
    const light = session.life.habits.find((x) => x.on && x.dos[0]!.key === 'light')!;
    session.send({ do: 'rest', id: light.id, on: false });
    if (pause > 0) sleep(session, pause);
    const odds = reads(session);
    // Without a match a night of hours is far worse, and two minutes would not say so.
    expect(points(odds.by)).toBeGreaterThan(10);
    expect(sayPromiseShort(1, odds)).toContain(`Your change: worse by ${points(odds.by)}`);
    sleep(session);
    expect(sayKept(1, session.promised)).toContain(`Your change: worse by ${points(odds.by)}, you had been told.`);
  }
});

test('on a first evening the same is promised once somebody has come upon the nights to come, and a small number is none', () => {
  const first = JSON.parse(old) as { life: Life; left?: Life; evening?: Evening };
  first.life.past = [];
  delete first.left;
  first.evening = {};
  const begun = () => page(JSON.stringify(first));
  const rest = (session: Session) => {
    for (const key of ['light', 'feed']) session.send({ do: 'rest', id: session.life.habits.find((x) => x.on && x.dos[0]!.key === key)!.id, on: false });
  };
  const session = begun();
  rest(session);
  // Nobody has said anything, and nobody could.
  expect(session.night()).toBeUndefined();
  sleep(session);
  expect(session.promised).toBeUndefined();
  const later = begun();
  later.send({ do: 'lookBack', ahead: true });
  rest(later);
  const unread = page(later.text());
  sleep(unread);
  expect(unread.promised).toBeNull();
  const odds = reads(later);
  expect(sayPromiseShort(2, odds)).toContain(`Your 2 changes: worse by ${points(odds.by)}`);
  sleep(later);
  expect(changed(later.left!.habits, later.tried!)).toHaveLength(2);
  expect(sayKept(2, later.promised)).toContain(`Your 2 changes: worse by ${points(odds.by)}, you had been told.`);
  // Of what comes to less than can be counted on it is said that there is no difference.
  const idle = begun();
  idle.send({ do: 'lookBack', ahead: true });
  const [life, { habits }] = [tonight(game, idle), idle.life];
  const raw = (id: number) => through(oddsBetween(game, nightAhead(idle), { life, habits }, { life, habits: habits.map((x) => (x.id === id ? { ...x, on: false } : x)) }));
  const x = habits.find((y) => { if (!y.on || y.done === 0) return false; const { by, torn } = raw(y.id); return !torn && by !== 0 && Math.abs(by) < 50; })!;
  idle.send({ do: 'rest', id: x.id, on: false });
  expect(sayPromiseShort(1, reads(idle))).toMatch(/^Your change: much the same/);
  // With so few habits no number comes true often enough to be promised, whoever has seen all of it in a life before.
  const few = begun();
  few.life = { ...few.life, known: { 'rule:mind.ahead': true }, habits: few.life.habits.filter((y) => y.on).slice(0, 5) };
  few.send({ do: 'rest', id: few.life.habits[0]!.id, on: false });
  expect(isForetold(few.life)).toBe(false);
  sleep(few);
  expect(few.promised).toBeUndefined();
});

test('what somebody writes over the morning had no part in the night', () => {
  const calls = [{ at: 90, card: 1 }, { at: 130, card: 2 }];
  expect(stoppedIn({ made: 10, calls }, { to: 100 })).toBe(1);
  // Time stands still while the sheet is open.
  expect(stoppedIn({ made: 100, calls }, { to: 100 })).toBeUndefined();
  expect(stoppedIn({ made: 10, calls: [{ at: 130, card: 2 }] }, { to: 100 })).toBeUndefined();
});

test('a break of a quarter of an hour ends no evening after a night of eight hours, and it does for whoever is never gone for longer', () => {
  const session = page();
  sleep(session);
  const a = session.life.habits.find((x) => x.on)!;
  session.send({ do: 'rest', id: a.id, on: false });
  sleep(session, 900);
  expect(session.tried).toBeUndefined();
  sleep(session);
  expect(changed(session.left!.habits, session.tried!)).toEqual([{ id: a.id, how: 'rest' }]);
  for (let i = 0; i < 3; i++) sleep(session, 900);
  session.send({ do: 'rest', id: a.id, on: true });
  sleep(session, 900);
  expect(changed(session.left!.habits, session.tried!)).toEqual([{ id: a.id, how: 'woken' }]);
});

test('the morning answers the line of the evening in its own measure, with what the night would have been without the changes', () => {
  const said = (by: number, more: Partial<Said> = {}): Said => ({ by, to: 5, on: 'most', ...more });
  const bread = { say: 'Days without bread', of: ['hamlet.bare'], was: 41, now: 17, wanted: true as const };
  const wanted = said(83, { clear: bread });
  // One line in the evening, and the same one in the morning.
  expect(sayPromiseShort(18, { better: 1, by: 83 }, [], { say: '24 fewer days without bread', way: 1 })).toBe('Your 18 changes: 24 fewer days without bread, and better by 8.');
  expect(sayKept(18, wanted, { by: 40, has: 10, without: 33 })).toBe('Your 18 changes: 23 fewer days without bread, and you had been told 24. 10 with them, and 33 without.');
  expect(sayKept(18, wanted, { by: 40, has: 9, without: 33 })).toBe('Your 18 changes: 24 fewer days without bread, as you had been told. 9 with them, and 33 without.');
  expect(sayKept(1, wanted, { by: 40, has: 37, without: 33 })).toBe('Your change: 4 more days without bread, and you had been told 24 fewer. With it the night had 37, not 17.');
  expect(sayKept(2, wanted, { by: 40, has: 0, without: 0 })).toBe('Your 2 changes: no difference to days without bread, and you had been told 24 fewer. Even without them the night had none, not 41.');
  // A night that had hardly any of it had none to spare them.
  expect(sayKept(3, wanted, { by: 60, has: 0, without: 1 })).toBe('Your 3 changes: fewer days without bread, by 1, and you had been told 24. Even without them the night had 1, not 41.');
  // Where more had been promised a night with few of them was nothing that spared them any.
  expect(sayKept(2, { by: 40, to: 0, on: 'most', clear: { say: 'births', of: ['hamlet.born'], was: 20, now: 40, wanted: true } }, { by: 9, has: 38, without: 2 })).toBe('Your 2 changes: 36 more births, and you had been told 20. Without them the night had 2, not 20.');
  // What was lent is reason enough.
  expect(sayKept(3, wanted, { by: 60, has: 0, without: 1 }, false, true)).toMatch(/told 24\. None with them, and 1 without\. That was said without what was lent to you\.$/);
  // What else had been said stands behind it, and nothing where that was all.
  expect(sayKept(18, wanted, { by: 40, has: 10, without: 33 }, true)).toBe('Your 18 changes: better by 4, and you had been told 8.');
  expect(sayKept(18, said(83, { clear: { ...bread, wanted: undefined } as never }), { by: 40, has: 10, without: 33 })).toBe('Your 18 changes: better by 4, and you had been told 8.');
  expect(sayKept(18, said(83, { clear: { ...bread, wanted: undefined } as never }), { by: 40, has: 10, without: 33 }, true)).toMatch(/^Your 18 changes: 23 fewer days without bread/);
  expect(sayKept(2, said(83), { by: 40 }, true)).toBe('');
  // Nights have their number, and it says so where the night was the other way round.
  expect(sayKept(9, said(922), { by: 718 })).toBe('Your 9 changes: better by 72, and you had been told 92.');
  expect(sayKept(9, said(922), { by: 922 })).toBe('Your 9 changes: better by 92, as you had been told.');
  expect(sayKept(5, said(56), { by: -200 })).toBe('Your 5 changes: worse by 20, and you had been told better by 6.');
  expect([sayKept(5, said(0), { by: -200 }), sayKept(5, said(0), { by: 3 })]).toEqual(['Your 5 changes: worse by 20, and you had been told much the same.', 'Your 5 changes: much the same, as you had been told.']);
  // Where nobody had said anything that is said, and not that a promise was kept.
  expect([sayKept(14, null, { by: -70 }), sayKept(14, undefined, { by: -70 }), sayKept(1, said(0, { on: 'torn' }), { by: 70 })]).toEqual(['Your 14 changes: worse by 7. Nobody had said what would come of them.', 'Your 14 changes: worse by 7.', 'Your change: better by 7. Nobody could have said what would come of it.']);
  expect([sayKept(3, wanted), sayKept(3, null)]).toEqual(['Your 3 changes: 24 fewer days without bread, you had been told. The page goes through the night once more.', 'The page goes through the night once more.']);
});

test('a night that was clearly another than had been said is held against others, which say whether it was that night or what had been said', () => {
  expect([isKept(922, 718), isKept(60, 20), isKept(320, -12), isKept(56, -200)]).toEqual([true, true, false, false]);
  expect(sayMissed(320, 300)).toBe('That was one night. Eight others from that evening are better by 30, on average.');
  expect([sayMissedShort(5, 320, -12, 300, 'more light'), sayMissedShort(1, 320, -12, 300, 'more light'), sayMissedShort(5, 320, -12, 300), sayMissedShort(5, 320, -12, 2), sayMissedShort(5, 320, 900, 300)])
    .toEqual(['On other nights they bring more light.', 'On other nights it brings more light.', 'Other nights are as you had been told.', 'That was no longer so as you left.', '']);
  // What they do on other nights and did not on this one, and not what they do most.
  const night = (light: number, food: number) => ({ parts: { ember: { '': [0], light: [light], food: [food] } } });
  expect(missedIn([night(100, 100), night(110, 390)], Array.from({ length: 8 }, () => [night(100, 100), night(200, 400)] as const))).toEqual({ p: 'ember', key: 'light', by: 100, gone: false });
  expect(missedIn([night(100, 100), night(200, 400)], [[night(100, 100), night(200, 400)]])).toBeUndefined();
  expect(sayMissed(320, 2)).toBe('That was not so any more as you left: eight other nights that begin at that moment are much the same, on average.');
});

test('the way back from a press is there only for as long as that is still so', () => {
  const session = page();
  const { id } = session.life.habits.find((x) => x.on)!;
  const undo = { do: 'rest', id, on: true } as const;
  expect(isStill(game, session.life, undo)).toBe(false);
  session.send({ do: 'rest', id, on: false });
  expect(isStill(game, session.life, undo)).toBe(true);
  // Whoever has woken it elsewhere is not told that it rests, nor is whoever has forgotten it.
  session.send(undo);
  expect(isStill(game, session.life, undo)).toBe(false);
  session.send({ do: 'rest', id, on: false });
  session.send({ do: 'forget', id });
  expect(isStill(game, session.life, undo)).toBe(false);
});

test('what was lent for a night takes nothing from what the player is said to have changed in the evening', () => {
  const session = page();
  const [a, b] = session.life.habits.filter((x) => x.on) as [Habit, Habit];
  // Both were written in the evening, and one of them rests for the night.
  const [own, tried] = [session.life.habits, { [a.id]: {}, [b.id]: {} }];
  expect(namesOf(game, session.life, own, tried)).toHaveLength(2);
  const left = { ...session.life, habits: own.map((x) => (x.id === a.id ? { ...x, on: false } : x)), pastimes: { ...session.life.pastimes, [TASKS]: { v: 1, opened: 0, folded: false, next: 0, s: { slate: { drafts: [], struck: [a.id] }, out: { lent: [], rest: [a.id] } } } } } as Life;
  expect(namesOf(game, session.life, left.habits, tried)).toHaveLength(1);
  expect(namesOf(game, session.life, loanOf(left)!.own, tried)).toHaveLength(2);
});

test('the morning tells what has become well since the evening, and how those fared whom somebody looks after, the good of it first', () => {
  const session = page();
  const { left } = session;
  const s = left!.pastimes.hamlet!.s as Hamlet;
  const [was, now] = [{ ...s, lost: ['candles', 'letters'] as Hamlet['lost'] }, { ...s, lost: [] as Hamlet['lost'] }];
  const life = (x: Hamlet): Life => ({ ...left!, firsts: { ...left!.firsts, 'tale:hamlet.born': 1, 'tale:hamlet.strayed': 1 }, pastimes: { ...left!.pastimes, hamlet: { ...left!.pastimes.hamlet!, s: x } } });
  const say = (a: Hamlet, b: Hamlet, most = 9) => tidings(game, { left: life(a), life: life(b) }, most).map((x) => x.say);
  expect(say(was, now)).toEqual(['Nothing is forgotten any more.']);
  expect(say(now, now)).toEqual([]);
  expect(say(was, now, 0)).toEqual([]);
});

test('the closed line of an evening says what comes of it before anything else, and all of it fits a phone', () => {
  const odds = (by: number) => ({ better: Math.sign(by) as 1, by });
  const [lost, won] = [{ say: 'fewer births', way: -1 }, { say: 'more people', way: 1 }] as const;
  const long = { say: 'more people who left with what they came with', way: -1 } as const;
  // A price has its name there, or is not brought up: that there is one says nothing by itself.
  expect(sayPromiseShort(14, odds(220), [won, lost])).toBe('Your 14 changes: better by 22, but fewer births.');
  expect(sayPromiseShort(1, odds(220), [long])).toBe('Your change: better by 22, but more people who left with what they came with.');
  expect(sayPromiseShort(1, odds(40), [won])).toBe('Your change: better by 4.');
  expect(sayPromiseShort(1, odds(-40), [won])).toBe('Your change: worse by 4, but more people.');
  // Without a number what is clear is the answer, and only where nothing is it is said that it comes to the same.
  expect(sayPromiseShort(2, odds(0), [won, lost])).toBe('Your 2 changes: more people.');
  expect(sayPromiseShort(1, odds(0), [long])).toBe('Your change: more people who left with what they came with.');
  const far = { apart: 83 };
  expect(sayPromiseShort(11, { ...odds(0), ...far })).toBe('Your 11 changes: much the same, give or take 8.');
  expect(sayPromiseShort(10, { ...odds(660), ...far }, [lost])).toBe('Your 10 changes: better by 66, give or take 8, but fewer births.');
  expect(sayPromiseShort(1, { ...odds(660), ...far }, [long])).toBe('Your change: better by 66, but more people who left with what they came with.');
  expect(sayPromiseShort(1, { ...odds(40), apart: 4 })).toBe('Your change: better by 4.');
  for (const by of [-1230, 1230]) for (const all of [[], [won], [lost], [won, lost], [long], [long, lost]]) expect(sayPromiseShort(2, { ...odds(by), ...far }, all).length).toBeLessThanOrEqual(80);
});

test('a rule of the evening is named with what it did and what it is worth, good or bad', () => {
  const worth = (better: -1 | 0 | 1, by: number, more = {}) => ({ odds: { better, by, changes: [], ...more }, idle: false });
  expect(sayRule('“X”', 'new', 95, 90) + sayWorth(worth(-1, -80))).toBe('You wrote “X”. It did something 90 times, and did harm by about 8');
  expect(sayWorth(worth(-1, -80), 'less light')).toBe(', and did harm by about 8: less light');
  expect(sayRule('“X”', 'rewritten', 9, 1) + sayWorth(worth(1, 31))).toBe('You rewrote “X”. It did something once, and did good by about 3');
  expect(sayRule('“X”', 'woken', 9) + sayWorth({ ...worth(0, 0), idle: true })).toBe('You woke “X”. It was called 9 times and did nothing');
  expect(sayRule('“X”', 'new', 0)).toBe('You wrote “X”. Nothing called it');
  // Of one that was there before that is the change, and the list can say of the habit itself that it is to be kept.
  expect([sayWorth(worth(-1, -80), 'less light', 'as you had it'), sayWorth(worth(0, 0), '', 'as you had it')]).toEqual([', and is worse than as you had it by about 8: less light', ', and it comes to the same as you had it']);
  expect(sayWorth(worth(0, 0))).toBe(', and it comes to much the same');
  expect(sayWorth(worth(0, 0, { torn: true }))).toBe(', which helps on some nights, and does harm on others');
  expect(sayRule('“X”', 'new')).toBe('You wrote “X”.');
  expect(sayRule('“X”', 'instead')).toBe('You chose “X”.');
});

test('a number that is clearly another than the one somebody went to bed over says what that was, and that there is less for the habit to do now', () => {
  const undone = (was: number, now: number) => ({ of: { p: 'hamlet', key: 'grown' }, shows: ['undone'], was, now, differs: true, steady: true, never: false });
  const worth = (by: number, purpose?: ReturnType<typeof undone>, more = {}) => ({ odds: { better: Math.sign(by) as -1 | 0 | 1, by, changes: [], ...more }, purpose });
  expect(sayWas(game, worth(150, undone(385, 11)), worth(60, undone(13, 7)))).toBe('Last evening that was +15, with 385 days on which work was left undone without it and not 13: there is less for it to do now.');
  expect(sayWas(game, worth(60, undone(13, 7)), worth(150, undone(385, 11)))).toMatch(/with 13 days on which work was left undone without it and not 385: there is more for it to do now\.$/);
  expect([sayWas(game, worth(150, undone(14, 7)), worth(-60, undone(13, 7))), sayWas(game, worth(0), worth(60))]).toEqual(['Last evening that was +15.', 'Last evening it came to the same.']);
  // What chance makes of a number is no other number, and what goes either way has none.
  expect([sayWas(game, worth(100), worth(60)), sayWas(game, undefined, worth(60)), sayWas(game, worth(150), worth(0, undefined, { torn: true }))]).toEqual(['', '', '']);
});

test('of several that were changed the best and the worst are named, each with what came of it before a long name', () => {
  const { habits } = read(old, game.pastimes).life;
  const one = (at: number, by: number, did = 5, called = 9) => ({ x: habits[at]!, v: { odds: { better: Math.sign(by) as -1 | 0 | 1, by, changes: [] }, minded: [], idle: did === 0 }, called, did, good: by > 0 });
  const [good, better, bad, idle, same] = [one(0, 30), one(1, 90), one(2, -80), one(3, 0, 0, 212), one(4, 0)];
  expect(extremes([good, better, bad, idle, same])).toEqual({ best: better, worst: bad });
  expect(extremes([good, idle, same])).toEqual({ best: good, worst: idle });
  expect(extremes([same])).toEqual({});
  // What does what it was written for is no failure where nights come to the same.
  const useful = { ...same, good: true };
  expect(extremes([bad, useful])).toEqual({ best: useful, worst: bad });
  expect(sayMine('“X”', 'Best of what you changed', useful, 'Coughs: 1 last night, and 8 a night without it.')).toBe('Best of what you changed: “X”. Coughs: 1 last night, and 8 a night without it.');
  // Whoever makes the difference to how many there are of somebody comes before any number.
  expect(extremes([good, better, same], { h: same.x, by: 3 })).toEqual({ best: same });
  expect(extremes([good, better, same], { h: same.x, by: -3 })).toEqual({ best: better, worst: same });
  // One that has just been praised for the best of the night is the worst only where most nights are worse for it, and then somebody else can have that place.
  expect(extremes([good, better, same], { h: same.x, by: -1 }, [same.x.id])).toEqual({ best: better });
  expect(extremes([good, better, idle, same], { h: same.x, by: -1 }, [same.x.id])).toEqual({ best: better, worst: idle });
  expect(extremes([good, better, bad], { h: bad.x, by: -1 }, [bad.x.id])).toEqual({ best: better, worst: bad });
  // That it is another matter than what has just been told of it is said also where there is no room for all of that.
  expect(sayMine('“X”', 'Still the best of what you changed', better)).toBe('Still the best of what you changed, by about 9: “X”.');
  expect(sayMine(`“${'long '.repeat(12)}”`, 'Still the best of what you changed', better, 'Coughs: 1, and 8.')).toMatch(/^Still the best: “long/);
  expect(sayMine(`“${'long '.repeat(12)}”`, 'Still the best of what you changed', better, 'More people for it on nights, by 1.')).toMatch(/^Best: “long.+by 1\.$/);
  // A number that is of the change says so, but where what is said of it does: a long name leaves no room for that, and then it has to.
  const [change, aim] = [{ ...better, than: 'as you had it', done: 'rewritten' }, 'Coughs passed on: 2 last night, and 29 a night as you had it.'];
  expect(sayMine('“X”', 'Best of what you changed', change, aim)).toBe(`Best of what you changed: “X”. ${aim}`);
  expect(sayMine('“Put someone from the Chandlery at the Wood”', 'Best of what you changed', change, aim)).toBe('Best of what you changed, by about 9: “Put someone from the Chandlery at the Wood”, rewritten.');
  // One that is to be kept all the same is not called the worst.
  expect(extremes([good, better], { h: good.x, by: -3 })).toEqual({ best: better });
  expect(sayMine('“X”', 'Best of what you changed', better)).toBe('Best of what you changed, by about 9: “X”.');
  expect(sayMine('“X”', 'Best of what you changed', better, 'Dishes that ran over: 2 last night, and 10 a night without it.')).toBe('Best of what you changed: “X”. Dishes that ran over: 2 last night, and 10 a night without it.');
  expect(sayMine(`“${'long '.repeat(12)}”`, 'Worst', bad, 'Dishes that ran over: 12 last night, and 10 a night without it.')).toMatch(/^Worst, by about 8: “long/);
  expect(sayMine('“X”', 'Worst', bad, '', undefined, 'less light')).toBe('Worst, by about 8, less light: “X”.');
  expect([sayMine('“X”', 'Worst', idle), sayMine('“X”', 'Worst', { ...idle, called: 0 })]).toEqual(['Called 212 times for nothing: “X”.', 'Never called: “X”.']);
});

test('what was changed in a life before it was brought here, or by a clock that is hours ahead, is nothing that was changed on this evening', () => {
  const session = page();
  const [a, b] = session.life.habits.filter((x) => x.on) as [Habit, Habit];
  session.send({ do: 'rest', id: a.id, on: false });
  session.promises({ by: 40, to: 5, on: 'most' });
  const text = session.text();
  const other = page();
  other.bring(text);
  expect(other.evening).toEqual({});
  other.send({ do: 'rest', id: b.id, on: false });
  sleep(other);
  expect(changed(other.left!.habits, other.tried!)).toEqual([{ id: b.id, how: 'rest' }]);
  expect(other.promised).toBeNull();
  // Whoever goes on by the same clock is on the same evening, also where that has been put right by a few minutes.
  const goesOn = (behind: number) => {
    page(text);
    vi.setSystemTime(Date.now() - behind * 1000);
    return Object.keys(new Session(game).evening);
  };
  expect(goesOn(300)).toEqual([String(a.id)]);
  expect(goesOn(5 * HOUR)).toEqual([]);
});

test('the morning promises what the evening has said of all changes together, and never adds anything up', () => {
  const session = page(busy);
  sleep(session);
  const [a, b, c] = session.life.habits.filter((x) => x.on) as [Habit, Habit, Habit];
  const said: Said = { by: 90, to: session.night()!.to, p: 'hamlet', key: 'grain', on: 'most' };
  session.send({ do: 'rest', id: a.id, on: false });
  session.send({ do: 'rest', id: b.id, on: false });
  session.promises(said);
  // It is of that evening after a short break and with the page closed in between as well.
  sleep(session, 120);
  const later = page(session.text());
  sleep(later);
  expect(later.promised).toEqual(said);
  expect(page(later.text()).promised).toEqual(said);
  // What was changed after that was never answered for.
  const over = page(session.text());
  over.send({ do: 'rest', id: c.id, on: false });
  sleep(over);
  expect(over.promised).toBeNull();
  expect(latest(over.left!.habits, over.tried!, [a.id, b.id, c.id])).toBe(c.id);
  // One evening says nothing of the next.
  sleep(over);
  expect(over.promised).toBeUndefined();
});

test('a save from before anybody kept a promise loads, and its morning claims none', () => {
  const now = JSON.parse(busy) as { evening?: Evening };
  const { evening } = read(busy, game.pastimes);
  // As it was written then: what was promised of each, and nothing of all.
  now.evening = Object.fromEntries(Object.entries(evening!).map(([id, x]) => [id, { ...x, said: { by: 30, to: 5, on: 'most' } }]));
  const session = page(JSON.stringify(now));
  sleep(session);
  expect(session.promised).toBeUndefined();
  expect(Object.values(session.tried!).every((x) => x.said!.by === 30)).toBe(true);
  // What was written last is known by when that was.
  const ids = Object.keys(session.tried!).map(Number);
  const made = (id: number) => session.left!.habits.find((x) => x.id === id)!.made;
  expect(made(latest(session.left!.habits, session.tried!, ids)!)).toBe(Math.max(...ids.map(made)));
});

test('a village without grain is told of once, and again only after days, when it is worse, or when it had some in between', () => {
  const session = page();
  const s = () => session.life.pastimes.hamlet!.s as Hamlet;
  const lacks = (grain: number, fuel: number) => {
    Object.assign(s(), { grain, fuel, day: 20 });
    // Somebody is in the Field, or that is a lack of its own.
    s().people[0]!.at = 'field';
    return session.lacks().filter((x) => x.p === 'hamlet').map((x) => x.say);
  };
  expect(lacks(900, 900)).toEqual([]);
  expect(lacks(0, 900)).toEqual(['There is no grain.']);
  expect(lacks(0, 900)).toEqual([]);
  expect(lacks(0, 0)).toEqual(['There is no grain. There is no wood, and it is winter.']);
  expect(lacks(0, 0)).toEqual([]);
  expect((JSON.parse(session.text()) as { lacked: object }).lacked).toHaveProperty('hamlet');
  session.life = { ...session.life, now: session.life.now + 3 * 86_400 };
  expect(lacks(0, 900)).toEqual(['There is no grain.']);
  expect(lacks(900, 900)).toEqual([]);
  expect(lacks(0, 900)).toEqual(['There is no grain.']);
});

test('that nobody answers something is no news to whoever has had a habit wait for something else instead', () => {
  const session = page();
  const shield = session.life.habits.find((x) => x.on && x.when.key === 'draught')!;
  expect(session.send({ do: 'write', habit: { ...draftOf(shield), when: { p: 'ember', key: 'smoke' } } })).toBe(true);
  expect(session.life.habits.some((x) => x.on && x.when.key === 'draught')).toBe(false);
  // The evening goes on after a short break, and so does what was cured in it.
  sleep(session, 900);
  expect(session.cured(session.night()!.to)).toEqual(['ember.draught']);
  for (let i = 0; i < 2; i++) {
    sleep(session);
    expect(session.cured(session.night()!.to)).toEqual(['ember.draught']);
  }
  const back = session.life.habits.find((x) => x.id === shield.id)!;
  session.send({ do: 'write', habit: { ...draftOf(back), when: shield.when } });
  sleep(session);
  expect(session.cured(session.night()!.to)).toEqual([]);
});

test('the words for what somebody did', () => {
  expect(sayDeeds([])).toBe('');
  expect(sayDeeds([{ how: 'rewritten', name: '“X”' }])).toBe('Before you left you rewrote “X”.');
  expect(sayDeeds([{ how: 'rest', name: '“X”' }, { how: 'rest', name: '“Y”' }])).toBe('Before you left you laid 2 habits to rest.');
  expect(sayDeeds([{ how: 'rest', name: '“X”' }, { how: 'new', name: '“Y”' }])).toBe('Before you left you changed 2 habits.');
});


test('what habits used up of the ennui in a night is known to the last bit, with whoever took most of it named', () => {
  const session = page();
  const x = session.left!.habits.find((y) => y.on && y.dos[0]!.key === 'light')!;
  // Whoever strikes a match pays for it here.
  const dear = createGame(pastimes.map((p) => (p.id === 'ember' ? { ...p, deeds: { ...p.deeds, light: { ...p.deeds.light!, act: (s, args, ctx) => { ctx.spend(2, 'for a match'); return p.deeds.light!.act(s as never, args, ctx); } } } } as Pastime : p)), twists, rooms);
  const left = { ...session.left!, ennui: 5000 };
  const why = new Reasons(dear);
  const nights = again(dear, left, left.habits, session.night()!.to, why);
  for (let next = nights.next(); !next.done; next = nights.next());
  const all = why.paid.get(x.id)!;
  const paid = [...why.paid.values()].flat().reduce((n, y) => n + y.n, 0);
  expect(all[0]).toEqual({ n: 2, what: 'for a match' });
  const later = dear.step(left, { do: 'pass', to: session.night()!.to });
  expect(paid).toBe(5000 - later.ennui);
  expect(sayPaid(game, session.life, 518, new Map([[x.id, [{ n: 200 }, { n: 109 }]], [-7, [{ n: 26 }]]]))).toMatch(/^Your habits used up 335 of your 518 ennui, 309 of it by “.+”\.$/);
  expect(sayPaid(game, session.life, 518, new Map([[-7, [{ n: 26 }]]]))).toBe('Your habits used up 26 of your 518 ennui, all of it by a habit since forgotten.');
});

test('what the evening had promised with a number is answered with the number of the night', () => {
  const heard = { say: 'times nobody listened any more', of: ['cipher.worn'], was: 93, now: 0 };
  const night = (n: number, people: number): Night => ({ counts: { 'cipher.worn': n }, parts: { hamlet: { people: [(people - 1) * each, (people + 1) * each] } }, fared: {}, wrongs: [] }) as unknown as Night;
  const { each } = game.pastimes.get('hamlet')!.fares!.counted!.people!;
  expect(cameTo(game, heard, night(93, 8), night(4, 11))).toMatchObject({ has: 4, without: 93 });
  // How many there are is an average of the night.
  const people = { say: 'people', of: ['hamlet.people'], was: 8, now: 11, there: true as const };
  expect(cameTo(game, people, night(93, 8), night(4, 11))).toMatchObject({ has: 11, without: 8 });
  // What the only change is for comes first, then what somebody minds, and what merely happens more often last.
  const minded = { say: 'births', good: true, of: 'hamlet.born', often: { say: 'births', was: 9, now: 26 } };
  expect(promisedIn([minded], heard)).toEqual({ say: 'births', of: ['hamlet.born'], was: 9, now: 26 });
  expect(promisedIn([], heard)).toEqual(heard);
  expect(promisedIn([minded], undefined, people)).toEqual(people);
  expect(promisedIn([{ say: 'less light', good: false }])).toBeUndefined();
});

test('what has been read of an evening stays so for as long as nothing is changed, also on the next page and hours later', () => {
  const session = page(busy);
  const [a, b] = session.life.habits.filter((y) => y.on) as [Habit, Habit];
  session.send({ do: 'rest', id: a.id, on: false });
  session.promises({ by: 40, to: 5, on: 'most', say: 'Your change: better by 4.' });
  session.send({ do: 'pass', to: session.life.now + 2 * HOUR, here: true, at: 'ember' });
  const later = page(session.text());
  expect([session.promise?.say, later.promise?.say]).toEqual(['Your change: better by 4.', 'Your change: better by 4.']);
  // It is asked again once half of the village has gone, and so it is where something else is changed.
  const anew = page(session.text());
  tonight(game, anew);
  const place = anew.life.pastimes.hamlet!;
  const { people } = place.s as { people: unknown[] };
  anew.life = { ...anew.life, now: anew.life.now + 60, pastimes: { ...anew.life.pastimes, hamlet: { ...place, s: { ...(place.s as object), people: people.slice(0, Math.floor(people.length / 2)) } } } };
  expect(moveOn(game, anew)).toBe(true);
  // It says what has changed, or nothing where that is so no more.
  expect(sayOutdated(anew)).toMatch(/^There (is|are) \d+ people in the Hamlet by now, where there were \d+\.$/);
  expect(sayOutdated({ promise: anew.promise, life: session.life })).toBe('');
  // Until then it is what they have been told.
  expect([anew.promise?.say, isOutdatedPromise(anew)]).toEqual(['Your change: better by 4.', true]);
  anew.promises({ by: 20, to: 5, on: 'most', say: 'Your change: better by 2.' });
  expect(isOutdatedPromise(anew)).toBe(false);
  later.send({ do: 'rest', id: b.id, on: false });
  expect(later.promise).toBeNull();
});

test('of several changes twice as many nights are asked, and where those do not agree it comes to the same', () => {
  const session = page(busy);
  for (const x of session.life.habits.filter((y) => y.on).slice(0, 2)) session.send({ do: 'rest', id: x.id, on: false });
  const odds = through(tryAll(game, session));
  expect(odds.nights).toBe(8);
  expect(odds.torn).toBeUndefined();
  expect(odds.apart).toBeGreaterThanOrEqual(0);
  expect(session.promise?.on).toBe('most');
});

test('the number of an evening is kept with its promise, and a save from before there was one says what it said', () => {
  const [session, before] = [page(busy), page(busy)];
  const clear = { say: 'births', of: ['hamlet.born'], was: 9, now: 26 };
  for (const [x, said] of [[session, { by: 0, to: 5, on: 'torn', clear }], [before, { by: 0, to: 5, on: 'torn' }]] as [Session, Said][]) {
    x.send({ do: 'rest', id: x.life.habits.find((y) => y.on)!.id, on: false });
    x.promises(said);
    const later = page(x.text());
    sleep(later);
    expect(page(later.text()).promised).toEqual(said);
  }
});

const whole = <T>(all: Generator<unknown, T>): T => { for (;;) { const { done, value } = all.next(); if (done) return value as T; } };
const candle = (when: string, key: string): HabitDraft => ({ name: `${when} ${key}`, when: { p: 'ember', key: when }, ifs: [], dos: [{ p: 'ember', key, args: {} }] });

/** Has this lent for the night, for whatever somebody asks for. */
function lend(session: Session, drafts: HabitDraft[], struck: number[] = []) {
  const slate = { drafts, struck, lent: true as const };
  const s = { tries: [], dropped: [], done: {}, shut: false, wait: 0, tally: null, was: null, last: null, judged: 0, out: null, gifts: [], marks: 0, egg: 0, about: '', at: 0, loan: [], ...(tasksOf(session.life) ?? {}) };
  session.life = { ...session.life, pastimes: { ...session.life.pastimes, [TASKS]: { ...(session.life.pastimes[TASKS] ?? { v: 3, opened: 0, folded: false, next: 1e9 }), s: { ...s, now: { p: 'ember', key: 'box', d: { n: 12 }, at: session.life.now, nights: 0 }, slate } } } } as Life;
  return slate;
}
test('the evening promises the night that comes, with what is lent for it, and says anew what it comes to once something is lent', () => {
  const session = page();
  const light = session.life.habits.find((x) => x.on && x.when.key === 'dark' && x.dos[0]!.key === 'light')!;
  session.send({ do: 'rest', id: light.id, on: false });
  const alone = whole(tryAll(game, session));
  expect(session.promise!.lent).toBeUndefined();
  // Somebody lends a match for the dark: then it makes less of a difference that one's own rests.
  const slate = lend(session, [candle('dark', 'light')]);
  const lent = whole(tryAll(game, session));
  expect(session.promise!.lent).toBe(true);
  expect(Math.abs(lent.better * lent.by)).toBeLessThan(Math.abs(alone.by) / 2);
  const [life, seconds] = [tonight(game, session), nightAhead(session)];
  const eve = (all: readonly Habit[]) => ({ life, habits: withSlate(all, slate, session.life.now) });
  expect(lent.by).toBe(whole(oddsBetween(game, seconds, eve(undoAll(session.life.habits, session.evening)), eve(session.life.habits))).by);
  // Whoever had been told before that reads why the night was another one.
  const said = { by: 1055, to: 0, on: 'most' } as const;
  expect(sayKept(14, said, { by: 628 }, false, true)).toBe('Your 14 changes: better by 63, and you had been told 106. That was said without what was lent to you.');
  expect(sayKept(14, { ...said, lent: true }, { by: 628 }, false, true)).toBe('Your 14 changes: better by 63, and you had been told 106.');
});

test('a number that one night can take back altogether says on how many nights it is so, and not how far off it can be', () => {
  const odds = { better: 1, by: 70, nights: 8 } as const;
  expect(sayPromiseShort(2, { ...odds, apart: 70, agree: 7 })).toBe('Your 2 changes: better by 7, on 7 of 8 nights.');
  expect(sayPromiseShort(2, { ...odds, by: 700, apart: 70, agree: 8 })).toBe('Your 2 changes: better by 70, give or take 7.');
  expect(sayPromiseShort(2, { ...odds, better: 0, by: 0, apart: 70, agree: 0 })).toBe('Your 2 changes: much the same, give or take 7.');
});

test('a habit that was rewritten is told by what the change came to, also where it does nothing at all any more', () => {
  const session = page();
  const light = session.life.habits.find((x) => x.on && x.when.key === 'dark' && x.dos[0]!.key === 'light')!;
  // As it was it put the candle out in the dark; it waits for what never comes now, and that is the good of it.
  const bad = fresh({ ...draftOf(light), id: undefined, name: 'bad', when: { p: 'ember', key: 'draught' }, dos: [{ p: 'ember', key: 'trim', args: {} }] } as never, session.life.nextHabit, session.life.now);
  session.send({ do: 'write', habit: { name: bad.name, when: bad.when, ifs: [], dos: bad.dos } });
  const mine = session.life.habits.at(-1)!;
  sleep(session);
  session.send({ do: 'write', habit: { ...draftOf(mine), ifs: [{ p: 'ember', key: 'force', op: 'atLeast', v: 9 }] } as never });
  const now = session.life.habits.find((x) => x.id === mine.id)!;
  sleep(session);
  const seconds = session.night()!.to - session.night()!.from;
  const x = session.left!.habits.find((y) => y.id === mine.id)!;
  expect(changed(session.left!.habits, session.tried!)).toEqual([{ id: mine.id, how: 'rewritten' }]);
  const v = whole(worthOfChange(game, session, x, seconds));
  const own = whole(oddsBetween(game, seconds, { life: session.left!, habits: session.left!.habits.filter((y) => y !== x) }, { life: session.left!, habits: session.left!.habits }, SURE));
  expect([now.ifs.length, v.odds.better, own.better]).toEqual([1, 1, 0]);
  expect(sayChange({ v, than: 'as you had it' })).toBe(`Nights that begin as that one did are better like that than as you had it, by about ${points(v.odds.by)}.`);
});

test('what the evening had said of the one that was changed last stands beside what came of it', () => {
  const clear = { say: 'Days on which work was left undone', of: ['hamlet.undone'], was: 297, now: 95 };
  expect(sayLast('“X”', clear, { by: 9, has: 160, without: 304 })).toBe('“X”, changed last: 144 fewer days on which work was left undone, and you had been told 202. 160 with it, and 304 without.');
  expect(sayLast('“X”', clear, { by: 9, has: 6, without: 4 }, true)).toBe('“X”, changed last: 2 more days on which work was left undone, and you had been told 202 fewer. 6 with it, and 4 without. That was said without what was lent to you.');
  expect(sayLast('“X”', clear)).toBe('“X”, changed last: the page goes through the night without it.');
});

test('what was said of a habit in the evening is known in the morning, and whoever is told the opposite is told what is another by then', () => {
  const session = page();
  const [x, y] = session.life.habits.filter((h) => h.on) as [Habit, Habit];
  const purpose = { of: x.when, shows: ['blown'], was: 9, now: 2, differs: true, steady: true, never: false };
  const worth = { odds: { better: 1, by: 40, nights: 4, changes: [] }, minded: [], idle: false };
  session.judged = { at: session.life.now, worth: [[keyOf(x), { ...worth, purpose: { ...purpose, of: { p: 'ember', key: 'draught' } } }], [keyOf(y), { ...worth, odds: { ...worth.odds, better: -1, by: -40 } }]], words: [[keyOf(y), { word: 'rest' }]], tried: '' };
  expect(session.foretold).toBeUndefined();
  sleep(session);
  expect(session.foretold).toEqual({ [x.id]: { side: 1, clear: { say: 'Times that a draught put it out', of: ['ember.blown'], was: 9, now: 2 } }, [y.id]: { side: -1 } });
  const [mine, other] = [x, y].map(({ id }) => session.life.habits.find((h) => h.id === id)!) as [Habit, Habit];
  expect(whole(sayTurnedOver(game, session, mine, -1))).toMatch(/^Last evening it was to be kept: .+\.$/);
  expect(whole(sayTurnedOver(game, session, other, 1))).toMatch(/^Last evening it was to rest: .+\.$/);
  // Who is told the same, or has written it anew since, is told nothing.
  expect(whole(sayTurnedOver(game, session, mine, 1))).toBe('');
  expect(whole(sayTurnedOver(game, session, { ...mine, made: session.life.now }, -1))).toBe('');
  // It is there when the page is opened again, and not in a save from before that, nor in one that somebody else has brought.
  expect(page(session.text()).foretold).toEqual(session.foretold);
  const broken = JSON.parse(session.text()) as { foretold: Record<string, unknown> };
  expect(page(JSON.stringify({ ...broken, foretold: { ...broken.foretold, 7: 'nothing', 8: { side: 1, clear: {} } } })).foretold).toEqual(session.foretold);
  const { foretold: _, ...before } = JSON.parse(session.text()) as Record<string, unknown>;
  const old = page(JSON.stringify(before));
  expect([old.foretold, whole(sayTurnedOver(game, old, old.life.habits.find((h) => h.id === x.id)!, -1))]).toEqual([undefined, '']);
  const third = page();
  third.bring(session.text());
  expect(third.foretold).toBeUndefined();
});

test('a suggestion that is what somebody had until last evening says so, with what they were told as they changed it', () => {
  const session = page();
  const x = session.life.habits.find((h) => h.on)!;
  session.send({ do: 'rest', id: x.id, on: false });
  sleep(session);
  session.tried = { [x.id]: { ...session.tried![x.id]!, said: { by: 86, to: 0, on: 'most' } } };
  expect(whole(sayHadIt(game, session, draftOf(x)))).toMatch(/^You had it like that until last evening, and were told that nights would be better otherwise, by 9: .+\.$/);
  expect(whole(sayHadIt(game, session, candle('dark', 'feed')))).toBe('');
});

/** The sheet of the morning as far as it speaks of what was changed, once all of that is known. */
function sheet(session: Session, praised: readonly number[] = [], further = false): string[] {
  const el = (): Record<string, unknown> => {
    const all: unknown[] = [];
    return { all, classList: { add() {}, remove() {}, toggle() {}, contains: () => false }, style: {}, dataset: {}, hidden: false, open: false, textContent: '', scrollWidth: 0, clientWidth: 1, scrollHeight: 0, clientHeight: 1, setAttribute() {}, addEventListener() {}, append: (...x: unknown[]) => all.push(...x), replaceChildren: (...x: unknown[]) => { all.splice(0, all.length, ...x); }, get childElementCount() { return all.length; } };
  };
  vi.stubGlobal('document', { createElement: el, createElementNS: el });
  vi.stubGlobal('ResizeObserver', class { observe() {} });
  const waiting: (() => void)[] = [];
  vi.stubGlobal('requestAnimationFrame', (f: () => void) => waiting.push(f));
  const mine = morning(game, session, () => {}, () => {}, undefined, praised);
  goThrough(game, session, () => true, (book) => mine.hear(book), { first: () => mine.judge(), tried: true });
  for (let f = waiting.shift(); f; f = waiting.shift()) f();
  type Node = { textContent: string; all: Node[]; hidden: boolean } | string;
  const read = (x: Node): string => (typeof x === 'string' ? x : `${x.textContent}${x.all.map(read).join('')}`);
  // What stands in sight is the first thing in each of them, and `further` all that is behind it as well.
  return (mine.deeds || []).map((x) => x as unknown as Exclude<Node, string>).filter((x) => !x.hidden).map((x) => read(further ? x : x.all[0]!));
}
test('whatever was done to a habit that was there before, the morning says what came of all of it, and of that change held against what there was', () => {
  const lights = (x: Pick<Habit, 'on' | 'when' | 'dos'>) => x.on && x.when.key === 'dark' && x.dos[0]!.key === 'light';
  const done = (change: (session: Session, x: Habit) => void, wish = false, praised = false, further = false): string[] => {
    const session = page();
    if (wish) session.wants({ p: 'ember', part: 'light' });
    const x = session.life.habits.find(lights)!;
    change(session, x);
    session.send({ do: 'write', habit: candle('low', 'trim') });
    sleep(session);
    expect(changed(session.left!.habits, session.tried!)).toHaveLength(2);
    return sheet(session, praised ? [x.id] : [], further);
  };
  // One that has been forgotten is there for nobody to be asked about any more.
  const [all, ...lines] = done((session, { id }) => session.send({ do: 'forget', id }));
  expect(all).toMatch(/^Your 2 changes: worse by \d+/);
  expect(lines.join(' ')).toMatch(/Worst.*, forgotten/);
  // One that is still there says that the number is of its new words, or the page of habits would say the opposite of it.
  const never = done((session, x) => session.send({ do: 'write', habit: { ...draftOf(x), ifs: [{ p: 'ember', key: 'lit', op: 'is', v: 'lit' }] } }));
  expect(never.join(' ')).toMatch(/Worst.*”, rewritten\./);
  // What is wanted there is less of for a rest, and nobody is told that there is more without it.
  const rests = done((session, { id }) => session.send({ do: 'rest', id, on: false }), true).join(' ');
  expect(rests).toMatch(/Worst: “.+”, laid to rest\. Less light, by \d+, than with it\./);
  expect(rests).not.toContain('Without it');
  // One that rested for what was lent has done neither good nor harm.
  const rested = (session: Session, x: Habit) => {
    session.send({ do: 'write', habit: { ...draftOf(x), ifs: [{ p: 'ember', key: 'force', op: 'under', v: 9 }] } });
    lend(session, [], [x.id]);
  };
  expect(done(rested).join(' ')).not.toContain('Worst');
  // That nothing has called it would be told of the habit, and not of what was lent.
  const all_ = done(rested, false, false, true).join(' ');
  expect(all_).toContain('It rested last night, for what was lent to you.');
  expect(all_).not.toContain('Nothing called it');
  // Whoever has read right above that the best was its doing is told that this is another matter.
  expect(done((session, { id }) => session.send({ do: 'forget', id }), false, true).join(' ')).toMatch(/Worst all the same.*, forgotten/);
});

test('a change is no failure for leaving a habit with nothing to do', () => {
  const x = read(old, game.pastimes).life.habits[0]!;
  const change = (by: number) => ({ x, v: { odds: { better: Math.sign(by) as -1 | 0 | 1, by, changes: [] }, minded: [], idle: false }, than: 'as you had it', called: 22, did: 0, good: by > 0 });
  expect(extremes([change(90)])).toEqual({ best: change(90) });
  expect(sayMine('“X”', 'Best of what you changed', change(90))).toBe('Best of what you changed, by about 9: “X”.');
  expect(sayMine('“X”', 'Worst', change(-90))).toBe('Worst, by about 9: “X”.');
  expect(sayMine('“X”', 'Worst', change(0))).toBe('Called 22 times for nothing: “X”.');
  expect(sayMine('“X”', 'Best of what you changed', { ...change(0), good: true })).toBe('Best of what you changed: “X”.');
});
