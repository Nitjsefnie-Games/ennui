import { readFileSync } from 'node:fs';
import { afterEach, expect, test, vi } from 'vitest';
import { again, gain, withDraft, type Night } from '../src/core/again.ts';
import { changed, isForetold, latest, touch, undo, undoAll, type Evening, type Said } from '../src/core/evening.ts';
import { createGame, fresh } from '../src/core/game.ts';
import { livedWith } from '../src/core/habits.ts';
import type { Odds } from '../src/core/odds.ts';
import { read } from '../src/core/save.ts';
import type { Habit, HabitDraft, Life } from '../src/core/types.ts';
import { pastimes } from '../src/pastimes/index.ts';
import type { Hamlet } from '../src/pastimes/hamlet/rules.ts';
import { rooms } from '../src/rooms.ts';
import { twists } from '../src/twists/index.ts';
import { nightsOf, points } from '../src/ui/again.ts';
import { sayBriefly, sayCame, sayDeeds, sayMost, sayOthersHarm, sayWhyHarm, sayName, sayOwn, sayPromised, sayWhatFor } from '../src/ui/morning.ts';
import { nightAhead, oddsBetween, sayHolds, tonight } from '../src/ui/odds.ts';
import { sayPromiseShort, tryAll } from '../src/ui/promise.ts';
import { stoppedIn } from '../src/ui/invain.ts';
import { Session } from '../src/ui/session.ts';
import { costliest, costOf, foresee, weighAll, type Book, type Worth } from '../src/ui/worth.ts';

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
/** Everything there is to know of the last absence. */
function weighed(session: Session, enough: (book: Book) => boolean = () => false): Book {
  const waiting: (() => void)[] = [];
  vi.stubGlobal('requestAnimationFrame', (f: () => void) => waiting.push(f));
  const book = weighAll(game, session, () => true, () => {}, { tried: true })!;
  for (let f = waiting.shift(); f && !enough(book); f = waiting.shift()) f();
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
  expect(weighed(session, (book) => book.worth.size > 0).tried).toBeUndefined();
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

test('what came of a change is the night held against the same night without it, and what the new one did is told from the old one being gone', () => {
  const session = page();
  const { habits } = session.life;
  const trim = habits.find((x) => x.on && x.dos[0]!.key === 'light')!;
  const other = habits.find((x) => x.on && x !== trim)!;
  const wax = { p: 'ember', key: 'wax', op: 'atLeast' as const, v: 300 };
  expect(session.send({ do: 'write', habit: { ...draftOf(trim), ifs: [wax] } })).toBe(true);
  session.send({ do: 'rest', id: other.id, on: false });
  sleep(session);
  const book = weighed(session);
  const [left, was] = [session.left!.habits, book.was!];
  expect(book.tried!.each.length).toBe(2);
  for (const { id, worth } of book.tried!.each) expect(worth.by).toBe(gain(live(session, undo(left, session.tried!, id)), was));
  expect(book.tried!.all.by).toBe(gain(live(session, undoAll(left, session.tried!)), was));
  const mine = book.tried!.each.find((x) => x.id === trim.id)!;
  const without = live(session, left.filter((x) => x.id !== trim.id));
  expect(book.worth.get(trim.id)!.by).toBe(gain(was, without));
  expect(mine.worth.by - -book.worth.get(trim.id)!.by).toBe(gain(live(session, undo(left, session.tried!, trim.id)), without));
  const hair = book.tried!.each.map((x) => ({ ...x, worth: { ...x.worth, p: undefined, odds: { better: 0 as const, by: 0, changes: [] } } }));
  expect(sayMost(game, session.life, { all: { ...book.tried!.all, p: undefined }, each: hair })).toBe('None of it made much of a difference by itself.');
  // Of one that nothing stands out of there is nothing more to say than what it came to.
  const plain = { ...mine, how: 'rest' as const, said: undefined, worth: { ...mine.worth, better: 0 as const, by: 0, p: undefined, more: 0, changes: [] } };
  expect(sayWhatFor(game, session.life, plain, book)).toBe('');
  expect(sayWhatFor(game, session.life, { ...plain, worth: { ...plain.worth, better: 1, more: -2 } }, book)).toBe('2 fewer things go wrong.');
  // One that was rewritten and then laid to rest goes by the name it had on the nights when it did something.
  const rested = { ...trim, name: 'as it was' };
  const later = { ...session.life, habits: session.life.habits.map((x) => (x.id === trim.id ? { ...x, name: 'as it is', dos: other.dos } : x)) };
  expect(sayName(game, later, rested)).toBe('“as it was”');
});

/** Somebody who has written seven habits since their last night, three of them anew. */
const busy = readFileSync(new URL('./saves/v5-pastime-2.json', import.meta.url), 'utf8');
/** What the editor does while somebody tries a card: both nights are lived before anything is written. */
function tries(session: Session, draft: HabitDraft): number {
  const [now, next] = [session.life.habits, withDraft(session.life, draft)];
  const nights = nightsOf(game, session.left!, session.night()!.to, [now, next]);
  let step = nights.next();
  while (!step.done) step = nights.next();
  expect(session.send({ do: 'write', habit: draft })).toBe(true);
  return gain(step.value[0]!, step.value[1]!);
}

test('of a save from before anybody took note, what was rewritten since the last night is known as it was', () => {
  const { life, left, evening } = read(busy, game.pastimes);
  const all = Object.entries(evening!);
  expect(all.length).toBe(7);
  const rewritten = all.filter(([, x]) => x.was);
  expect(rewritten.map(([id]) => Number(id))).toEqual([3, 10, 26]);
  for (const [id, { was }] of rewritten) expect(was).toMatchObject({ dos: left!.habits.find((x) => x.id === Number(id))!.dos });
  expect(new Set(changed(life.habits, evening!).map((x) => x.how))).toEqual(new Set(['new', 'rewritten']));
});

test('what a night had promised of a change in the editor stands beside what came of it, and only what was tried on that night', () => {
  const session = page(busy);
  sleep(session);
  const h = session.life.habits.find((x) => x.on && x.ifs.length > 0 && x.ifs.length + x.dos.length < 5)!;
  const first = tries(session, { ...draftOf(h), ifs: [] });
  const evening = () => (JSON.parse(session.text()) as { evening: Evening }).evening[h.id]!;
  expect(evening().said).toMatchObject({ by: first, to: session.night()!.to });
  // What is tried on two minutes is tried on no night.
  sleep(session, 120);
  const other = session.life.habits.find((x) => x.on && x.id !== h.id && x.ifs.length > 0)!;
  tries(session, { ...draftOf(other), ifs: [] });
  sleep(session);
  expect(session.tried![h.id]!.said!.by).toBe(first);
  expect(session.tried![other.id]!.said).toBeNull();
  const book = weighed(session);
  expect(book.tried!.each.find((x) => x.id === h.id)!.said!.by).toBe(first);
});

test('of a habit that is changed twice in an evening nobody has said what comes of both changes together', () => {
  const [a] = read(old, game.pastimes).life.habits as [Habit];
  const said: Said = { by: 30, p: 'ember', key: 'light', to: 5, on: 'most' };
  const once = touch({}, [a], [{ ...a, on: false }], undefined, said);
  expect(once[a.id]!.said).toEqual(said);
  expect(touch(once, [{ ...a, on: false }], [a], undefined, { ...said, by: -10 })[a.id]!.said).toBeNull();
  expect(sayPromised(game, { by: 84, p: 'ember', key: 'light', to: 5 })).toBe(' Tried on the night before, it was better by 8 (more light).');
  expect(sayPromised(game, { by: 2, to: 5 })).toBe(' Tried on the night before, it made no difference.');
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
    expect(sayPromiseShort(1, odds)).toBe(`What you changed: mostly worse by ${points(odds.by)}.`);
    sleep(session);
    expect(sayPromised(game, session.promised)).toContain(`It was to be worse by about ${points(odds.by)}`);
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
  expect(sayPromiseShort(2, odds)).toBe(`All you changed: mostly worse by ${points(odds.by)}.`);
  sleep(later);
  expect(changed(later.left!.habits, later.tried!)).toHaveLength(2);
  expect(sayPromised(game, later.promised)).toContain(`It was to be worse by about ${points(odds.by)}`);
  // Of what comes to less than can be counted on it is said that there is no difference.
  const idle = begun();
  idle.send({ do: 'lookBack', ahead: true });
  const [life, { habits }] = [tonight(game, idle), idle.life];
  const raw = (id: number) => through(oddsBetween(game, nightAhead(idle), { life, habits }, { life, habits: habits.map((x) => (x.id === id ? { ...x, on: false } : x)) }));
  const x = habits.find((y) => { if (!y.on || y.done === 0) return false; const { by, torn } = raw(y.id); return !torn && by !== 0 && Math.abs(by) < 50; })!;
  idle.send({ do: 'rest', id: x.id, on: false });
  expect(sayPromiseShort(1, reads(idle))).toBe('What you changed: mostly the same.');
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

test('whoever did harm on one night and not on others is not said to cost anything, and does not stand out', () => {
  const session = page();
  sleep(session);
  const book = weighed(session);
  const [a, b, c] = session.life.habits as [Habit, Habit, Habit];
  const w = (by: number, most: number): Worth => ({ ...book.worth.values().next().value!, better: Math.sign(by) as 1, by, p: 'ember', odds: { better: Math.sign(most) as 1, by: most, changes: [] } });
  const worth = new Map([[a.id, w(240, 0)], [b.id, w(20, 50)], [c.id, w(90, 30)]]);
  // Not the night decides who cost the most, but most of them.
  expect(costliest({ worth }, session.life.habits)!.x).toBe(b);
  worth.delete(b.id);
  expect(costliest({ worth }, session.life.habits)!.x).toBe(c);
  worth.delete(c.id);
  expect(costliest({ worth }, session.life.habits)).toBeUndefined();
});

test('what was changed is held against the night that was kept as well, and so is whoever cost the most', () => {
  const session = page();
  session.keepNight();
  sleep(session);
  const { kept } = session;
  const [a, b] = session.life.habits.filter((x) => x.on) as [Habit, Habit];
  session.send({ do: 'rest', id: a.id, on: false });
  session.send({ do: 'rest', id: b.id, on: false });
  sleep(session);
  const book = weighed(session);
  const [habits, evening] = [session.left!.habits, session.tried!];
  const then = (some: readonly Habit[]): Night => {
    const nights = nightsOf(game, kept!.life, kept!.to, [some]);
    let step = nights.next();
    while (!step.done) step = nights.next();
    return step.value[0]!;
  };
  expect(book.together!.kept!.by).toBe(gain(then(undoAll(habits, evening)), then(habits)));
  for (const { id, kept: worth } of book.tried!.each) expect(worth!.by).toBe(gain(then(undo(habits, evening, id)), then(habits)));
  const most = costOf(session, book);
  expect(most?.ready ?? true).toBe(true);
  if (most) expect(most.kept!.by).toBe(gain(then(habits), then(habits.filter((x) => x.id !== most.x.id))));
  // Nothing is said any more of a night that has been let go of.
  const { by } = book.together!.now;
  session.letGo();
  const after = weighed(session);
  expect([after.together!.now.by, after.together!.kept, after.tried!.each.some((x) => x.kept)]).toEqual([by, undefined, false]);
  expect(costOf(session, after)?.kept).toBeUndefined();
});

test('what a change came to is a line, and whether that was luck is the next one', () => {
  const by = (n: number) => ({ better: Math.sign(n) as -1 | 0 | 1, by: n * 10, p: Math.abs(n) >= 1 ? 'ember' : undefined });
  expect(sayCame(by(12))).toBe('That did good, by 12.');
  expect(sayCame(by(12), undefined, true)).toBe('Together that did good, by 12.');
  expect(sayCame(by(-0.1))).toBe('That did a hair of harm.');
  expect(sayCame(by(0))).toBe('That made no difference.');
  // Where something had been promised of it, that is what it is held against.
  expect(sayCame(by(-3), { by: 70 })).toBe('But this time it did harm, by 3.');
  expect(sayCame(by(3), { by: 70 })).toBe('This time it did good as well, by 3.');
  expect(sayCame(by(3), { by: 1 })).toBe('This time it did good, by 3.');
  // Where nobody could have said, nothing was promised that it could be held against, also of several of which one was like that.
  expect(sayCame(by(0), { by: 0, on: 'torn' })).toBe('That made no difference.');
  expect(sayCame(by(-3), { by: 70, on: 'torn' }, true)).toBe('Together that did harm, by 3.');
  const all = [-100, -12, -0.1, 0, 0.1, 12, 100].map(by);
  const most = all.map(({ better, by: n, p }) => ({ better: p ? better : 0 as const, by: p ? n : 0, changes: [] }));
  const [some, others] = [[-1, 1, 0] as const, [undefined, ...most, { ...most[3]!, torn: true as const }]];
  const lines = all.flatMap((now) => [undefined, -99, 0, 99].flatMap((was) => [true, false].map((many) => sayCame(now, was === undefined ? undefined : { by: was }, many))));
  const harm = [[], [1], [1, 1], [1, 1, 0], [1, 0, 0]].flatMap((x) => all.flatMap((joint) => others.map((odds) => sayOthersHarm(x.map((better) => ({ better: 1, p: 'ember', odds: { better: some.find((y) => y === better)!, by: 50, changes: [] } })), { ...joint, odds }))));
  // Each has one line of a phone, whatever it says.
  for (const [line] of harm) expect(line.length, line).toBeLessThanOrEqual(46);
  // Beside these there is a sign that they open.
  for (const line of [...lines, ...all.flatMap((now) => others.map((odds) => (odds ? sayHolds(now, odds) : '')))]) expect(line.length, line).toBeLessThanOrEqual(43);
});

test('of those that do harm it is told how many there are and what comes of leaving them all out, and of those that had bad luck only how many', () => {
  const of = (better: -1 | 0 | 1, most: -1 | 0 | 1) => ({ better, p: 'ember', odds: { better: most, by: 40 * most, changes: [] } });
  const joint = { better: -1 as const, by: -280, p: 'ember' };
  expect(sayOthersHarm([of(-1, -1), of(1, 1), of(1, 1), of(1, 0)], joint)).toEqual(['1 more does. They make up for each other.', '1 other had bad luck.']);
  expect(sayOthersHarm([of(1, 1), of(1, 1), of(1, 1)], { better: 0, by: 0 })).toEqual(['2 more do. They make up for each other.', 'None of the others had bad luck.']);
  const most = (by: number, torn = false) => ({ odds: { better: Math.sign(by) as 1, by, changes: [], ...(torn && { torn: true as const }) } });
  const two = [of(1, 1), of(1, 1)];
  expect(sayOthersHarm(two, { ...joint, better: 1, by: 80, ...most(50) })[0]).toBe('1 more does. Without both: better by 8.');
  // Where the nights do not agree nothing is said in one line that could be taken for the opposite.
  for (const so of [{ ...joint, ...most(50) }, { ...joint, better: 1 as const, by: 80, ...most(-50) }, { ...joint, ...most(0, true) }]) expect(sayOthersHarm(two, so)[0]).toBe('1 more does.');
  // With one alone there is nothing more to be opened.
  expect(sayOthersHarm([of(-1, -1), of(1, 1), of(1, 0), of(1, -1)])).toEqual(['2 others had bad luck.', '']);
  expect(sayOthersHarm([of(1, 0)])).toEqual(['1 had bad luck.', '']);
  expect(sayOthersHarm([of(0, 0)])).toEqual(['Nor did any of them have bad luck.', '']);
  // Of what nobody can say nobody says that it was bad luck.
  const torn = { ...of(1, 0), odds: { ...of(1, 0).odds, torn: true as const } };
  expect(sayOthersHarm([of(1, 0), torn, torn])).toEqual(['1 had bad luck, of 2 nobody can say.', '']);
  expect(sayOthersHarm([of(1, 1), torn])).toEqual(['Of 1 nobody can say.', '']);
});

test('why a habit does harm says how often it acted, what there is less of for it, what goes wrong oftener, and which nights say so', () => {
  const x = page().life.habits.find((h) => h.on && h.when.p === 'ember')!;
  const changes = [{ p: 'ember', key: 'light', by: 24, gone: false }];
  const w = { better: 1, by: 26, p: 'ember', changes, odds: { better: 1, by: 24, changes } } as unknown as Worth;
  expect(sayWhyHarm(game, { x, w, asked: { n: 230, did: 207 } })).toBe('By about 2: last night it acted 207 times, with less light. Most nights go better without it.');
  expect(sayWhyHarm(game, { x, w: { ...w, wrongs: { say: 'Fights', was: 17, now: 7 } }, asked: { n: 1, did: 1 } })).toContain(' Fights: 17, and only 7 without it.');
  expect(sayWhyHarm(game, { x, w: { ...w, wrongs: { say: 'Light again.', was: 17, now: 0 } }, asked: { n: 1, did: 1 } })).toContain(' “Light again.” 17 times, and never without it.');
  // The last night may have been luck.
  const luck = { ...w, better: -1, by: -30, changes: [{ ...changes[0]!, by: -30 }] } as unknown as Worth;
  expect(sayWhyHarm(game, { x, w: luck, asked: { n: 9, did: 2 } })).toBe('By about 2: last night it acted twice. Most nights go better without it. Last night by itself did not.');
});

test('whoever does the most harm in a night is named, also where the player had only just written it', () => {
  const session = page();
  const feed = session.life.habits.find((x) => x.on && x.dos[0]!.key === 'feed')!;
  sleep(session);
  const before = costOf(session, weighed(session));
  if (before) session.send({ do: 'rest', id: before.x.id, on: false });
  // Whoever feeds it at every draught drowns it.
  session.life = { ...session.life, ennui: 10 };
  const { id: _, ...draft } = { ...draftOf(feed), when: { p: 'ember', key: 'draught' }, ifs: [] };
  expect(session.send({ do: 'write', habit: draft })).toBe(true);
  const { id } = session.life.habits.at(-1)!;
  sleep(session);
  expect(changed(session.left!.habits, session.tried!).map((x) => x.id)).toContain(id);
  expect(costOf(session, weighed(session))?.x.id).toBe(id);
});

test('what had been promised is said as it was said then, and where nobody had said anything that is said', () => {
  expect(sayPromised(game, { by: 84, p: 'ember', key: 'light', to: 5, on: 'most' })).toBe(' It was to be better by about 8 (more light).');
  expect(sayPromised(game, { by: 0, to: 5, on: 'most' })).toBe(' No difference was to be expected.');
  expect(sayPromised(game, { by: 0, to: 5, on: 'torn' })).toBe(' Nobody could have said what would come of it.');
  expect(sayPromised(game, null)).toBe(' Nobody had said what would come of it.');
  expect(sayPromised(game, undefined)).toBe('');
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

test('the words for what somebody did, and for what of it was the old one being gone', () => {
  expect(sayDeeds([])).toBe('');
  expect(sayDeeds([{ how: 'rewritten', name: '“X”' }])).toBe('Before you left you rewrote “X”.');
  expect(sayDeeds([{ how: 'rest', name: '“X”' }, { how: 'rest', name: '“Y”' }])).toBe('Before you left you laid 2 habits to rest.');
  expect(sayDeeds([{ how: 'rest', name: '“X”' }, { how: 'new', name: '“Y”' }])).toBe('Before you left you changed 2 habits.');
  const by = (n: number) => ({ better: Math.sign(n) as -1 | 0 | 1, by: n * 10, p: 'ember' });
  // `own` is the night without it, and so what it does itself is the other way round.
  expect(sayOwn(by(8), by(-8))).toBe('');
  expect(sayOwn(by(8), by(-5))).toBe('By itself it does good, by 5. The old one did harm, by 3.');
  expect(sayOwn(by(3), by(5))).toBe('By itself it does harm, by 5. The old one did harm as well, by 8.');
  expect(sayOwn(by(3), by(-8))).toBe('By itself it does good, by 8. The old one did good as well, by 5.');
  expect(sayOwn(by(-3), by(0))).toBe('By itself it makes no difference. The old one did good, by 3.');
});

test('what mattered most is named whole with what came of it, and is not named twice where it was changed last', () => {
  const session = page();
  const [a, b] = session.life.habits.filter((x) => x.on) as [Habit, Habit];
  session.send({ do: 'rest', id: a.id, on: false });
  session.send({ do: 'rest', id: b.id, on: false });
  sleep(session);
  const worth = { better: 1, by: 30, p: 'ember', changes: [], odds: { better: -1, by: -40, changes: [] } } as unknown as Worth;
  const book = { all: worth, each: [{ id: a.id, how: 'rest' as const, h: a, worth }, { id: b.id, how: 'rest' as const, h: b, worth }] };
  expect(sayMost(game, session.life, book, b.id)).toBe(`Most of all: ${sayName(game, session.life, a)}. Better by 3, but mostly worse by 4.`);
  expect(sayMost(game, session.life, book, a.id)).toBe('Nothing mattered more than that one.');
});

test('beside a name there is room for what came of it and for what most nights say, and the two never seem to disagree without a word', () => {
  const say = (by: number, most: number) => sayBriefly({ better: Math.sign(by) as 1, by, p: 'ember', odds: { better: Math.sign(most) as 1, by: most, changes: [] } });
  expect([say(20, 30), say(20, 90), say(20, 0), say(-20, 0), say(20, -40), say(0, 0), say(0, 30)]).toEqual([
    'Better by 2, as on most nights.', 'Better by 2, mostly by 9.', 'Better by 2, but that was luck.', 'Worse by 2, but that was bad luck.', 'Better by 2, but mostly worse by 4.', 'The same, as on most nights.', 'The same, but mostly better by 3.']);
  expect(sayBriefly({ better: 1, by: 1, p: undefined, odds: { better: 0, by: 0, changes: [] } })).toBe('Better by a hair, mostly the same.');
  expect(sayBriefly({ better: 1, by: 20, p: 'ember', odds: { better: 0, by: 0, torn: true, changes: [] } })).toBe('Better by 2, but it goes either way.');
});

test('what one night says of the old and the new is left out where that night was luck', () => {
  const session = page(busy);
  sleep(session);
  const h = session.life.habits.find((x) => x.on)!;
  const change = (most: number) => ({ better: 1, by: 30, p: 'hamlet', changes: [], odds: { better: Math.sign(most), by: most, changes: [] } }) as unknown as Worth;
  const book = { worth: new Map([[h.id, { better: -1, by: -10, p: 'hamlet', changes: [] } as unknown as Worth]]), asked: new Map([[h.id, { n: 3, did: 3 }]]), why: undefined as never };
  const say = (most: number) => sayWhatFor(game, session.life, { id: h.id, how: 'rewritten', h, worth: change(most) }, book);
  expect(say(30)).toContain('By itself it does good, by 1.');
  expect(say(-30)).not.toContain('By itself');
});
