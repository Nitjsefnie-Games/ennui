import { readFileSync } from 'node:fs';
import { afterEach, expect, test, vi } from 'vitest';
import { again, judge, type Night } from '../src/core/again.ts';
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
import { points } from '../src/ui/again.ts';
import { isAlike, sayCame, sayDeeds, sayName, sayPaid, sayPromised, tidings } from '../src/ui/morning.ts';
import { subjectsOf } from '../src/ui/purpose.ts';
import { Reasons } from '../src/ui/why.ts';
import { foresee, nightAhead, oddsBetween, tonight } from '../src/ui/odds.ts';
import { sayPromiseShort, tryAll } from '../src/ui/promise.ts';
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
  expect(gone(session).came).toBeUndefined();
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
  const { came, was } = gone(session);
  expect(came).toBe(judge(live(session, undoAll(session.left!.habits, session.tried!)), was!).better);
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
    expect(sayPromiseShort(1, odds)).toBe(`Your change: worse by ${points(odds.by)}.`);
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
  expect(sayPromiseShort(2, odds)).toBe(`Your changes: worse by ${points(odds.by)}.`);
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
  expect(sayPromiseShort(1, reads(idle))).toBe('Your change: mostly the same.');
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

test('one night has kept to what was promised or not, and that is said without a second number', () => {
  const said = (by: number, on: 'most' | 'torn' = 'most') => ({ by, on });
  expect([sayCame(1, said(60)), sayCame(-1, said(-60))]).toEqual(['And so it was.', 'And so it was.']);
  expect([sayCame(-1, said(60)), sayCame(1, said(-60)), sayCame(0, said(60))]).toEqual(['This once the night went worse for it.', 'This once the night went better for it.', 'This once it made no difference.']);
  // Where nothing was promised there is nothing that it could have kept to.
  for (const was of [undefined, null, said(0), said(0, 'torn')]) expect([sayCame(1, was), sayCame(0, was)]).toEqual(['The night went better for it.', 'It made no difference to the night.']);
  for (const came of [-1, 0, 1] as const) for (const was of [undefined, said(60), said(-60)]) expect(sayCame(came, was).length).toBeLessThanOrEqual(43);
});

test('the morning tells what has become well since the evening, and how those fared whom somebody looks after, the good of it first', () => {
  const session = page();
  const { left } = session;
  const s = left!.pastimes.hamlet!.s as Hamlet;
  const [was, now] = [{ ...s, lost: ['candles', 'letters'] as Hamlet['lost'] }, { ...s, lost: [] as Hamlet['lost'] }];
  const life = (x: Hamlet): Life => ({ ...left!, firsts: { ...left!.firsts, 'tale:hamlet.born': 1, 'tale:hamlet.strayed': 1 }, pastimes: { ...left!.pastimes, hamlet: { ...left!.pastimes.hamlet!, s: x } } });
  const night = (counts: Record<string, number>, hours = 8) => ({ from: 0, to: hours * HOUR, counts, unanswered: {}, best: [] });
  const say = (a: Hamlet, b: Hamlet, this_: Record<string, number>, last?: ReturnType<typeof night>, most = 9) => tidings(game, { left: life(a), life: life(b) }, night(this_), last, most).map((x) => x.say);
  expect(say(was, now, {})).toEqual(['Nothing is forgotten any more.']);
  expect(say(now, now, {})).toEqual([]);
  expect(say(now, now, { 'hamlet.born': 8 }, night({ 'hamlet.born': 1 }))).toEqual(['Births: 8, and 1 the night before.']);
  expect(say(now, now, { 'hamlet.born': 1 }, night({ 'hamlet.born': 8 }))).toEqual(['Births: 1, and 8 the night before.']);
  // The good comes first, and what there is no room for is left out.
  const both = [{ 'hamlet.born': 1, 'hamlet.strayed': 0 }, night({ 'hamlet.born': 8, 'hamlet.strayed': 6 })] as const;
  expect(say(was, now, ...both)).toEqual(['Nothing is forgotten any more.', 'People gone to look for the sky: none, and 6 the night before.', 'Births: 1, and 8 the night before.']);
  expect(say(was, now, ...both, 1)).toEqual(['Nothing is forgotten any more.']);
  // A few more are no news, and a night is not held against an hour.
  expect(say(now, now, { 'hamlet.born': 30 }, night({ 'hamlet.born': 22 }))).toEqual([]);
  expect(say(now, now, { 'hamlet.born': 8 }, night({ 'hamlet.born': 1 }, 1))).toEqual([]);
});

test('what an evening promises says first what would be lost by it that somebody minds, and fits a phone with its number', () => {
  const odds = (by: number) => ({ better: Math.sign(by) as 1, by });
  const [lost, won] = [{ say: 'births, 1 a night and 8 without it', good: false }, { say: 'more places in use', good: true }];
  expect(sayPromiseShort(1, odds(40), [won, lost])).toBe('Your change: births, 1 a night and 8 without it, but +4.');
  expect(sayPromiseShort(2, odds(40), [won])).toBe('Your changes: better by 4.');
  expect(sayPromiseShort(2, odds(0), [won])).toBe('Your changes: more places in use.');
  expect(sayPromiseShort(2, odds(40), [{ say: 'fewer places in use', good: false }])).toBe('Your changes: fewer places in use, but +4.');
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

test('what became of something last night is said beside a habit only where most nights say the same of it', () => {
  const [x] = subjectsOf(game, { when: { p: 'hamlet', key: 'quarrel' }, dos: [] });
  const night = (n: number) => ({ counts: { 'hamlet.fight': n }, signals: {} });
  const of = (was: number, now: number) => ({ ...x!, was, now, differs: was !== now, steady: was !== now, never: false });
  expect(isAlike(of(19, 11), night(19), night(12))).toBe(true);
  expect(isAlike(of(11, 11), night(19), night(12))).toBe(false);
  expect(isAlike(of(11, 19), night(19), night(12))).toBe(false);
});
