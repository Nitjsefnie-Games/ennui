import { readFileSync } from 'node:fs';
import { afterEach, expect, test, vi } from 'vitest';
import { again, gain, withDraft, type Night } from '../src/core/again.ts';
import { changed, touch, undo, undoAll, type Evening, type Said } from '../src/core/evening.ts';
import { createGame, fresh } from '../src/core/game.ts';
import { livedWith } from '../src/core/habits.ts';
import { read } from '../src/core/save.ts';
import type { Habit, HabitDraft } from '../src/core/types.ts';
import { pastimes } from '../src/pastimes/index.ts';
import type { Hamlet } from '../src/pastimes/hamlet/rules.ts';
import { rooms } from '../src/rooms.ts';
import { twists } from '../src/twists/index.ts';
import { nightsOf } from '../src/ui/again.ts';
import { theFew } from '../src/ui/many.ts';
import { promisedOf, sayBothNights, sayCame, sayDeeds, sayHarm, sayMost, sayName, sayOwn, sayPromised, sayWhatFor } from '../src/ui/morning.ts';
import { Session } from '../src/ui/session.ts';
import { costliest, costOf, foresee, sayThen, weighAll, type Book, type Worth } from '../src/ui/worth.ts';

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
  session.foresee = (a, b) => foresee(session, a, b);
  return session;
}
function sleep(session: Session, seconds = 8 * HOUR) {
  vi.advanceTimersByTime(seconds * 1000);
  session.catchUp();
}
/** Everything there is to know of the last absence. */
function weighed(session: Session): Book {
  const waiting: (() => void)[] = [];
  vi.stubGlobal('requestAnimationFrame', (f: () => void) => waiting.push(f));
  const book = weighAll(game, session, () => true, () => {}, { tried: true })!;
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
  expect(weighed(session).tried).toBeUndefined();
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
  const hair = book.tried!.each.map((x) => ({ ...x, worth: { ...x.worth, p: undefined } }));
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
  // The next one adds to it, and says what it is for only where both are for the same.
  const again = session.life.habits.find((x) => x.id === h.id)!;
  const second = tries(session, { ...draftOf(again), ifs: h.ifs, dos: [...h.dos] });
  expect(first + second).toBe(0);
  expect(evening().said!.by).toBe(0);
  tries(session, { ...draftOf(again), ifs: [] });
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

test('a promise adds up over several changes, and is nothing once one of them was not tried, or on another night', () => {
  const [a] = read(old, game.pastimes).life.habits as [Habit];
  const had = { was: { name: '', on: true, when: a.when, ifs: a.ifs, dos: a.dos }, said: { by: 30, p: 'ember', key: 'light', to: 5 } };
  const next = (said?: Said) => touch({ [a.id]: had }, [a], [{ ...a, on: false }], undefined, said)[a.id]!.said;
  expect(next({ by: -10, p: 'ember', key: 'light', to: 5 })).toEqual({ by: 20, p: 'ember', key: 'light', to: 5 });
  expect(next({ by: -10, p: 'hamlet', key: 'grain', to: 5 })).toEqual({ by: 20, to: 5 });
  expect(next({ by: -10, to: 6 })).toBeNull();
  expect(next()).toBeNull();
  expect(sayPromised(game, { by: 84, p: 'ember', key: 'light', to: 5 })).toBe(' Tried on the night before, it was better by 8 (more light).');
  expect(sayPromised(game, { by: 2, to: 5 })).toBe(' Tried on the night before, it made no difference.');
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

test('whoever does harm is held against the night before, and of one that did good then nobody says that it costs much', () => {
  const session = page();
  sleep(session);
  const first = weighed(session);
  expect([...first.worth.values()].every((w) => w.then === undefined)).toBe(true);
  const text = session.text();
  const later = page(text);
  sleep(later);
  const second = weighed(later);
  const signs = (book: Book) => new Map([...book.worth].map(([id, w]) => [id, w.p ? w.better : 0]));
  const [then, now] = [signs(first), signs(second)];
  expect([...second.worth].map(([id, w]) => [id, w.then])).toEqual([...now].map(([id]) => [id, then.get(id)]));
  expect(later.wentAt(later.night()!.to)!.all).toBe(true);
  const [a, b, c] = later.life.habits as [Habit, Habit, Habit];
  const w = (by: number, before?: -1 | 0 | 1): Worth => ({ ...second.worth.values().next().value!, better: by > 0 ? 1 : -1, by, p: 'ember', then: before });
  const worth = new Map([[a.id, w(90, -1)], [b.id, w(50)], [c.id, w(20, 1)]]);
  expect(costliest({ worth }, later.life.habits)!.x).toBe(c);
  worth.delete(c.id);
  expect(costliest({ worth }, later.life.habits)!.x).toBe(b);
  worth.delete(b.id);
  expect(costliest({ worth }, later.life.habits)).toBeUndefined();
  // Of what the player has just changed another line speaks.
  worth.set(c.id, w(20, 1));
  expect(costliest({ worth, tried: { all: w(1), each: [{ id: c.id, how: 'moved', h: c, worth: w(1) }] } }, later.life.habits)).toBeUndefined();
  const all = new Map(later.left!.habits.filter((x) => x.on).map((x) => [x.id, x.id === a.id ? w(90, -1) : { ...w(-1), better: 0 as const }]));
  expect(theFew(later, { ...second, worth: all }, () => false)).not.toContain(later.life.habits.find((x) => x.id === a.id && x.made < 0));
  expect(sayThen(w(90, -1))).toBe(' The night before it did good.');
  expect(sayThen(w(-90, -1))).toBe('');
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

test('what a change comes to is one sentence, a line for each night, and where they disagree it says so', () => {
  const by = (n: number) => ({ better: Math.sign(n) as -1 | 0 | 1, by: n * 10, p: Math.abs(n) >= 1 ? 'ember' : undefined });
  const say = (...x: Parameters<typeof sayCame>) => sayCame(...x).join(' ');
  expect(say(by(12))).toBe('That did good, by 12.');
  expect(say(by(12), by(4), undefined, true)).toBe('Together that did good, by 12, and on the night you kept too, by 4.');
  expect(say(by(12), by(-3))).toBe('That did good, by 12, but harm on the night you kept, by 3.');
  expect(say(by(-0.1), by(12))).toBe('That did a hair of harm, but good on the night you kept, by 12.');
  expect(say(by(0), by(4))).toBe('That made no difference, but did good on the night you kept, by 4.');
  expect(say(by(0), by(0))).toBe('That made no difference, nor did it on the night you kept.');
  expect(say(by(-3), by(0))).toBe('That did harm, by 3, and left the night you kept as it was.');
  // Where something had been promised of it, that is what it is held against.
  expect(say(by(-3), undefined, 70)).toBe('But this time it did harm, by 3.');
  expect(say(by(3), undefined, 70)).toBe('This time it did good as well, by 3.');
  expect(say(by(3), undefined, 1)).toBe('This time it did good, by 3.');
  expect(sayBothNights('worse by a hair', by(-0.1), by(12))).toBe('worse by a hair, but better by 12 on the night you kept');
  expect(sayBothNights('better by 12', by(12), by(4))).toBe('better by 12, and by 4 on the night you kept');
  // Each has one line of a phone, whatever it says.
  const all = [-100, -12, -0.1, 0, 0.1, 12, 100].map(by);
  const lines = all.flatMap((now) => [undefined, ...all].flatMap((kept) => [undefined, -99, 0, 99].flatMap((was) => [true, false].flatMap((many) => sayCame(now, kept, was, many)))));
  const harm = [[], [1], [1, 1]].flatMap((x) => [undefined, -1, 0, 1].flatMap((then) => all.flatMap((joint) => sayHarm(x.map((better) => ({ better: better as 1, then: then as -1 | 0 | 1 | undefined })), joint))));
  for (const line of harm) expect(line.length).toBeLessThanOrEqual(46);
  // Beside these there is a sign that they open.
  for (const line of lines) expect((line ?? '').length).toBeLessThanOrEqual(43);
});

test('of those that did harm it is told what comes of leaving them all out, and how many had done good the night before', () => {
  const of = (better: -1 | 0 | 1, then?: -1 | 0 | 1) => ({ better, then });
  expect(sayHarm([of(-1), of(1, -1), of(1, 1), of(0)], { better: -1, by: -280, p: 'ember' })).toEqual(['Without all that did harm: worse by 28.', '1 of them had done good the night before.']);
  expect(sayHarm([of(1, 1), of(1, 0)], { better: 0, by: 0 })).toEqual(['Without all that did harm: the same.', 'None of them had done good the night before.']);
  expect(sayHarm([of(-1), of(1, -1)])).toEqual(['Only one of your habits did harm.', 'It did good the night before.']);
  expect(sayHarm([of(1, 1)])[1]).toBe('It did harm the night before too.');
  expect(sayHarm([of(-1), of(0)], undefined, { 1: 20 })).toEqual(['None of your habits did harm.', 'The night before none did either.']);
  // Whoever did harm then may be gone, or have been rewritten, and of one that was rewritten nobody knows.
  expect(sayHarm([of(-1)], undefined, { 7: -40 })[1]).toBe('The night before some did.');
  expect(sayHarm([of(1)])[1]).toBe('The night before it was not as it is now.');
  expect(sayHarm([of(1), of(1, 1)])[1]).toBe('None is known to have done good before.');
});

test('what was promised of several changes is their sum, where each was tried on the same night', () => {
  const said = (by: number, to = 5) => ({ said: { by, to } });
  expect(promisedOf({ 1: said(30), 2: said(-10) }, [1, 2])).toEqual({ by: 20, to: 5 });
  expect(promisedOf({ 1: said(30), 2: said(-10, 6) }, [1, 2])).toBeUndefined();
  expect(promisedOf({ 1: said(30), 2: { said: null } }, [1, 2])).toBeUndefined();
  expect(promisedOf({ 1: said(30), 2: { ...said(30), for: 1 }, 3: said(5) }, [2, 3])).toBeUndefined();
  expect(promisedOf({ 1: said(30), 2: { ...said(30), for: 1 } }, [2])).toEqual({ by: 30, to: 5 });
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
  expect(sayOwn(by(8), by(0), false)).toBe('Like this it never does anything. What it did before was no good.');
  expect(sayOwn(by(-8), by(0), false)).toBe('Like this it never does anything. What it did before is missed.');
  expect(sayOwn(by(8), by(-8), true)).toBe('');
  expect(sayOwn(by(8), by(-5), true)).toBe('By itself it does good by 5, and the rest is that the old one is gone.');
  expect(sayOwn(by(3), by(5), true)).toBe('By itself it does harm by 5, but the old one did more.');
  expect(sayOwn(by(3), by(-8), true)).toBe('By itself it does good by 8, and the old one did good as well.');
});
